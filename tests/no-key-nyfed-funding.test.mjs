import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../cloudflare/src/index.js';

const request = new Request('https://worker.example/api/v1/macro/funding');
const rates = [{ type: 'SOFR', effectiveDate: '2026-11-27', percentRate: 0 }];

function storage(ageHours) {
  const writes = [];
  const record = ageHours === null ? null : {
    status: 'fresh', retrievedAt: new Date(Date.now() - ageHours * 3600000).toISOString(), rates,
  };
  return { writes, record, env: { SNAPSHOTS: {
    get: async () => record,
    put: async (...args) => writes.push(args),
  } } };
}

test('no-key funding keeps a dated zero and excludes unusable observations', async t => {
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(String(url), 'https://markets.newyorkfed.org/api/rates/all/latest.json');
    assert.equal(init.headers.Authorization, undefined);
    return Response.json({ refRates: [...rates,
      { type: 'EFFR', effectiveDate: '2026-02-31', percentRate: 2 },
      { type: 'TGCR', effectiveDate: '2026-11-27', percentRate: true },
    ] });
  });
  const { env, writes } = storage(null);
  const response = await worker.fetch(request, env);
  const result = await response.json();
  assert.equal(response.status, 200);
  assert.equal(result.status, 'fresh');
  assert.deepEqual(result.rates.map(({ type, effectiveDate, percentRate }) => ({ type, effectiveDate, percentRate })), rates);
  assert.equal(writes.length, 1);
});

test('empty payload keeps eligible retained funding data and never overwrites it', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ refRates: [] }));
  for (const [age, expected] of [[2, 'stale'], [5, 'empty'], [null, 'empty']]) {
    const { env, writes, record } = storage(age);
    const response = await worker.fetch(request, env);
    const result = await response.json();
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(result.status, expected);
    if (expected === 'stale') assert.equal(result.retrievedAt, record.retrievedAt);
    assert.equal(writes.length, 0);
  }
});

test('malformed, timed-out, and rate-limited funding requests use the outage fallback', async t => {
  const upstream = t.mock.method(globalThis, 'fetch', async () => Response.json({ refRates: {} }));
  for (const get of [
    async () => Response.json({ refRates: {} }),
    async () => { throw new DOMException('timeout', 'TimeoutError'); },
    async () => new Response('', { status: 429 }),
  ]) {
    upstream.mock.mockImplementation(get);
    const { env, writes } = storage(null);
    const response = await worker.fetch(request, env);
    assert.equal(response.status, 502);
    assert.equal((await response.json()).status, 'unavailable');
    assert.equal(writes.length, 0);
  }
});

test('funding cache headers never outlive the one-hour freshness window', async t => {
  const { env, record } = storage(0);
  const now = Date.parse(record.retrievedAt);
  t.mock.method(Date, 'now', () => now + 3599500);
  const response = await worker.fetch(request, env);
  assert.equal((await response.json()).status, 'fresh');
  assert.equal(response.headers.get('cache-control'), 'public, max-age=0, s-maxage=0, must-revalidate');
});

test('invalid funding records cannot become fresh hits or stale fallbacks', async t => {
  const upstream = t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 502 }));
  for (const age of [0, 2]) {
    for (const patch of [
      { rates: 'unusable' }, { rates: [null] }, { status: 'unavailable' },
      { rates: [{ ...rates[0], effectiveDate: '2026-02-31' }] },
      { rates: [{ ...rates[0], percentRate: false }] },
    ]) {
      const { env, record, writes } = storage(age);
      Object.assign(record, patch);
      const response = await worker.fetch(request, env);
      assert.equal(response.status, 502);
      assert.deepEqual((await response.json()).rates, []);
      assert.equal(writes.length, 0);
    }
  }
  assert.equal(upstream.mock.callCount(), 10);
});

test('429 and 502 retain dated zero rates only inside the four-hour window', async t => {
  for (const status of [429, 502]) {
    const upstream = t.mock.method(globalThis, 'fetch', async () => new Response('', { status }));
    for (const age of [2, 4, -1]) {
      const { env, record, writes } = storage(age);
      const response = await worker.fetch(request, env);
      const data = await response.json();
      assert.equal(data.status, age === 2 ? 'stale' : 'unavailable');
      assert.deepEqual(data.rates, age === 2 ? rates : []);
      if (age === 2) assert.equal(data.retrievedAt, record.retrievedAt);
      assert.equal(response.headers.get('cache-control'), 'no-store');
      assert.equal(writes.length, 0);
    }
    assert.equal(upstream.mock.callCount(), 3);
    upstream.mock.restore();
  }
});
