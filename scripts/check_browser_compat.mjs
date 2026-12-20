// Run against the same disposable localhost server as the full Chromium suite.
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { browserEvidence } from './qa_browser_evidence.mjs';
import { checkAcademyProgressScope } from './check_academy_progress_scope.mjs';
import { checkOverviewReleases } from './check_overview_releases.mjs';

const [dependencies, engine, screenshots] = process.argv.slice(2);
if (!['chromium','firefox','webkit'].includes(engine)) throw new TypeError('Choose chromium, firefox or webkit');
const evidence = browserEvidence(process.env.QA_COMPAT_EVIDENCE, engine);
const playwright = createRequire(join(dependencies, 'package.json'))('playwright');
const site = 'http://127.0.0.1:8798';
const manifest = await (await fetch(site + '/route-manifest.json')).json();
assert.equal(typeof manifest.terminalCutover, 'boolean');
const requestedCutover = process.env.ICT_TERMINAL_CUTOVER;
if (requestedCutover === '0' || requestedCutover === '1') {
  assert.equal(manifest.terminalCutover, requestedCutover === '1');
}
const cutover = Number(manifest.terminalCutover);
if (screenshots) await mkdir(screenshots, { recursive: true });
const browser = await playwright[engine].launch();
try {
  await checkAcademyProgressScope({ browser, engine, screenshots, site, track: page => evidence.track(page) });
  await checkOverviewReleases({ browser, engine, screenshots, site, track: page => evidence.track(page) });
  if (engine === 'webkit' && cutover === 0) {
    const page = await browser.newPage({ locale:'en-US', serviceWorkers:'block' });
    evidence.track(page);
    try {
      await page.route('**/*', route => route.request().url().startsWith(site + '/') ? route.continue() : route.abort());
      await page.goto(site + '/charts/');
      const panel = page.locator('#private-candles');
      await panel.getByRole('button', {name:'Enable private preview'}).click();
      const rows = Array.from({length:30}, (_, i) =>
        [new Date(Date.UTC(2026, 2, 2, 14, i)).toISOString(),100,101,99,100,'FLAT','ESH6','2026-03-20'].join(','));
      await panel.getByLabel('Authorized CSV').setInputFiles({
        name:'synthetic.csv', mimeType:'text/csv',
        buffer:Buffer.from(['timestamp,open,high,low,close,signal,contract,expiry', ...rows].join('\n')),
      });
      await panel.getByLabel('Quote unit').fill('USD per index point');
      await panel.getByRole('button', {name:'Load local candles'}).click();
      await panel.getByText(/ESH6 · USD per index point · 30 imported bars/).waitFor();
      await panel.locator('canvas').first().waitFor();
    } finally { await page.close(); }
  }
  if (cutover === 0) {
    const page = await browser.newPage({ viewport:{width:390,height:844}, locale:'en-US', serviceWorkers:'block' });
    evidence.track(page);
    try {
      await page.route('**/*', route => route.request().url().startsWith(site + '/') ? route.continue() : route.abort());
      await page.goto(site + '/academy/practice/13/?chart=1&instrument=NQ');
      const lab = page.locator('[data-ict-practice="13"]');
      const labels = lab.locator('svg text[data-drawing-type="Text label"]');
      async function draw(text) {
        await lab.getByLabel('Drawing type').selectOption('Text label');
        await lab.getByLabel('Anchor candle').selectOption({index:3});
        await lab.getByLabel('Optional label').fill(text);
        await lab.getByRole('button', {name:'Add drawing', exact:true}).press('Enter');
        await lab.getByText('Saved on this device.', {exact:true}).waitFor();
      }
      async function checkBounds(label) {
        await label.waitFor();
        // Repaint replaces SVG children. Resolve and measure in one browser task.
        assert.ok(await label.evaluateAll(nodes => {
          if (nodes.length !== 1) return false;
          const [node] = nodes;
          const box = node.getBoundingClientRect();
          const chart = node.ownerSVGElement.getBoundingClientRect();
          return box.width > 0 && box.left >= chart.left - 1 && box.right <= chart.right + 1;
        }), 'Replay annotation must fit inside the plot');
      }
      await draw('NQ liquidity sweep');
      await checkBounds(labels.first());
      await page.reload();
      await checkBounds(labels.first());
      assert.equal(await labels.first().textContent(), 'NQ liquidity sweep');
      await page.setViewportSize({width:320,height:844});
      const long = 'W'.repeat(100);
      await draw(long);
      await labels.last().locator('title').waitFor({state:'attached'});
      await checkBounds(labels.last());
      assert.equal(await labels.last().locator('title').textContent(), long);
    } finally { await page.close(); }
  }
  if (cutover === 0) {
    const page = await browser.newPage({ viewport:{width:390,height:844}, locale:'en-US', serviceWorkers:'block' });
    evidence.track(page);
    try {
      await page.route('**/*', route => route.request().url().startsWith(site + '/') ? route.continue() : route.abort());
      // At 00:30 in New York the upcoming spring gap skips the 02:00 start.
      await page.clock.setFixedTime(new Date('2026-03-08T05:30:00Z'));
      await page.goto(site + '/sessions/');
      await page.locator('#sessionsTimezone').selectOption('Asia/Kolkata');
      const london = page.locator('.sessions-window-card').filter({ hasText:'London Killzone' });
      const state = london.locator('.sessions-window-state b');
      assert.equal(await state.innerText(), 'DST gap in New York');
      assert.match(await london.innerText(), /Time unresolved/);
      await page.locator('#sessionsWindowDate').fill('2026-03-09');
      assert.equal(await state.innerText(), 'Reference date');
      assert.match(await london.innerText(), /11:30\s*–\s*14:30/);

      await page.route('**/assets/runtime-config.js', route => route.fulfill({
        contentType:'application/javascript', body:'window.FINANCE_OS_CONFIG={apiBase:location.origin};'
      }));
      await page.route('**/api/v1/events**', route => {
        const rows = new URL(route.request().url()).pathname.endsWith('/fomc') ? [
          ['Year boundary', '2026-12-31', '2027-01-01'],
          ['Leap day', '2028-02-29', null],
          ['Impossible', '2026-02-29', null],
          ['Invalid end', '2026-04-30', '2026-04-31'],
          ['Reversed', '2026-05-02', '2026-05-01'],
        ] : [];
        return route.fulfill({json:{status:'fresh',events:rows.map(([title, scheduled_date, scheduled_end_date]) =>
          ({event_id:title, title, scheduled_date, scheduled_end_date, date_only:true, scheduled_timezone:'America/New_York'}))}});
      });
      await page.goto(site + '/sessions/?fixture=dates#calendar');
      await page.locator('#sessionsRange').selectOption('all');
      await page.getByText('Year boundary').waitFor();
      const downloading = page.waitForEvent('download');
      await page.locator('#sessionsExport').click();
      const ics = await readFile(await (await downloading).path(), 'utf8');
      assert.match(ics, /DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270102/);
      assert.match(ics, /DTSTART;VALUE=DATE:20280229\r\nDTEND;VALUE=DATE:20280301/);
      assert.equal(ics.split('BEGIN:VEVENT').length - 1, 2);
      assert.equal(await page.locator('.sessions-event-card').count(), 2);
      assert.match(await page.locator('#sessionsFeedState').innerText(), /PARTIAL/);
    } finally { await page.close(); }
  }
  for (const width of [320,1440]) {
    const page = await browser.newPage({
      viewport:{width,height:900}, locale:'en-US', timezoneId:'UTC', serviceWorkers:'block',
    });
    evidence.track(page);
    try {
      await page.route('**/*', route => route.request().url().startsWith(site + '/') ? route.continue() : route.abort());
      await page.goto(site + '/');
      await page.getByRole('link', { name: /Open Futures Desk/ }).click();
      await page.waitForURL(site + '/futures-intelligence/');
      const es = page.locator('#fiContractGrid button[data-market="es"]');
      await es.waitFor();
      assert.equal(await es.getAttribute('aria-pressed'), 'false');
      await es.press('Enter');
      assert.equal(await es.getAttribute('aria-pressed'), 'true');
      assert.match(await page.locator('#fiSelectedTitle').innerText(), /S&P 500/);
      if (screenshots && width === 1440) {
        await page.screenshot({ path: join(screenshots, engine + '-dashboard-to-desk-cutover-' + cutover + '.png') });
      }
      await page.goto(site + '/search/?q=C17');
      const concept = page.locator('[data-results] a[href="/academy/learn/c17/"]');
      await concept.waitFor();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await concept.press('Enter');
      await page.waitForURL(site + '/academy/learn/c17/');
      await page.goBack();
      await concept.waitFor();
      await page.reload();
      await concept.waitFor();
      await page.evaluate(() => {
        Object.defineProperty(AbortSignal, 'any', { configurable:true, value:undefined });
        Object.defineProperty(AbortSignal, 'timeout', { configurable:true, value:undefined });
      });
      const opener = page.locator('.os-global-search');
      await opener.press('Enter');
      const palette = page.getByRole('dialog',{name:'Search the site'});
      await palette.waitFor();
      const field = palette.getByRole('searchbox');
      await field.fill('C17');
      const result = palette.locator('a[href="/academy/learn/c17/"]');
      const failure = palette.getByText(/Search is unavailable/);
      await result.or(failure).first().waitFor();
      assert.ok(await result.isVisible(), engine + ' did not load command search without the optional AbortSignal helpers');
      // Some engines handle Escape on a nonempty search field before the dialog sees it.
      await field.clear();
      await page.keyboard.press('Escape');
      await palette.waitFor({state:'detached'});
      assert.ok(await opener.evaluate(node => node === document.activeElement));
      console.log(engine + ' passed Dashboard-to-Desk, C17 Back/reload and command search fallback at ' + width + 'px in cutover ' + cutover);
    } finally { await page.close(); }
  }
  if (engine === 'chromium' && cutover === 0) {
    const page = await browser.newPage({ viewport:{width:320,height:850}, locale:'en-US', serviceWorkers:'block' });
    evidence.track(page);
    try {
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('**/*', route => route.request().url().startsWith(site + '/') ? route.continue() : route.abort());
      await page.addInitScript(() => Object.defineProperty(navigator, 'language', { value:'en-US@posix' }));
      await page.goto(site + '/academy/practice/scenarios/');
      await page.locator('canvas').first().waitFor({state:'attached'});
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.deepEqual(errors, [], 'Scenario chart must format ticks with a valid locale');
      const lab = page.locator('[data-academy-scenarios]');
      await lab.locator('[data-stage="stage-1"]').waitFor();
      for (const select of await lab.locator('fieldset select').all()) await select.selectOption({ index: 1 });
      await lab.getByLabel('Decision rationale').fill('Wait for a close.');
      await lab.getByRole('button', { name: 'Save decision and reveal next stage' }).press('Enter');
      await lab.locator('[data-stage="stage-2"]').waitFor();
      await page.reload();
      await lab.locator('[data-stage="stage-2"]').waitFor();
      await lab.locator('summary').filter({ hasText: /Saved decisions for this attempt · 1 of/ }).press('Enter');
      assert.deepEqual(await lab.locator('.scenario-choices dd').allTextContents(),
        ['Liquidity sweep', 'Neutral', 'Closed displacement', 'Beyond the sweep extreme', 'Wait']);
      assert.equal(await lab.locator('tbody tr').count(), 6);
      assert.equal(await lab.getByText('Debrief', { exact: true }).count(), 0);
      assert.deepEqual(errors, []);
    } finally { await page.close(); }
  }
  if (engine !== 'firefox' && cutover === 0) {
    const page = await browser.newPage({
      viewport:{width:390,height:844}, locale:'en-US', timezoneId:'UTC', hasTouch:true, serviceWorkers:'block',
    });
    evidence.track(page);
    try {
      await page.route('**/*', route => route.request().url().startsWith(site + '/') ? route.continue() : route.abort());
      await page.goto(site + '/');
      await page.getByRole('link', {name:/Open Futures Desk/}).tap();
      await page.waitForURL(site + '/futures-intelligence/');
      const firstTier = page.locator('#fiTierFilters [data-tier="T1"]');
      const allTiers = page.locator('#fiTierFilters [data-tier="ALL"]');
      await firstTier.tap();
      assert.equal(await firstTier.getAttribute('aria-pressed'), 'true');
      await page.setViewportSize({width:844,height:390});
      await allTiers.tap();
      assert.equal(await allTiers.getAttribute('aria-pressed'), 'true');
      await page.setViewportSize({width:390,height:844});
      assert.equal(await allTiers.getAttribute('aria-pressed'), 'true');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      console.log(engine + ' passed emulated touch navigation and filter selection after rotating');
    } finally { await page.close(); }
  }
} finally { await browser.close(); }
