import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function mount() {
  const nodes = {};
  for (const id of ['newsState', 'newsGrid', 'newsSummaryState', 'newsSummaryTime',
    'newsSummaryCount', 'newsTopic', 'refreshNews']) {
    nodes[id] = { dataset: {}, value: '', addEventListener(event, fn) { this[event] = fn; } };
  }
  const requests = [];
  const context = vm.createContext({
    document: { getElementById: id => nodes[id] },
    window: { FINANCE_OS_API_BASE: 'https://example.invalid' },
    location: { search: '' }, URL, URLSearchParams, AbortController, setTimeout, clearTimeout,
    fetch: () => new Promise(resolve => requests.push((data, status = 200) =>
      resolve({ ok: status === 200, status, json: async () => data })))
  });
  for (const file of ['provider-presentation', 'news-page']) {
    vm.runInContext(readFileSync(new URL('../assets/' + file + '.js', import.meta.url), 'utf8'), context);
  }
  return { nodes, requests };
}

test('unavailable response replaces initial summary and distinguishes a failed feed from no matches', async () => {
  const { nodes, requests } = mount();
  assert.equal(nodes.newsSummaryState.textContent, 'Loading');
  requests.shift()({ status: 'unavailable', retrieved_at: '2026-12-15T10:30:00Z', articles: [] });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(nodes.newsSummaryState.textContent, 'Unavailable');
  assert.equal(nodes.newsSummaryCount.textContent, '0');
  assert.match(nodes.newsSummaryTime.textContent, /10:30:00 UTC/);
  assert.match(nodes.newsGrid.textContent, /unavailable/);
  assert.equal(nodes.newsState.dataset.providerState, 'unavailable');
});

test('late refresh cannot overwrite filters and retained metrics clear on selection change', async () => {
  const { nodes, requests } = mount();
  requests.shift()({ status: 'fresh', articles: [] });
  await new Promise(resolve => setImmediate(resolve));
  const pending = nodes.refreshNews.click();
  const late = requests.shift();
  nodes.newsTopic.value = 'energy';
  const change = nodes.newsTopic.change();
  const article = { title: 'Release', url: 'https://example.org/release' };
  requests.shift()({ status: 'partial', articles: [article, article] });
  await change;
  late({ status: 'unavailable' });
  await pending;
  assert.equal(nodes.newsSummaryCount.textContent, '1');
  assert.equal(nodes.newsSummaryState.textContent, 'Partial coverage');
  const retry = nodes.refreshNews.click();
  requests.shift()({}, 429);
  await retry;
  assert.equal(nodes.newsSummaryState.textContent, 'Rate limited');
  assert.equal(nodes.newsSummaryCount.textContent, '1');
  nodes.newsTopic.value = 'rates';
  const failed = nodes.newsTopic.change();
  requests.shift()({}, 403);
  await failed;
  assert.equal(nodes.newsSummaryState.textContent, 'Access denied');
  assert.equal(nodes.newsSummaryCount.textContent, '—');
});
