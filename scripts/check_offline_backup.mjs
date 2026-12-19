import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const [dependencies, output] = process.argv.slice(2);
const { chromium } = createRequire(join(dependencies, 'package.json'))('playwright');
const site = 'http://127.0.0.1:8798';
const settings = '/academy/settings/';
const notes = '/academy/notes/';
const browser = await chromium.launch();
const fixture = [
  ['79000000-0000-4000-8000-000000000001', '79000000-0000-4000-8000-000000000011', 'Round-trip note A'],
  ['79000000-0000-4000-8000-000000000002', '79000000-0000-4000-8000-000000000012', 'Round-trip note B'],
];

async function profile() {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'allow' });
  context.setDefaultTimeout(15000);
  await context.route('**/*', route => route.request().url().startsWith(site + '/') ? route.continue() : route.abort());
  await context.route('**/assets/runtime-config.js', route => route.fulfill({
    contentType: 'application/javascript', body: 'window.FINANCE_OS_CONFIG = {};',
  }));
  const page = await context.newPage();
  await page.goto(site + settings);
  const section = page.locator('[data-device-backup]');
  await section.locator('[data-backup-status]').getByText(/Guest device profile/).waitFor();
  return { context, page, section };
}

function snapshot(page) {
  return page.evaluate(async () => {
    const { openLearningRecords } = await import('/assets/learning-records.mjs');
    const db = await openLearningRecords('guest');
    try { return (await db.backupSnapshot()).backup.records; }
    finally { db.close(); }
  });
}

async function download(page, button) {
  const exported = page.waitForEvent('download');
  await button.click();
  return readFile(await (await exported).path(), 'utf8');
}

