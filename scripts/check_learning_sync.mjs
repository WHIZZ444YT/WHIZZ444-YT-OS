import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const { chromium } = createRequire(join(process.argv[2], 'package.json'))('playwright');
const site = 'http://127.0.0.1:8798';
const routePath = '/academy/notes/';
const fixturePath = '/__qa_learning_sync';
const owner = '78000000-0000-4000-8000-000000000001';
const noteId = '78000000-0000-4000-8000-000000000010';
const seedOp = '78000000-0000-4000-8000-000000000020';
const firstOp = '78000000-0000-4000-8000-000000000021';
const secondOp = '78000000-0000-4000-8000-000000000022';
const sessionKey = 'finance-os-supabase-session-v1';

const manifest = await (await fetch(site + '/route-manifest.json')).json();
assert.ok(manifest.routes[routePath], 'Academy Notes is present in the generated route manifest');
const browser = await chromium.launch();
const receipts = new Map();
let cloudNote, firstRevision, dropAcknowledgement = true;
const uploadAttempts = [];

async function device(token) {
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 } });
  context.setDefaultTimeout(15000);
  let serveStale = false;
  await context.route('**/*', route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== site) return route.abort();
    if (url.pathname === '/assets/runtime-config.js') {
      return route.fulfill({
        contentType: 'application/javascript',
        body: 'window.FINANCE_OS_CONFIG={learningCloudSync:true,supabaseAnonKey:"fixture",supabaseUrl:location.origin+' +
          JSON.stringify(fixturePath) + '};',
      });
    }
    if (!url.pathname.startsWith(fixturePath + '/')) return route.continue();
    if (request.headers().authorization !== 'Bearer ' + token) return route.fulfill({ status: 401, json: {} });
    const path = url.pathname.slice(fixturePath.length);
    if (path === '/auth/v1/user') return route.fulfill({ json: { id: owner } });
    if (path === '/rest/v1/learning_records') {
      const revision = serveStale ? firstRevision : cloudNote;
      return route.fulfill({ json: revision && !url.searchParams.has('or') ? [revision] : [] });
    }
    if (path !== '/rest/v1/rpc/apply_learning_mutation') return route.fulfill({ status: 404, json: {} });
    const input = request.postDataJSON();
    assert.equal(input.record_id, noteId);
    assert.equal(input.record_type, 'learning-note');
    uploadAttempts.push({ token, operation: input.operation_id, base: input.expected_revision });
    let receipt = receipts.get(input.operation_id);
    if (receipt) {
      assert.deepEqual(input, receipt.input, 'A retry uses the identical mutation payload');
    } else if ((cloudNote?.revision ?? 0) !== input.expected_revision) {
      return route.fulfill({ json: { status: 'conflict', record: cloudNote } });
    } else {
      const revision = input.expected_revision + 1;
      const updated_at = '2026-12-04T12:00:00.00000' + revision + '+00:00';
      cloudNote = { id: noteId, user_id: owner, schema_version: 1, revision, updated_at, deleted_at: null,
        last_op_id: input.operation_id, payload: { type: input.record_type, value: input.record_value } };
      receipt = { input, reply: { status: 'saved', revision, updated_at } };
      receipts.set(input.operation_id, receipt);
      firstRevision ??= cloudNote;
    }
    if (dropAcknowledgement && input.operation_id === seedOp) return route.fulfill({ status: 503, json: {} });
    return route.fulfill({ json: receipt.reply });
  });
  const page = await context.newPage();
  await page.goto(site + routePath);
  const panel = page.locator('[data-learning-cloud]');
  await panel.getByText('Guest learning records stay on this device.').waitFor();
  await page.evaluate(([key, token, id]) => {
    localStorage.setItem(key, JSON.stringify({ access_token: token, user: { id } }));
  }, [sessionKey, token, owner]);
  await page.reload();
  await panel.getByText(/^Synced/).waitFor();
  return { page, panel, useStaleRead: () => { serveStale = true; } };
}

