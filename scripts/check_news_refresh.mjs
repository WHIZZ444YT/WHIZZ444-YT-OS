import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';

const { chromium } = createRequire(join(process.argv[2], 'package.json'))('playwright');
const site = 'http://127.0.0.1:8798';
const browser = await chromium.launch({ executablePath: process.env.QA33_CHROMIUM });
const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
const previous = '2026-12-11T12:00:00.000Z';
const recovered = '2026-12-12T12:00:00.000Z';
const initial = { status: 'stale', articles: [{ title: 'Saved synthetic headline', url: 'https://fixture.test/saved' }],
  retrieved_at: previous, lastCheckedAt: previous };
const fresh = { ...initial, status: 'fresh', articles: [{ title: 'Recovered synthetic headline', url: 'https://fixture.test/fresh' }],
  retrieved_at: recovered, lastCheckedAt: recovered };
let queued = false;
let pollCount = 0;
let failureRound = false;
let firstPoll;
let timedOut = false;

async function until(condition, label) {
  for (let attempt = 0; attempt < 150; attempt++) {
    if (condition()) return;
    await wait(20);
  }
  assert.fail(label);
}

try {
  await context.route('**/*', async route => {
    const target = new URL(route.request().url());
    if (target.origin !== site) return route.abort();
    if (target.pathname === '/assets/runtime-config.js') {
      return route.fulfill({ contentType: 'text/javascript', body: `window.FINANCE_OS_CONFIG = { apiBase: '${site}' };` });
    }
    if (target.pathname === '/api/v1/news/sources') return route.fulfill({ json: { sources: [] } });
    if (target.pathname === '/api/v1/news/official') return route.fulfill({ status: 503, json: {} });
    if (target.pathname !== '/api/v1/news') return route.continue();
    if (target.searchParams.get('refresh') === '1') {
      queued = true;
      return route.fulfill({ json: { ...(failureRound ? fresh : initial), refresh: { status: 'queued' } } });
    }
    if (!queued) return route.fulfill({ json: initial });
    pollCount++;
    if (failureRound) return route.fulfill({ status: 503, json: {} });
    if (pollCount === 1) { firstPoll = route.request(); return; }
    return route.fulfill({ json: fresh });
  });
  page.on('requestfailed', request => { if (request === firstPoll) timedOut = true; });
  await page.clock.install({ time: new Date(recovered) });
  await page.goto(site + '/news/');
  const grid = page.locator('#newsGrid');
  const state = page.locator('#newsState');
  const refresh = page.locator('#refreshNews');
  await grid.getByText('Saved synthetic headline').waitFor();
  await page.locator('#officialNewsState').getByText(/Official feed unavailable/).waitFor();
  assert.equal(await state.getAttribute('data-provider-state'), 'stale');
  await refresh.click();
  await state.getByText(/refresh queued/).waitFor();
  await page.clock.runFor(5100);
  await until(() => pollCount >= 1, 'The first poll started');
  await page.clock.runFor(5100);
  await wait(100);
  assert.equal(pollCount, 1, 'A pending snapshot poll must never overlap another poll');
  await page.clock.runFor(5000);
  await until(() => timedOut, 'The stalled poll was aborted after its request budget');
  assert.equal(pollCount, 1);
  await page.clock.runFor(5100);
  await grid.getByText('Recovered synthetic headline').waitFor();
  assert.equal(await state.getAttribute('data-provider-state'), 'ready');
  assert.equal(await refresh.isEnabled(), true);
  await page.clock.runFor(45000);
  assert.equal(pollCount, 2, 'Successful recovery stops polling');
  if (process.env.QA33_SCREENSHOT) await state.screenshot({ path: process.env.QA33_SCREENSHOT });

  failureRound = true;
  await refresh.click();
  await state.getByText(/refresh queued/).waitFor();
  for (let expected = 3; expected <= 10; expected++) {
    await page.clock.runFor(5300);
    await until(() => pollCount >= expected, 'The bounded retry was sent');
    await wait(40);
  }
  await page.getByRole('button', { name: 'Refresh snapshot' }).waitFor();
  assert.equal(await refresh.isEnabled(), true);
  assert.match(await state.innerText(), /last successful snapshot/i);
  assert.equal(await grid.getByText('Recovered synthetic headline').isVisible(), true);
  await page.clock.runFor(45000);
  assert.equal(pollCount, 10, 'Failed recovery stops after eight polls');
  console.log('News refresh fixture passed: slow poll, request timeout, sequential recovery, independent feed failure, and eight-attempt limit.');
} finally {
  await browser.close();
}
