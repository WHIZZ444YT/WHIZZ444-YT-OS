import assert from 'node:assert/strict';
import test from 'node:test';
import { refreshSecFilings, secFilings } from '../cloudflare/src/sec-edgar.mjs';

function fixture() {
  let record;
  return { SEC_EDGAR_ENABLED: '1', SEC_EDGAR_CONTACT: 'ops@fixture.test', SNAPSHOTS: {
    get: async () => record,
    put: async (_key, value) => { record = JSON.parse(value); },
  } };
}

test('checks issuer and configuration without calling SEC', async () => {
  assert.equal((await secFilings(fixture(), '1')).code, 400);
  assert.equal((await secFilings({}, '320193')).status, 'disabled');
  assert.equal((await secFilings(fixture(), '320193')).code, 503);
});

test('publishes only approved fields from scheduled refresh and applies freshness', async () => {
  const env = fixture();
  let calls = 0;
  const get = async (url, options) => {
    calls++;
    assert.match(String(url), /CIK0000320193\.json$/);
    assert.equal(options.headers['User-Agent'], 'Finance Intelligence OS (ops@fixture.test)');
    return Response.json({ cik: '320193', filings: { recent: {
      accessionNumber: ['0000320193-26-000001'], form: ['10-K'],
      filingDate: ['2026-10-30'], reportDate: [''], primaryDocument: ['report.htm'],
    } } });
  };
  await refreshSecFilings(env, 1000, get);
  await refreshSecFilings(env, 2000, get);
  assert.equal(calls, 1);
  assert.deepEqual((await secFilings(env, '0000320193', 2000)).filings, [{
    form: '10-K', accessionNumber: '0000320193-26-000001', filingDate: '2026-10-30', reportDate: null,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/320193/000032019326000001/report.htm',
  }]);
  assert.equal((await secFilings(env, '320193', 1000 + 6 * 3600000)).status, 'unavailable');
});

test('non-JSON upstream failure uses Retry-After and serves the unavailable fallback', async () => {
  const env = fixture();
  let calls = 0;
  const get = async () => {
    calls++;
    return new Response('<html>Temporarily unavailable</html>', { status: 503, headers: { 'Retry-After': '7200' } });
  };
  await refreshSecFilings(env, 1000, get);
  await refreshSecFilings(env, 1000 + 3600000, get);
  assert.equal(calls, 1);
  assert.equal((await secFilings(env, '320193', 2000)).status, 'unavailable');
  await refreshSecFilings(env, 1000 + 7200000, get);
  assert.equal(calls, 2);
});

test('distinguishes private SEC fetch and response failures', async () => {
  const cases = [
    ['network', async () => { throw new Error('transport details must stay private'); }],
    ['response-read', async () => new Response(new ReadableStream({
      start(controller) { controller.error(new Error('response details must stay private')); },
    }))],
    ['invalid-json', async () => new Response('unexpected response')],
    ['invalid-filings', async () => Response.json({ cik: 'wrong issuer' })],
  ];
  for (const [failure, fetch] of cases) {
    const env = fixture();
    await refreshSecFilings(env, 1000, fetch);
    const state = await env.SNAPSHOTS.get();
    assert.deepEqual(state, {
      status: 'unavailable', nextAttemptAt: 3601000, lastAttemptAt: 1000,
      failure, upstreamStatus: null,
    });
    assert.deepEqual(await secFilings(env, '320193', 1001),
      { code: 503, status: 'unavailable', filings: [] });
  }
});

test('records a timed-out SEC fetch privately', async t => {
  const controller = new AbortController();
  controller.abort();
  t.mock.method(AbortSignal, 'timeout', () => controller.signal);
  const env = fixture();
  await refreshSecFilings(env, 1000, async (_url, { signal }) => {
    signal.throwIfAborted();
  });
  assert.equal((await env.SNAPSHOTS.get()).failure, 'timeout');
  assert.deepEqual(await secFilings(env, '320193', 1001),
    { code: 503, status: 'unavailable', filings: [] });
});

test('records only sanitized private refresh diagnostics', async () => {
  const env = fixture();
  await refreshSecFilings(env, 1000, async () =>
    new Response('not for public output', { status: 403 }));
  const privateState = await env.SNAPSHOTS.get();
  assert.deepEqual(privateState, {
    status: 'unavailable', nextAttemptAt: 3601000, lastAttemptAt: 1000,
    failure: 'upstream-http', upstreamStatus: 403,
  });
  assert.deepEqual(await secFilings(env, '320193', 2000),
    { code: 503, status: 'unavailable', filings: [] });
});
