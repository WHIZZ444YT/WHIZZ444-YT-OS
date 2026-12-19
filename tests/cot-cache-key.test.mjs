import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../cloudflare/src/index.js';

for (const path of ['cot', 'volume-open-interest']) test(path + ' separates exact codes, names and punctuation', async () => {
  const filters = ['', 'q=all', 'q=123456', 'contract_market_code=123456',
    'q=ABC-DEF', 'q=ABC%20DEF', 'q=銀先物', 'q=黄金先物', 'q=' + '銀'.repeat(80)];
  if (path !== 'cot') filters.shift();
  const keys = [];
  const env = { SNAPSHOTS: { async get(key) {
    keys.push(key);
    return { report: 'tff', variant: 'futures-only', status: 'fresh', retrievedAt: new Date().toISOString(),
      dataAsOf: '2026-11-10', rows: [], observations: [], normalizedRows: [] };
  } } };
  for (const filter of filters) {
    const request = new Request('https://edge.example/api/v1/' + path + '?report=tff&' + filter);
    const response = await worker.fetch(request, env, { waitUntil() {} });
    assert.equal(response.status, 200);
  }
  assert.equal(keys.length, filters.length);
  assert.equal(new Set(keys).size, filters.length);
  assert.ok(keys.every(key => Buffer.byteLength(key) <= 512));
});
