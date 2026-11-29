import test from 'node:test';
import assert from 'node:assert/strict';
import { runWorkerSmoke } from '../scripts/smoke_worker.mjs';

const expectedGetPaths = [
  '/health', '/api/v1/providers', '/api/v1/market-data/status',
  '/api/v1/events', '/api/v1/events/eia', '/api/v1/events/cftc', '/api/v1/events/fomc',
  '/api/v1/events/ecb', '/api/v1/events/boe', '/api/v1/events/boc', '/api/v1/events/rba', '/api/v1/events/bea',
];

function fakeFetch({ version = '2.2.0', storageConfigured = true, origins = true, calendarStatus = 'fresh', failPath = null, badEventCount = false } = {}) {
  const calls = [];
  const fetchImpl = async (input, init = {}) => {
    const url = new URL(input);
    calls.push({ path: url.pathname, method: init.method || 'GET', headers: Object.fromEntries(new Headers(init.headers)) });
    const headers = new Headers();
    if (init.method === 'OPTIONS') {
      const origin = new Headers(init.headers).get('origin');
      if (origins && origin === 'https://finance-intelligence-os-whizz444yt-7353.vercel.app') {
        headers.set('access-control-allow-origin', origin);
      }
      return new Response(null, { status: 204, headers });
    }
    if (url.pathname === failPath) return new Response('upstream unavailable', { status: 503 });
    let body;
    if (url.pathname === '/health') {
      body = { ok: true, service: 'finance-intelligence-os-edge', version, storageConfigured };
    } else if (url.pathname === '/api/v1/providers' && url.searchParams.get('view') === 'setup') {
      headers.set('cache-control', 'no-store');
      body = {schemaVersion:1,providers:[
        {id:'bls',status:'anonymous'}, {id:'bea',status:'missing'},
        {id:'eia',status:'rejected'}, {id:'fred',status:'reference-only'}
      ]};
    } else if (url.pathname === '/api/v1/providers') {
      body = { providers: [
        { id: 'bls-calendar' }, { id: 'eia-wpsr-schedule' },
        { id: 'cftc-cot-schedule' }, { id: 'fomc-calendar' },
        { id: 'ecb-council-calendar' }, { id: 'boe-mpc-calendar' },
        { id: 'boc-rate-calendar' }, { id: 'rba-monetary-policy-calendar' }, { id: 'bea-release-calendar' },
      ] };
    } else if (url.pathname === '/api/v1/market-data/status') {
      body = { data_type: 'exchange_market_data_status', status: 'not-configured', source_provider: null, limitations: ['No license'] };
    } else {
      body = {
        schema_version: 1,
        data_type: 'official_economic_release_schedule',
        status: calendarStatus,
        source_url: 'https://publisher.example/schedule',
        retrieved_at: calendarStatus === 'unavailable' ? null : '2026-11-20T12:00:00.000Z',
        event_count: badEventCount ? 2 : calendarStatus === 'unavailable' ? 0 : 1,
        events: calendarStatus === 'unavailable' ? [] : [{ title: 'Publisher-listed schedule item' }],
        ...(calendarStatus === 'unavailable' ? { error: 'Unavailable' } : {}),
      };
    }
    const status = body.status === 'unavailable' ? 502 : body.status === 'not-configured' ? 503 : 200;
    return Response.json(body, { status: url.pathname.startsWith('/api/v1/events') ? status : 200, headers });
  };
  fetchImpl.calls = calls;
  return fetchImpl;
}

test('live Worker smoke accepts current routes and explicitly reports unlicensed data as degraded', async () => {
  const fetchImpl = fakeFetch();
  const report = await runWorkerSmoke({
    baseUrl: 'https://worker.example',
    fetchImpl,
  });
  assert.equal(report.ok, true);
  assert.equal(report.degraded, true);
  assert.equal(report.results.length, 14);
  assert.ok(report.results.some((result) => result.name === '/api/v1/market-data/status' && result.degraded));
  assert.ok(report.results.filter((result) => result.name.startsWith('CORS ')).every((result) => result.note.startsWith('HTTP 204;')));
  assert.deepEqual(fetchImpl.calls.filter((call) => call.method === 'GET').map((call) => call.path), expectedGetPaths);
  assert.equal(fetchImpl.calls.filter((call) => call.method === 'OPTIONS').length, 2);
});

test('live Worker smoke can target one staged version without enabling a public Preview URL', async () => {
  const fetchImpl = fakeFetch();
  const versionId = '9d25d09f-d340-44a7-b41e-e6ad60762d12';
  const report = await runWorkerSmoke({
    baseUrl: 'https://worker.example',
    fetchImpl,
    versionId,
  });
  assert.equal(report.versionId, versionId);
  assert.ok(fetchImpl.calls.every((call) => call.headers['cloudflare-workers-version-overrides']
    === `finance-intelligence-os-edge="${versionId}"`));
});

