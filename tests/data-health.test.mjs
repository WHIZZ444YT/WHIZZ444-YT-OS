import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createContext, runInContext } from 'node:vm';

const source = name => readFileSync(new URL('../assets/' + name, import.meta.url), 'utf8');

async function render(responses) {
  const nodes = new Map();
  let refresh;
  const window = { FINANCE_OS_API_BASE: 'https://gateway.example' };
  const context = createContext({
    window, URL, AbortSignal,
    document: {
      getElementById(id) {
        if (!nodes.has(id)) nodes.set(id, {
          addEventListener(_type, handler) { refresh = handler; }
        });
        return nodes.get(id);
      }
    },
    async fetch(url) {
      const body = responses[new URL(url).pathname];
      return { ok: body !== undefined, status: body === undefined ? 503 : 200, json: async () => body };
    }
  });
  runInContext(source('provider-presentation.js'), context);
  runInContext(source('data-health.js'), context);
  await refresh();
  return nodes;
}

test('reports unavailable dataset health when all status APIs fail', async () => {
  const nodes = await render({ '/health': { ok: true } });
  assert.equal(nodes.get('healthHeadline').textContent, 'Gateway responding');
  assert.equal(nodes.get('healthUpdated').textContent, 'Dataset health is unavailable.');
  assert.equal(nodes.get('healthRefresh').disabled, false);
});

test('labels a snapshot count as partial coverage when a status API fails', async () => {
  const nodes = await render({
    '/api/v1/economic/providers': {
      providers: [{ id: 'bls', label: 'BLS', state: { status: 'fresh', retrievedAt: '2026-11-27T12:00:00Z' } }]
    }
  });
  assert.match(nodes.get('healthUpdated').textContent, /Partial coverage.*1 of 1 displayed datasets/);
  assert.match(nodes.get('healthGrid').innerHTML, /BLS/);
  assert.doesNotMatch(nodes.get('healthGrid').innerHTML, /Licensed CME/);
});

test('keeps the complete snapshot summary when all status APIs respond', async () => {
  const nodes = await render({
    '/api/v1/providers': { providers: [{ id: 'bls', label: 'BLS', state: { status: 'fresh', retrievedAt: '2026-11-27T12:00:00Z' } }] },
    '/api/v1/economic/providers': { providers: [] },
    '/api/v1/market-data/status': { status: 'not-configured' }
  });
  assert.match(nodes.get('healthUpdated').textContent, /^1 of 2 datasets/);
  assert.match(nodes.get('healthGrid').innerHTML, /Licensed CME/);
});

test('reports version and independent Worker binding configuration', async () => {
  const nodes = await render({
    '/health': { ok: true, version: '2.2.0', storageConfigured: true, databaseConfigured: false }
  });
  const summary = nodes.get('healthLatency').textContent;
  assert.match(summary, /Worker version: 2\.2\.0/);
  assert.match(summary, /Snapshot KV: configured/);
  assert.match(summary, /Database ingestion: not configured/);
  assert.match(summary, /migrations and access policies require separate verification/);
});

test('distinguishes missing configuration reports from disabled bindings', async () => {
  const nodes = await render({
    '/health': { ok: true, version: 'unexpected', storageConfigured: 'true', databaseConfigured: true }
  });
  const summary = nodes.get('healthLatency').textContent;
  assert.match(summary, /Worker version: not reported/);
  assert.match(summary, /Snapshot KV: not reported/);
  assert.match(summary, /Database ingestion: configured/);
});

test('does not infer configuration when the gateway is unavailable', async () => {
  const nodes = await render({});
  assert.equal(nodes.get('healthHeadline').textContent, 'Gateway health unavailable');
  assert.match(nodes.get('healthLatency').textContent, /^Deployment details are unavailable/);
  assert.doesNotMatch(nodes.get('healthLatency').textContent, /not configured/);
});

