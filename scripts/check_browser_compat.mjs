// Run against the same disposable localhost server as the full Chromium suite.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { browserEvidence } from './qa_browser_evidence.mjs';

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
  for (const width of [320,1440]) {
    const page = await browser.newPage({viewport:{width,height:900}, serviceWorkers:'block'});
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
        await page.screenshot({ path: join(screenshots, 'dashboard-to-desk-cutover-' + cutover + '.png') });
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
      const opener = page.locator('.os-global-search');
      await opener.press('Enter');
      await page.getByRole('dialog',{name:'Search the site'}).waitFor();
      await page.keyboard.press('Escape');
      await page.getByRole('dialog').waitFor({state:'detached'});
      assert.ok(await opener.evaluate(node => node === document.activeElement));
      console.log(engine + ' passed Dashboard-to-Desk and search at ' + width + 'px in cutover ' + cutover);
    } finally { await page.close(); }
  }
} finally { await browser.close(); }
