import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { cpus, platform } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';

const [dependencies, candidate, output, baseline] = process.argv.slice(2);
if (!dependencies || !candidate || !output) {
  throw new Error('Usage: node scripts/check_frontend_performance.mjs <playwright directory> <dist> <output.json> [baseline dist]');
}
const { chromium } = createRequire(join(resolve(dependencies), 'package.json'))('playwright');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
  '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const profiles = {
  desktop: { viewport: { width: 1440, height: 900 }, cpu: 1, latency: 0, download: -1 },
  mobile: { viewport: { width: 390, height: 844 }, cpu: 4, latency: 120, download: 200000 },
};
const routes = { charts: '/charts/?market=nq&comparison=es&interval=60',
  home: '/', catalog: '/academy/learn/', search: '/search/?q=FVG', accountShell: '/account/' };
const rowCount = 40000;
const firstTime = Date.UTC(2025, 11, 1, 12);
const rows = Array.from({ length: rowCount }, (_, i) =>
  [new Date(firstTime + i * 60000).toISOString(), 100, 102, 99, 101, 'FLAT', 'ESH6', '2026-03-20'].join(','));
const csv = Buffer.from(['timestamp,open,high,low,close,signal,contract,expiry', ...rows].join('\n'));

async function serve(directory) {
  const root = resolve(directory);
  const manifest = JSON.parse(await readFile(join(root, 'route-manifest.json'), 'utf8'));
  assert.ok(manifest.routes['/charts/'], 'The generated route manifest contains Charts');
  const server = createServer(async (request, response) => {
    try {
      const pathname = new URL(request.url, 'http://localhost').pathname;
      const path = resolve(root, '.' + pathname + (pathname.endsWith('/') ? 'index.html' : ''));
      if (!path.startsWith(root + sep)) return response.writeHead(404).end();
      const bytes = await readFile(path);
      response.writeHead(200, { 'Content-Type': mime[extname(path)] || 'application/octet-stream',
        'Content-Length': bytes.length, 'Cache-Control': pathname.startsWith('/assets/') ? 'public, max-age=3600' : 'no-store' });
      response.end(bytes);
    } catch { response.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return { server, origin: 'http://127.0.0.1:' + server.address().port, sourceCommit: manifest.sourceCommit };
}

function observeMetrics() {
  window.qaPerf = { lcp: null, shifts: [], long: [], event: [] };
  for (const [type, key] of [['largest-contentful-paint', 'lcp'], ['layout-shift', 'shifts'],
    ['longtask', 'long'], ['event', 'event']]) {
    if (!PerformanceObserver.supportedEntryTypes.includes(type)) continue;
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) {
        if (key === 'lcp') window.qaPerf.lcp = entry.startTime;
        else if (key === 'shifts' && !entry.hadRecentInput) window.qaPerf.shifts.push([entry.startTime, entry.value]);
        else if (key === 'long') window.qaPerf.long.push([entry.startTime, entry.duration]);
        else if (key === 'event' && entry.interactionId) window.qaPerf.event.push(entry.duration);
      }
    }).observe({ type, buffered: true, ...(type === 'event' ? { durationThreshold: 16 } : {}) });
  }
}

