import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, resolve, sep } from 'node:path';

const [dependencies] = process.argv.slice(2);
const { chromium } = createRequire(resolve(dependencies, 'package.json'))('playwright');
const browser = await chromium.launch(
  process.env.QA_CHROMIUM_PATH ? { executablePath: process.env.QA_CHROMIUM_PATH } : {}
);
const origin = 'http://127.0.0.1:8798';
const dist = resolve('dist');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript',
  '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2' };
async function useBuiltSite(context) {
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const file = resolve(dist, '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(dist + sep)) return route.fulfill({ status: 404 });
    if (url.pathname === '/assets/public-search.js') {
      // Allow the static shell to paint before the search module initializes.
      await new Promise(resolve => setTimeout(resolve, 700));
    }
    try {
      await route.fulfill({ body: await readFile(file), contentType: types[extname(file)] });
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      await route.fulfill({ status: 404 });
    }
  });
}
const profiles = [
  { name: 'desktop', viewport: { width: 1440, height: 900 }, cpu: 1 },
  { name: 'mobile', viewport: { width: 390, height: 844 }, cpu: 4 },
];

try {
  const mobile = await browser.newContext({
    viewport: { width: 320, height: 500 }, serviceWorkers: 'block', reducedMotion: 'reduce', hasTouch: true,
  });
  try {
    await useBuiltSite(mobile);
    const page = await mobile.newPage();
    await page.goto(origin + '/search/');
    const toggle = page.getByRole('button', { name: 'Open navigation' });
    for (const size of ['100%', '200%']) {
      await page.evaluate(value => { document.documentElement.style.fontSize = value; }, size);
      await toggle.press('Enter');
      const close = page.getByRole('dialog').getByRole('button', { name: 'Close navigation', exact: true });
      assert.ok(await close.evaluate(button => {
        const bounds = button.getBoundingClientRect();
        const drawer = button.closest('[role="dialog"]').getBoundingClientRect();
        // Leave room for the 3px focus outline and its 3px offset.
        return bounds.left >= drawer.left + 6 && bounds.right <= drawer.right - 6 &&
          bounds.height >= 44 && button.scrollWidth <= button.clientWidth;
      }), 'Close button and focus ring must fit inside the drawer at ' + size);
      await close.tap();
      assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    }
  } finally {
    await mobile.close();
  }
  const runs = [];
  for (const { name, viewport, cpu } of profiles) {
    for (let sample = 0; sample < 3; sample++) {
      const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
      try {
        await useBuiltSite(context);
        const page = await context.newPage();
        const cdp = await context.newCDPSession(page);
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
        await page.addInitScript(() => {
          window.searchLayoutShifts = [];
          new PerformanceObserver(list => {
            for (const entry of list.getEntries()) {
              if (!entry.hadRecentInput) window.searchLayoutShifts.push({
                time: entry.startTime,
                score: entry.value,
                sources: entry.sources.map(({ node }) =>
                  node?.closest?.('nav, footer, summary, [role=status], form')?.outerHTML.split('>')[0] ??
                  node?.nodeName ?? '(detached)'),
              });
            }
          }).observe({ type: 'layout-shift', buffered: true });
        });
        await page.goto(origin + '/search/?q=FVG');
        const field = page.getByRole('searchbox', { name: 'Search the site' });
        const first = page.locator('[data-results] a').first();
        await first.waitFor();
        await page.evaluate(() => new Promise(resolve => {
          requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 100)));
        }));
        const shifts = await page.evaluate(() => window.searchLayoutShifts);
        let cls = 0, sessionStart = 0, previous = -Infinity, sessionScore = 0;
        for (const { time, score } of shifts) {
          if (time - previous >= 1000 || time - sessionStart >= 5000) {
            sessionStart = time;
            sessionScore = 0;
          }
          sessionScore += score;
          previous = time;
          cls = Math.max(cls, sessionScore);
        }
        runs.push({ name, sample, cls, shifts });
        assert.equal(await field.inputValue(), 'FVG');
        await field.press('ArrowDown');
        assert.equal(await first.evaluate(link => link === document.activeElement), true);
      } finally {
        await context.close();
      }
    }
  }
  console.log(JSON.stringify(runs));
  for (const { name, sample, cls } of runs) {
    assert.ok(cls <= 0.1, `${name} sample ${sample + 1} CLS ${cls.toFixed(4)} exceeds 0.1`);
  }
  const fallback = await browser.newContext({ javaScriptEnabled: false, serviceWorkers: 'block' });
  await useBuiltSite(fallback);
  const noScript = await fallback.newPage();
  await noScript.goto(origin + '/search/?q=FVG');
  await noScript.locator('#public-search summary').press('Enter');
  await noScript.getByRole('navigation', { name: 'Browse public pages' }).getByRole('link').first().waitFor();
} finally {
  await browser.close();
}
