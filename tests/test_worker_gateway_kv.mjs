import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../cloudflare/src/index.js';

const fixtureOrigin = 'https://fixture.example';
const ecbRoute = '/api/v1/economic/ecb';
const treasuryRoute = '/api/v1/economic/us_treasury';
const ecbKey = 'economic:ecb:v1';
const treasuryKey = 'economic:us_treasury:v1';
const start = Date.parse('2026-12-13T09:00:00.000Z');
const ecbTtl = 6 * 60 * 60 * 1000;

function read(path, env) {
  return worker.fetch(new Request('http://127.0.0.1' + path, { headers: { Origin: fixtureOrigin } }), env, {});
}

function snapshot(provider, sourceUrl, seriesId, retrievedAt) {
  return { schemaVersion: 1, provider, providerId: provider, sourceUrl, status: 'fresh', dataAsOf: '2026-12-11',
    retrievedAt: new Date(retrievedAt).toISOString(), series: [], records: [{ series_id: seriesId,
      series_name: 'Synthetic ' + seriesId, observation_date: '2026-12-11', value: 1.25, unit: 'fixture units' }] };
}

function createFixture() {
  const ecb = snapshot('ecb', 'https://data.ecb.europa.eu/', 'qa34-ecb', start);
  const treasury = snapshot('us_treasury', 'https://fiscaldata.treasury.gov/', 'qa34-treasury', start);
  const values = new Map([[ecbKey, ecb], [treasuryKey, treasury]]);
  const reads = [];
  const env = { ALLOWED_ORIGINS: fixtureOrigin, SNAPSHOTS: {
    async get(key, format) {
      assert.equal(format, 'json');
      assert.ok(values.has(key), `Unexpected fixture KV key ${key}`);
      reads.push(key);
      return structuredClone(values.get(key));
    },
  } };
  return { env, ecb, treasury, reads };
}

test('gateway uses distinct KV keys and retains provider identity through the freshness boundary', async t => {
  const clock = t.mock.method(Date, 'now', () => start + ecbTtl - 1);
  t.mock.method(globalThis, 'fetch', () => assert.fail('Snapshot reads must not contact the provider'));
  const { env, ecb, treasury, reads } = createFixture();
  const health = await read('/health', env);
  assert.equal((await health.json()).storageConfigured, true);
  const ecbFresh = await read(ecbRoute, env);
  assert.equal(ecbFresh.status, 200);
  assert.equal(ecbFresh.headers.get('Access-Control-Allow-Origin'), fixtureOrigin);
  assert.deepEqual(await ecbFresh.json(), ecb);

  clock.mock.mockImplementation(() => start + ecbTtl);
  const expiredFreshness = await read(ecbRoute, env);
  assert.equal(expiredFreshness.status, 200);
  assert.equal(expiredFreshness.headers.get('Cache-Control'), 'no-store');
  assert.deepEqual(await expiredFreshness.json(), { ...ecb, status: 'stale' });
  assert.deepEqual(await (await read(treasuryRoute, env)).json(), treasury);
  assert.deepEqual(reads, [ecbKey, ecbKey, treasuryKey]);

  clock.mock.mockImplementation(() => start + ecbTtl * 2);
  const pastRetention = await read(ecbRoute, env);
  assert.equal(pastRetention.status, 503);
  assert.equal(pastRetention.headers.get('Cache-Control'), 'no-store');
  const unavailable = await pastRetention.json();
  assert.equal(unavailable.providerId, 'ecb');
  assert.equal(unavailable.status, 'unavailable');
  assert.deepEqual(unavailable.records, []);
});

test('a missing KV binding leaves health readable and returns an explicit degraded calendar response', async t => {
  t.mock.method(globalThis, 'fetch', () => assert.fail('Missing snapshot storage must not trigger a provider request'));
  const env = { ALLOWED_ORIGINS: fixtureOrigin };
  assert.equal((await (await read('/health', env)).json()).storageConfigured, false);
  const response = await read('/api/v1/events', env);
  assert.equal(response.status, 503);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  const snapshot = await response.json();
  assert.equal(snapshot.status, 'not-configured');
  assert.equal(snapshot.event_count, 0);
  assert.match(snapshot.error, /storage is not configured/);
});

test('economic HTTP caching never outlives the snapshot freshness window', async t => {
  const { env } = createFixture();
  const clock = t.mock.method(Date, 'now', () => start);
  const header = async () => (await read(ecbRoute, env)).headers.get('Cache-Control');
  assert.match(await header(), /max-age=300, s-maxage=300/);
  clock.mock.mockImplementation(() => start + ecbTtl - 12400);
  assert.match(await header(), /max-age=12, s-maxage=12(?:,|$)/);
  clock.mock.mockImplementation(() => start + ecbTtl - 1);
  assert.equal(await header(), 'no-store');
  clock.mock.mockImplementation(() => start + ecbTtl);
  assert.equal(await header(), 'no-store');
});