function state(page) {
  return page.evaluate(async ([owner, note]) => {
    const { openLearningRecords } = await import('/assets/learning-records.mjs');
    const db = await openLearningRecords(owner);
    try {
      const row = await db.get(note);
      return { revision: row?.revision ?? 0, title: row?.value?.title ?? null,
        pending: (await db.cloudPending()).map(item => item.opId) };
    } finally { db.close(); }
  }, [owner, noteId]);
}

async function save(page, base, operation, title) {
  const result = await page.evaluate(async ([owner, id, revision, opId, title]) => {
    const { openLearningRecords } = await import('/assets/learning-records.mjs');
    const db = await openLearningRecords(owner);
    try {
      return (await db.save({ id, revision, opId, kind: 'learning-note',
        value: { title, body: 'Disposable concurrency fixture', tags: [] } })).status;
    } finally { db.close(); }
  }, [owner, noteId, base, operation, title]);
  assert.equal(result, 'saved');
}

try {
  const first = await device('first-device');
  await save(first.page, 0, seedOp, 'Initial sync');
  await first.panel.getByText(/Synchronization failed.*Pending changes/).waitFor();
  assert.deepEqual(await state(first.page), { revision: 1, title: 'Initial sync', pending: [seedOp] });
  assert.equal(receipts.size, 1, 'The initial write committed despite the lost response');

  await first.page.reload();
  await first.panel.getByText(/Synchronization failed.*Pending changes/).waitFor();
  assert.deepEqual((await state(first.page)).pending, [seedOp]);
  dropAcknowledgement = false;
  await first.panel.locator('[data-learning-cloud-retry]').click();
  await first.panel.getByText(/^Synced/).waitFor();
  assert.deepEqual((await state(first.page)).pending, []);
  assert.ok(uploadAttempts.filter(item => item.operation === seedOp).length >= 2);
  assert.equal(receipts.size, 1, 'Replay did not create a second receipt');

  const second = await device('second-device');
  assert.deepEqual(await state(second.page), { revision: 1, title: 'Initial sync', pending: [] });

  const accepted = first.page.waitForResponse(response =>
    response.url().endsWith('/apply_learning_mutation') && response.request().postDataJSON().operation_id === firstOp);
  await save(first.page, 1, firstOp, 'Accepted version');
  assert.equal((await accepted).status(), 200);
  await first.panel.getByText(/^Synced/).waitFor();
  assert.deepEqual(await state(first.page), { revision: 2, title: 'Accepted version', pending: [] });
  await save(second.page, 1, secondOp, 'Competing version');
  await second.panel.getByText(/Review the conflicting revisions/).waitFor();
  await second.panel.getByText(/device revision 2 · cloud revision 2/).waitFor();
  assert.deepEqual(await state(second.page), { revision: 2, title: 'Competing version', pending: [secondOp] });
  assert.equal(receipts.size, 2);
  assert.equal(cloudNote.payload.value.title, 'Accepted version');
  await second.panel.getByRole('button', { name: 'Use cloud version' }).click();
  await second.panel.getByText(/^Synced/).waitFor();
  assert.deepEqual(await state(second.page), { revision: 2, title: 'Accepted version', pending: [] });

  await second.page.reload();
  await second.panel.getByText(/^Synced/).waitFor();
  assert.deepEqual(await state(second.page), { revision: 2, title: 'Accepted version', pending: [] });
  second.useStaleRead();
  const staleRead = second.page.waitForResponse(response => response.url().includes('/learning_records?'));
  await second.page.reload();
  assert.equal((await (await staleRead).json())[0].revision, 1);
  await second.panel.getByText(/^Synced/).waitFor();
  assert.deepEqual(await state(second.page), { revision: 2, title: 'Accepted version', pending: [] });
  console.log('Learning sync fixture passed: acknowledgement loss, reload, replay, second device, conflict, and stale read.');
} finally {
  await browser.close();
}
