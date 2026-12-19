import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export async function checkAcademyProgressScope({ browser, engine, screenshots, site, track = () => {} }) {
  if (screenshots) await mkdir(screenshots, { recursive: true });
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, serviceWorkers: 'block', locale: 'en-US' });
    track(page);
    try {
      await page.route('**/*', route => route.request().url().startsWith(site + '/') ? route.continue() : route.abort());
      await page.goto(site + '/academy/');
      const dashboard = page.locator('[data-learning-dashboard]');
      const hero = page.locator('.page-hero');
      await dashboard.getByText('Saved on this device', { exact: true }).waitFor();
      const { lessons, tracks } = JSON.parse(await dashboard.locator('[data-learning-catalog]').textContent());
      const concepts = await page.locator('[data-ict-view="learn"] [data-category="concept"]').count();
      assert.ok(lessons.length > concepts && concepts > 0);
      assert.equal(new Set(lessons.map(item => item.id)).size, lessons.length);
      for (const theme of ['dark', 'light']) {
        if (theme === 'light') {
          await page.locator('#osThemeToggle').click();
          await page.locator('body.os-light').waitFor();
        }
        if (screenshots) {
          await hero.screenshot({ path: join(screenshots, 'academy-hero-' + engine + '-' + width + '-' + theme + '.png') });
          await dashboard.screenshot({ path: join(screenshots, 'academy-dashboard-' + engine + '-' + width + '-' + theme + '.png') });
        }
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Academy fits viewport');
      }
      assert.match(await hero.innerText(), new RegExp(lessons.length + ' curriculum lessons across ' + tracks.length + ' modules'));
      assert.match(await hero.innerText(), new RegExp(concepts + ' ICT reference concepts'));
      const count = dashboard.locator('[data-learning-completed]');
      const progress = dashboard.getByRole('progressbar', { name: 'Curriculum lesson completion' });
      assert.equal(await count.innerText(), '0 of ' + lessons.length + ' lessons');
      assert.deepEqual(await progress.evaluate(el => [el.value, el.max]), [0, lessons.length]);
      // Use disposable guest storage to model duplicate current-version evidence,
      // old-version evidence and an unknown lesson without altering production.
      await page.evaluate(async ([first, second]) => {
        const { openLearningRecords } = await import('/assets/learning-records.mjs');
        const records = await openLearningRecords('guest');
        try {
          for (const value of [
            { id: first.id, version: first.version }, { id: first.id, version: first.version },
            { id: second.id, version: 'outdated-fixture-version' }, { id: 'unknown-fixture-lesson', version: 1 },
          ]) {
            const result = await records.save({ id: crypto.randomUUID(), revision: 0, opId: crypto.randomUUID(),
              kind: 'progress', value: { ...value, status: 'completed', at: new Date().toISOString() } });
            if (result.status !== 'saved') throw new Error('Unable to seed isolated guest evidence');
          }
        } finally { records.close(); }
      }, lessons.slice(0, 2));
      await page.reload();
      await dashboard.getByText('Saved on this device', { exact: true }).waitFor();
      assert.equal(await count.innerText(), '1 of ' + lessons.length + ' lessons');
      assert.deepEqual(await progress.evaluate(el => [el.value, el.max]), [1, lessons.length]);
      await page.reload();
      await dashboard.getByText('Saved on this device', { exact: true }).waitFor();
      assert.equal(await count.innerText(), '1 of ' + lessons.length + ' lessons');
      console.log(engine + ' Academy ' + width + 'px: both themes, distinct counts, unique current lessons and guest reload passed');
    } finally { await page.close(); }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [dependencies, engine, screenshots] = process.argv.slice(2);
  const playwright = createRequire(join(dependencies, 'package.json'))('playwright');
  const browser = await playwright[engine].launch();
  try {
    await checkAcademyProgressScope({ browser, engine, screenshots, site: 'http://127.0.0.1:8798' });
  } finally { await browser.close(); }
}
