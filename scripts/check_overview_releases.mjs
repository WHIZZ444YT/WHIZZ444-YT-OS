import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const fixtures = [
  { event_id: 'timed', title: 'Synthetic GDP release with a long publisher-provided title', scheduled_date: '2099-11-02', scheduled_at_utc: '2099-11-02T13:30:00.000Z' },
  { event_id: 'date', title: 'Synthetic committee date', scheduled_date: '2099-11-03', date_only: true, scheduled_at_utc: null },
  { event_id: 'invalid', title: 'Synthetic unverified time', scheduled_date: '2099-11-04', scheduled_at_utc: 'not-a-timestamp' },
];
export async function checkOverviewReleases({ browser, engine, screenshots, site, track = () => {} }) {
  if (screenshots) await mkdir(screenshots, { recursive: true });
  for (const width of [390, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 }, locale: 'en-IN', timezoneId: 'Asia/Kolkata', serviceWorkers: 'block',
    });
    track(page);
    try {
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('**/*', route => {
        const target = new URL(route.request().url());
        if (target.origin !== site) return route.abort();
        if (target.pathname === '/assets/runtime-config.js') return route.fulfill({
          contentType: 'text/javascript', body: 'window.FINANCE_OS_CONFIG={apiBase:' + JSON.stringify(site) + '};',
        });
        if (target.pathname === '/api/v1/events') return route.fulfill({ json: { status: 'fresh', events: fixtures } });
        if (target.pathname.startsWith('/api/v1/')) return route.fulfill({ json: { status: 'unavailable' } });
        return route.continue();
      });
      await page.goto(site + '/');
      const panel = page.locator('[aria-labelledby="overviewCalendarTitle"]');
      const rows = panel.locator('#overviewEvents li');
      await rows.first().waitFor();
      assert.equal(await rows.count(), 3);
      for (const theme of ['dark', 'light']) {
        if (theme === 'light') {
          await page.locator('#osThemeToggle').click();
          await page.locator('body.os-light').waitFor();
        }
        if (screenshots) await panel.screenshot({ path: join(screenshots, engine + '-' + width + '-' + theme + '.png'), animations: 'disabled' });
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'No page-wide overflow');
        const timed = rows.nth(0).locator('time');
        assert.equal(await timed.count(), 1, 'Timed release has a semantic, machine-readable time element');
        assert.equal(await timed.getAttribute('datetime'), fixtures[0].scheduled_at_utc);
        assert.match(await timed.innerText(), /02 Nov 2099.*19:00/);
        assert.match(await timed.innerText(), /GMT\+5:30|IST/);
        assert.match(await rows.nth(0).innerText(), /BLS.*FRESH SNAPSHOT/s);
        const date = rows.nth(1).locator('time');
        assert.equal(await date.getAttribute('datetime'), '2099-11-03');
        assert.match(await rows.nth(1).innerText(), /03 Nov 2099.*date only/i);
        assert.equal(await rows.nth(2).locator('time').getAttribute('datetime'), '2099-11-04');
        assert.match(await rows.nth(2).innerText(), /Time unavailable/i);
        assert.doesNotMatch(await panel.innerText(), /not-a-timestamp|T13:30:00/);
        assert.ok(await rows.evaluateAll(items => items.every(item => item.scrollWidth <= item.clientWidth + 1)), 'Release rows fit their cards');
      }
      await page.locator('#overviewTimezone').selectOption('UTC');
      assert.match(await rows.nth(0).locator('time').innerText(), /02 Nov 2099.*13:30.*UTC/);
      assert.equal(await rows.nth(1).locator('time').getAttribute('datetime'), '2099-11-03');
      assert.match(await rows.nth(1).innerText(), /03 Nov 2099.*date only/i);
      await page.reload();
      await rows.first().locator('time').waitFor();
      assert.match(await rows.nth(0).locator('time').innerText(), /13:30.*UTC/);
      await page.locator('#overviewTimezone').selectOption('America/New_York');
      assert.match(await rows.nth(1).innerText(), /03 Nov 2099.*date only/i);
      assert.deepEqual(errors, []);
      console.log(engine + ' ' + width + 'px both themes: release timestamps, date-only handling, invalid time, status, timezone persistence and layout passed');
    } finally { await page.close(); }
  }
}

// Standalone invocation for focused regression checks; the main CI compatibility suite imports the same fixture.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [dependencies, engine, screenshots] = process.argv.slice(2);
  const playwright = createRequire(join(dependencies, 'package.json'))('playwright');
  const browser = await playwright[engine].launch();
  try {
    await checkOverviewReleases({ browser, engine, screenshots, site: 'http://127.0.0.1:8798' });
  } finally { await browser.close(); }
}