test('live Worker smoke rejects malformed version override identifiers', async () => {
  await assert.rejects(
    runWorkerSmoke({ baseUrl: 'https://worker.example', versionId: 'not-a-version-id', fetchImpl: fakeFetch() }),
    /valid Worker version UUID/,
  );
});

test('live Worker smoke accepts a safe unavailable schedule response but marks the source degraded', async () => {
  const report = await runWorkerSmoke({
    baseUrl: 'https://worker.example',
    fetchImpl: fakeFetch({ calendarStatus: 'unavailable' }),
  });
  assert.equal(report.ok, true);
  assert.equal(report.degraded, true);
  assert.ok(report.results.filter((result) => result.name.startsWith('/api/v1/events')).every((result) => result.ok && result.degraded));
});

test('live Worker smoke accepts a clearly labelled cached stale schedule and reports it as degraded', async () => {
  const report = await runWorkerSmoke({
    baseUrl: 'https://worker.example',
    fetchImpl: fakeFetch({ calendarStatus: 'stale' }),
  });
  assert.equal(report.ok, true);
  assert.equal(report.degraded, true);
  assert.ok(report.results.filter((result) => result.name.startsWith('/api/v1/events')).every((result) => result.ok && result.degraded && result.note.startsWith('stale;')));
});

test('live Worker smoke rejects an old deployed version', async () => {
  const report = await runWorkerSmoke({
    baseUrl: 'https://worker.example',
    fetchImpl: fakeFetch({ version: '2.0.0' }),
  });
  assert.equal(report.ok, false);
  assert.match(report.failures.join(' '), /2\.2\.0/);
});

test('live Worker smoke rejects missing KV instead of treating unconfigured routes as ready', async () => {
  const report = await runWorkerSmoke({
    baseUrl: 'https://worker.example',
    fetchImpl: fakeFetch({ storageConfigured: false, calendarStatus: 'not-configured' }),
  });
  assert.equal(report.ok, false);
  assert.match(report.failures.join(' '), /configured KV/);
});

test('live Worker smoke rejects mismatched event counts and unexpected CORS origins', async () => {
  const report = await runWorkerSmoke({
    baseUrl: 'https://worker.example',
    fetchImpl: fakeFetch({ badEventCount: true, origins: false }),
  });
  assert.equal(report.ok, false);
  assert.match(report.failures.join(' '), /CORS allow-listed frontend/);
  assert.match(report.failures.join(' '), /invalid schedule response/);
});

test('live Worker smoke accepts HTTP only for a local Worker development server', async () => {
  await assert.rejects(
    runWorkerSmoke({ baseUrl: 'http://worker.example', fetchImpl: fakeFetch() }),
    /valid HTTPS Worker base URL|base URL only/,
  );
  const report = await runWorkerSmoke({
    baseUrl: 'http://localhost:8787',
    fetchImpl: fakeFetch(),
  });
  assert.equal(report.ok, true);
});

test('deployment status smoke avoids calendar refresh paths and accepts disabled licensed data', async () => {
  const fetchImpl = fakeFetch();
  const report = await runWorkerSmoke({ baseUrl: 'https://worker.example', fetchImpl, statusOnly:true });
  assert.equal(report.ok, true);
  assert.equal(report.degraded, false);
  assert.ok(fetchImpl.calls.every(call => ['GET', 'OPTIONS'].includes(call.method) && !call.path.includes('/events')));
  assert.ok(report.results.some(item => item.name === '/api/v1/providers?view=setup' && item.ok));
});

test('live Worker smoke sends the serialized frontend origin for an origin URL', async () => {
  const fetchImpl = fakeFetch();
  const origin = 'https://finance-intelligence-os-whizz444yt-7353.vercel.app';
  const report = await runWorkerSmoke({
    baseUrl: 'https://worker.example',
    frontendOrigin: origin + '/',
    fetchImpl,
    statusOnly: true,
  });
  assert.deepEqual(report.failures, []);
  assert.equal(fetchImpl.calls.find(call => call.method === 'OPTIONS').headers.origin, origin);
});

test('live Worker smoke refuses a frontend URL with a path before making requests', async () => {
  const fetchImpl = fakeFetch();
  await assert.rejects(runWorkerSmoke({
    baseUrl: 'https://worker.example',
    frontendOrigin: 'https://frontend.example/data-health/',
    fetchImpl,
  }), /frontend origin/);
  assert.equal(fetchImpl.calls.length, 0);
});