async function measure(browser, origin, profile, routeName, checkRetention = false) {
  const context = await browser.newContext({ viewport: profile.viewport, serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    await page.addInitScript(observeMetrics);
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setBlockedURLs', { urls: ['*://*.tradingview.com/*', '*://*.googleapis.com/*',
      '*://*.gstatic.com/*', '*://*.vercel-scripts.com/*', '*://*.supabase.co/*'] });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpu });
    if (profile.latency) await cdp.send('Network.emulateNetworkConditions', {
      offline: false, latency: profile.latency, downloadThroughput: profile.download, uploadThroughput: 100000,
    });
    await cdp.send('Performance.enable');
    const address = origin + routes[routeName];
    const captured = [];
    const visits = routeName === 'charts' ? ['cold', 'warm'] : ['cold'];
    for (const cache of visits) {
      if (cache === 'warm') await page.goto('about:blank');
      const response = await page.goto(address, { waitUntil: 'load' });
      assert.equal(response.status(), 200);
      const control = routeName === 'charts' ? page.locator('#public-chart-controls:not([inert])') :
        routeName === 'search' ? page.locator('[data-results] a').first() : page.locator('main h1').first();
      await control.waitFor();
      const ready = await page.evaluate(() => performance.now());
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const metrics = await page.evaluate(() => {
        const nav = performance.getEntriesByType('navigation')[0];
        const resources = performance.getEntriesByType('resource').filter(row => new URL(row.name).origin === location.origin);
        let cls = 0, windowScore = 0, windowStart = 0, previous = -Infinity;
        for (const [time, value] of window.qaPerf.shifts) {
          if (time - previous > 1000 || time - windowStart > 5000) { windowStart = time; windowScore = 0; }
          windowScore += value;
          previous = time;
          cls = Math.max(cls, windowScore);
        }
        const byType = {};
        for (const resource of resources) {
          const group = byType[resource.initiatorType] ??= { transferBytes: 0, decodedBytes: 0 };
          group.transferBytes += resource.transferSize;
          group.decodedBytes += resource.decodedBodySize;
        }
        return { ttfb: nav.responseStart, lcp: window.qaPerf.lcp, cls, dom: document.querySelectorAll('*').length,
          requests: resources.length, duplicateUrls: resources.length - new Set(resources.map(row => row.name)).size,
          transferBytes: nav.transferSize + resources.reduce((sum, row) => sum + row.transferSize, 0),
          decodedBytes: nav.decodedBodySize + resources.reduce((sum, row) => sum + row.decodedBodySize, 0), byType,
          longTasks: window.qaPerf.long.length, renderBlocking: resources.filter(row => row.renderBlockingStatus === 'blocking').length };
      });
      const cdpMetrics = (await cdp.send('Performance.getMetrics')).metrics;
      const counters = await cdp.send('Memory.getDOMCounters');
      captured.push({ cache, ready, ...metrics, listeners: counters.jsEventListeners,
        heapBytes: cdpMetrics.find(item => item.name === 'JSHeapUsedSize')?.value,
        scriptMs: (cdpMetrics.find(item => item.name === 'ScriptDuration')?.value ?? 0) * 1000 });
    }

    let chart;
    if (routeName === 'charts') {
      const panel = page.locator('#private-candles');
      await panel.getByRole('button', { name: 'Enable private preview' }).click();
      await panel.getByLabel('Authorized CSV').setInputFiles({ name: 'fixture.csv', mimeType: 'text/csv', buffer: csv });
      await panel.getByLabel('Quote unit').fill('USD per index point');
      await page.evaluate(() => {
        const panel = document.querySelector('#private-candles');
        panel.querySelector('form').addEventListener('submit', () => {
          window.qaImportStart = performance.now();
          const watchdog = new MutationObserver(() => {
            if (!panel.querySelector('[role=status]').textContent.includes('40000 imported bars')) return;
            window.qaImportEnd = performance.now();
            watchdog.disconnect();
          });
          watchdog.observe(panel.querySelector('[role=status]'), { childList: true });
        }, { capture: true, once: true });
      });
      await panel.getByRole('button', { name: 'Load local candles' }).click();
      await panel.getByText(/40000 imported bars/).waitFor();
      await panel.locator('canvas').first().waitFor();
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      chart = await page.evaluate(() => {
        const start = window.qaImportStart;
        const longest = window.qaPerf.long.filter(([time, duration]) => time + duration > start)
          .reduce((max, [, duration]) => Math.max(max, duration), 0);
        const widget = performance.getEntriesByType('resource').find(row => row.name.includes('lightweight-charts-'));
        return { importMs: window.qaImportEnd - start, longestTaskMs: longest,
          maxObservedInteractionMs: Math.max(0, ...window.qaPerf.event), chartLibraryBytes: widget?.decodedBodySize };
      });
      await panel.getByLabel('Visible bars').selectOption('2000');
      await panel.locator('canvas').first().waitFor();
    }
    let retention;
    if (checkRetention) {
      const memory = async () => {
        await cdp.send('HeapProfiler.collectGarbage');
        const { usedSize } = await cdp.send('Runtime.getHeapUsage');
        return { heapBytes: usedSize, ...await cdp.send('Memory.getDOMCounters') };
      };
      const before = await memory();
      for (let visit = 0; visit < 4; visit++) {
        await page.goto(origin + routes.catalog, { waitUntil: 'load' });
        await page.goto(address, { waitUntil: 'load' });
        await page.locator('#public-chart-controls:not([inert])').waitFor();
      }
      retention = { revisits: 4, before, after: await memory() };
    }
    return { visits: captured, chart, retention };
  } finally { await context.close(); }
}

const variants = [];
const browser = await chromium.launch(process.env.QA_CHROMIUM_PATH ? { executablePath: process.env.QA_CHROMIUM_PATH } : {});
try {
  if (baseline) variants.push({ name: 'baseline', ...await serve(baseline) });
  variants.push({ name: 'candidate', ...await serve(candidate) });
  const samples = [];
  for (const [profile, options] of Object.entries(profiles)) {
    for (let iteration = 0; iteration < 5; iteration++) {
      const order = iteration % 2 ? [...variants].reverse() : variants;
      for (const variant of order) {
        samples.push({ variant: variant.name, profile, iteration, route: 'charts',
          ...await measure(browser, variant.origin, options, 'charts', iteration === 4) });
      }
    }
    for (const variant of variants) {
      for (const route of ['home', 'catalog', 'search', 'accountShell']) {
        samples.push({ variant: variant.name, profile, route,
          ...await measure(browser, variant.origin, options, route) });
      }
    }
  }
  await writeFile(output, JSON.stringify({ browser: browser.version(), os: platform(), cpu: cpus()[0]?.model,
    profiles, fixture: { rows: rowCount, bytes: csv.length },
    revisions: Object.fromEntries(variants.map(({ name, sourceCommit }) => [name, sourceCommit])), samples }, null, 2) + '\n');
  console.log('Wrote frontend performance samples for ' + samples.length + ' journeys.');
} finally {
  await browser.close();
  for (const variant of variants) variant.server.close();
}