try {
  const routeManifest = await (await fetch(site + '/route-manifest.json')).json();
  assert.ok(routeManifest.routes[settings] && routeManifest.routes[notes]);
  const manifest = await (await fetch(site + '/manifest.webmanifest')).json();
  assert.equal(manifest.display, 'standalone');
  assert.equal(new URL(manifest.scope, site + '/manifest.webmanifest').origin, site);
  assert.equal(new URL(manifest.start_url, site + '/manifest.webmanifest').pathname, '/index.html');
  assert.ok(manifest.icons.length);

  const source = await profile();
  await source.page.evaluate(async rows => {
    const { openLearningRecords } = await import('/assets/learning-records.mjs');
    const db = await openLearningRecords('guest');
    try {
      for (const [id, opId, title] of rows) {
        const result = await db.save({ id, opId, revision: 0, kind: 'learning-note',
          value: { title, body: 'Synthetic body for ' + title, tags: [], context: '', related: '', video: '',
            lessonId: null, seconds: null, screenshot: null, pinned: false, favorite: false, archived: false, deletedAt: null } });
        if (result.status !== 'saved') throw new Error('Disposable source note could not be created');
      }
    } finally { db.close(); }
  }, fixture);
  const exports = source.section.locator('[data-backup-exports]');
  const json = await download(source.page, exports.locator('button[value="json"]'));
  const backup = JSON.parse(json);
  assert.equal(backup.version, 1);
  assert.deepEqual(backup.records.map(row => row.id).sort(), fixture.map(row => row[0]).sort());
  const csv = await download(source.page, exports.locator('button[value="csv"]'));
  const markdown = await download(source.page, exports.locator('button[value="md"], button[value="markdown"]'));
  for (const [id, , title] of fixture) {
    assert.ok(csv.includes(id) && csv.includes(title), 'CSV contains the disposable ID and title');
    assert.ok(markdown.includes(id) && markdown.includes(title), 'Markdown contains the disposable ID and title');
  }
  await source.context.close();

  const target = await profile();
  await target.page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  const status = target.section.locator('[data-backup-status]');
  const preview = target.section.locator('[data-backup-preview]');
  const confirm = target.section.getByRole('button', { name: 'Confirm device restore' });
  const input = target.section.getByLabel('Choose an Academy JSON backup');
  const choose = data => input.setInputFiles({ name: 'device-fixture.json', mimeType: 'application/json', buffer: Buffer.from(data) });
  const versionOne = JSON.stringify({ ...backup, exportedAt: '2026-12-04T12:00:00Z' });

  assert.deepEqual(await snapshot(target.page), []);
  await choose(versionOne);
  await preview.getByText('2 new · 0 identical · 0 conflicts · 0 rejected.').waitFor();
  assert.deepEqual(await snapshot(target.page), []);
  await target.page.reload();
  await status.getByText(/0 saved records/).waitFor();
  assert.equal(await preview.isVisible(), false, 'Leaving the preview discards the unconfirmed restore');
  assert.deepEqual(await snapshot(target.page), []);

  await choose(JSON.stringify({ ...backup, version: 2 }));
  await status.getByText(/Unsupported.*No records changed/).waitFor();
  assert.deepEqual(await snapshot(target.page), []);

  for (const change of [{ kind: [backup.records[0].kind] }, { updatedAt: '2026-02-29T12:00:00Z' }]) {
    const records = backup.records.map((row, index) => index === 0 ? { ...row, ...change } : row);
    await choose(JSON.stringify({ ...backup, records }));
    await status.getByText(/invalid records.*No records changed/).waitFor();
    assert.equal(await confirm.isVisible(), false);
    assert.deepEqual(await snapshot(target.page), []);
  }

  await choose(versionOne);
  await confirm.click();
  await status.getByText(/previous snapshot is retained/).waitFor();
  await target.section.getByRole('button', { name: 'Verify and keep restored records' }).click();
  await status.getByText(/Restore verified/).waitFor();
  assert.deepEqual(await snapshot(target.page), backup.records);
  await choose(versionOne);
  await status.getByText('All records in this backup are already present.').waitFor();
  await preview.getByText('0 new · 2 identical · 0 conflicts · 0 rejected.').waitFor();
  assert.equal(await confirm.isVisible(), false);
  assert.deepEqual(await snapshot(target.page), backup.records);
  await mkdir(output, { recursive: true });
  await target.page.screenshot({ path: join(output, 'qa30-repeat-import.png') });

  await choose(json.slice(0, -10));
  await status.getByText(/not readable JSON.*No records changed/).waitFor();
  assert.deepEqual(await snapshot(target.page), backup.records);

  await target.context.setOffline(true);
  const offline = await target.page.reload();
  assert.equal(offline.fromServiceWorker(), true);
  await status.getByText(/2 saved records/).waitFor();
  await target.section.getByText(/Offline. Device storage/).waitFor();
  assert.deepEqual(await snapshot(target.page), backup.records);
  const notebook = await target.page.goto(site + notes);
  assert.equal(notebook.fromServiceWorker(), true);
  await target.page.getByRole('button', { name: 'New note', exact: true }).click();
  await target.page.getByLabel('Title', { exact: true }).fill('Note written offline');
  const offlineBody = target.page.getByLabel('Note body (Markdown)', { exact: true });
  await offlineBody.fill('Body entered while the network was disabled.');
  await target.page.getByRole('button', { name: 'Save note', exact: true }).click();
  await target.page.locator('[data-note-save-status]').getByText('Saved on this device.', { exact: true }).waitFor();
  const offlineId = new URL(target.page.url()).searchParams.get('note');
  assert.ok(offlineId, 'The notebook opened the selected note URL');
  const reopened = await target.page.reload();
  assert.equal(reopened.fromServiceWorker(), true);
  await target.page.locator('[data-note-save-status]').getByText('Saved on this device.', { exact: true }).waitFor();
  assert.equal(new URL(target.page.url()).searchParams.get('note'), offlineId);
  assert.equal(await offlineBody.inputValue(), 'Body entered while the network was disabled.');
  assert.ok(!(await target.page.evaluate(async () => {
    const keys = (await caches.keys()).filter(key => key.startsWith('fios-shell-'));
    const requests = await Promise.all(keys.map(async key => (await caches.open(key)).keys()));
    return requests.flat().some(request => new URL(request.url).search);
  })), 'Selected-note URLs never become cache keys');

  await target.context.setOffline(false);
  await target.page.goto(site + settings);
  await status.getByText(/3 saved records/).waitFor();
  await target.section.getByText(/Online. Backups are handled/).waitFor();
  const reconnected = await snapshot(target.page);
  assert.deepEqual(reconnected.filter(row => row.id !== offlineId), backup.records);
  assert.equal(reconnected.find(row => row.id === offlineId)?.value.title, 'Note written offline');
  // Cancelling keeps the offline note. Confirming removes its editor without losing keyboard focus.
  await target.page.goto(site + notes + '?note=' + offlineId);
  await target.page.locator('[data-note-save-status]').getByText('Saved on this device.', { exact: true }).waitFor();
  const remove = target.page.locator('[data-note-delete]');
  target.page.once('dialog', dialog => dialog.dismiss());
  await remove.press('Enter');
  assert.equal(await offlineBody.inputValue(), 'Body entered while the network was disabled.');
  target.page.once('dialog', dialog => dialog.accept());
  await remove.press('Enter');
  await target.page.getByText('Note deleted from this notebook.', { exact: true }).waitFor();
  assert.ok(await target.page.locator('[data-note-new]').evaluate(node => document.activeElement === node),
    'New note receives keyboard focus when the deleted editor closes');
  assert.equal(new URL(target.page.url()).searchParams.has('note'), false);
  assert.deepEqual((await snapshot(target.page)).filter(row => row.id !== offlineId), backup.records);
  console.log('Offline backup fixture passed: JSON/CSV/Markdown, abandoned preview, schema rejection, round trip, duplicate and corrupt imports, offline note save and selected-note reload, and reconnect.');
} finally {
  await browser.close();
}
