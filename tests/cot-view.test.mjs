import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source = readFileSync(new URL('../assets/cot-page.js', import.meta.url), 'utf8');
function view() {
  const controls = {};
  const get = id => controls[id] ??= {
    value: '', dataset: {}, href: 'https://example.org/' + id,
    addEventListener(event, fn) { this[event] = fn; },
    setAttribute(name, value) { this[name] = value; }
  };
  get('cotReport').value = 'tff';
  get('cotVariant').value = 'futures-only';
  const config = {apiBase: 'https://example.org'};
  const context = {document: {getElementById: get}, window: {FINANCE_OS_CONFIG: config},
    URLSearchParams, AbortSignal, fetch: async () => ({ok: true, json: async () => context.data})};
  runInNewContext(source, context);
  get('cotSearch').value = 'index';
  context.data = {
    report_family: 'tff', report_variant: 'futures-only', source_url: 'https://example.org/only',
    normalizedRows: ['03','10','24'].map((day, i) => ({
      contractMarketCode: '123', traderCategory: 'Funds', reportFamily: 'tff',
      reportVariant: 'futures-only', reportDate: '2026-11-' + day, net: i - 1
    }))
  };
  return {get, context};
}

test('COT variant loading and failure discard previous source and metadata', async () => {
  const {get, context} = view();
  await get('cotRefresh').click();
  assert.equal(get('cotDataset').href, context.data.source_url);
  get('cotVariant').value = 'combined';
  context.fetch = async () => { throw new Error('fixture unavailable'); };
  const pending = get('cotVariant').change();
  assert.doesNotMatch(get('cotMeta').textContent, /futures-only/);
  assert.equal(get('cotDataset').href, 'https://example.org/cotDataset');
  await pending;
  assert.equal(get('cotDataset').href, 'https://example.org/cotDataset');
  assert.equal(get('cotExport').disabled, true);
  assert.match(get('cotState').textContent, /fixture unavailable/);
});

test('COT chart identifies uneven position dates and keeps zero neutral', async () => {
  const {get} = view();
  await get('cotRefresh').click();
  get('cotMarket').value = '123';
  get('cotCategory').value = 'Funds';
  get('cotCategory').change();
  const chart = get('cotChart');
  assert.match(chart['aria-label'], /14 days/);
  assert.match(chart.innerHTML, /14 days/);
  assert.match(chart.innerHTML, /net 0 contracts/);
  assert.equal((chart.innerHTML.match(/<rect /g) || []).length, 2);
});