test('reports free-only scope independently of snapshot freshness', async () => {
  const nodes = await render({
    '/api/v1/providers': {
      providers: [{ id: 'bls', label: 'BLS', state: { status: 'fresh', retrievedAt: '2026-11-27T12:00:00Z' } }],
      registry: {
        interfaces: [{ id: 'bls', providerId: 'bls', type: 'provider' }],
        sources: [
          { id: 'bls', label: 'BLS', decision: 'review-required' },
          { id: 'sec', label: 'SEC', decision: 'reference-only', sourceUrl: 'https://www.sec.gov/' },
          { id: 'tradingview', label: 'TradingView', decision: 'hosted-display-only' },
          { id: 'paid', label: 'Paid data', decision: 'excluded' },
        ],
      },
    },
    '/api/v1/market-data/status': { status: 'not-configured' },
  });
  const html = nodes.get('healthGrid').innerHTML;
  assert.match(html, /provider-bls[\s\S]*?Fresh snapshot[\s\S]*?Reuse review required/);
  assert.match(html, /provider-sec[\s\S]*?Official reference only[\s\S]*?href="https:\/\/www\.sec\.gov\//);
  assert.match(html, /provider-tradingview[\s\S]*?Provider-hosted display only/);
  assert.match(html, /provider-paid[\s\S]*?Excluded from free stack/);
  assert.match(html, /provider-licensed-futures-market-data[\s\S]*?Outside the free baseline/);
});

test('uses economic status for catalog-only Treasury cards without conflating the datasets', async () => {
  const nodes = await render({
    '/api/v1/providers': { providers: [], registry: { sources: [
      { id: 'treasury-yield', label: 'Daily Treasury yields', sourceUrl: 'https://home.treasury.gov/' },
      { id: 'treasury', label: 'Treasury Fiscal Data', sourceUrl: 'https://fiscaldata.treasury.gov/' }
    ] } },
    '/api/v1/economic/providers': { providers: [
      { id: 'treasury-yield', state: { status: 'fresh', datasetId: 'daily-yields', retrievedAt: '2026-11-27T12:00:00Z', dataAsOf: '2026-11-27' } },
      { id: 'us_treasury', state: { status: 'stale', datasetId: 'monthly-rates' } }
    ] },
    '/api/v1/market-data/status': { status: 'not-configured' },
  });
  const cards = nodes.get('healthGrid').innerHTML.split('</article>');
  const daily = cards.find(card => card.includes('id="provider-treasury-yield"'));
  const monthly = cards.find(card => card.includes('id="provider-treasury"'));
  assert.match(daily, /Fresh snapshot/);
  assert.match(daily, /daily-yields/);
  assert.match(daily, /2026-11-27/);
  assert.match(daily, /https:\/\/home\.treasury\.gov\//);
  assert.match(monthly, /Stale snapshot/);
  assert.match(monthly, /monthly-rates/);
  assert.match(monthly, /https:\/\/fiscaldata\.treasury\.gov\//);
});

test('a dated observation without a successful fetch does not display verified freshness', async () => {
  const nodes = await render({
    '/api/v1/economic/providers': {
      providers: [{ id: 'treasury-yield', label: 'Daily Treasury yields', ttlSeconds: 3600,
        state: { status: 'fresh', dataAsOf: '2026-11-27' } }]
    }
  });
  const html = nodes.get('healthGrid').innerHTML;
  assert.match(html, /Freshness<\/dt><dd>Unknown/);
  assert.match(html, /2026-11-27/);
  assert.match(html, /Last successful fetch<\/dt><dd>not supplied/);
  assert.doesNotMatch(html, /Fresh snapshot/);
});

test('isolates malformed status responses and counts only displayed datasets', async () => {
  const registry = { providers: [{ id: 'gdelt', label: 'GDELT' }] };
  const economic = { providers: [{ id: 'bls', label: 'BLS' }] };
  const market = { status: 'not-configured' };
  for (const [directory, macro, exchange, retained] of [
    [registry, { providers: {} }, market, /GDELT/],
    [registry, { error: 'not ready' }, market, /GDELT/],
    [registry, { providers: [null] }, market, /GDELT/],
    [{ ...registry, registry: { sources: {} } }, economic, market, /BLS/],
    [{ providers: [{ id: 'bad', access: {} }] }, economic, market, /BLS/],
    [registry, economic, {}, /GDELT/],
  ]) {
    const nodes = await render({
      '/health': { ok: true },
      '/api/v1/providers': directory,
      '/api/v1/economic/providers': macro,
      '/api/v1/market-data/status': exchange,
    });
    assert.equal(nodes.get('healthHeadline').textContent, 'Gateway responding');
    assert.match(nodes.get('healthUpdated').textContent, /^Partial coverage.*0 of 2 displayed datasets/);
    assert.match(nodes.get('healthGrid').innerHTML, retained);
    assert.equal(nodes.get('healthRefresh').disabled, false);
  }
});
