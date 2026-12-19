import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const { chromium } = createRequire(join(process.argv[2], 'package.json'))('playwright');
const site = 'http://127.0.0.1:8798';
const accountUrl = site + '/account/';
const fixturePath = '/__qa_account_auth';
const sessionKey = 'finance-os-supabase-session-v1';
const password = 'SyntheticPassword2026!';
const owners = [
  { id: 'a0000000-0000-4000-8000-000000000001', email: 'first@example.invalid', note: 'First fixture note' },
  { id: 'a0000000-0000-4000-8000-000000000002', email: 'second@example.invalid', note: 'Second fixture note' },
];

const manifest = await (await fetch(site + '/route-manifest.json')).json();
assert.ok(manifest.routes['/account/'], 'Account route appears in the generated manifest');
const browser = await chromium.launch();

async function fixtureContext({ offlineShell = false } = {}) {
  const context = await browser.newContext({ serviceWorkers: offlineShell ? 'allow' : 'block' });
  context.setDefaultTimeout(10000);
  const calls = { signup: 0, recover: 0, refresh: 0, logout: 0, privateReads: 0 };
  let refreshAllowed = true;
  const session = (owner, renewed = false) => ({
    access_token: owner.id + (renewed ? '-renewed' : ''),
    refresh_token: owner.id,
    expires_in: 3600,
    user: { id: owner.id, email: owner.email },
  });

  await context.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== site) return route.abort();
    if (url.pathname === '/assets/runtime-config.js') {
      return route.fulfill({
        contentType: 'application/javascript',
        body: 'window.FINANCE_OS_CONFIG={supabaseUrl:location.origin+' +
          JSON.stringify(fixturePath) + ',supabaseAnonKey:"fixture"};',
      });
    }
    if (!url.pathname.startsWith(fixturePath + '/')) return route.continue();

    const path = url.pathname.slice(fixturePath.length);
    const reply = (json, status = 200) => route.fulfill({
      json, status, headers: { 'cache-control': 'private, no-store' },
    });
    const bearer = request.headers().authorization;
    const owner = owners.find(user => bearer === 'Bearer ' + user.id ||
      bearer === 'Bearer ' + user.id + '-renewed');
    if (path === '/auth/v1/signup') {
      calls.signup++;
      return reply({});
    }
    if (path === '/auth/v1/recover') {
      calls.recover++;
      return reply({});
    }
    if (path === '/auth/v1/token') {
      const credentials = request.postDataJSON();
      if (url.searchParams.get('grant_type') === 'refresh_token') {
        calls.refresh++;
        const user = owners.find(item => item.id === credentials.refresh_token);
        return refreshAllowed && user ? reply(session(user, true)) :
          reply({ message: 'Fixture refresh rejected.' }, 400);
      }
      const user = owners.find(item => item.email === credentials.email);
      return user && credentials.password === password ? reply(session(user)) :
        reply({ message: 'Fixture credentials rejected.' }, 400);
    }
    if (!owner) return reply({ message: 'Fixture session required.' }, 401);
    if (path === '/auth/v1/user') return reply({ id: owner.id, email: owner.email });
    if (path === '/auth/v1/logout') {
      calls.logout++;
      return reply({});
    }
    if (request.method() === 'GET' && path.startsWith('/rest/v1/')) {
      calls.privateReads++;
      if (path.endsWith('/research_notes')) {
        return reply([{
          id: owner.id, user_id: owner.id, market: 'NQ', thesis: owner.note,
          created_at: '2026-12-01T00:00:00Z', updated_at: '2026-12-01T00:00:00Z',
        }]);
      }
      return reply([]);
    }
    return reply({ message: 'Unexpected fixture request.' }, 404);
  });
  return { context, calls, rejectRefresh: () => { refreshAllowed = false; } };
}

async function checkSharedCache(page) {
  const shell = await page.evaluate(async () => {
    const names = (await caches.keys()).filter(key => key.startsWith('fios-shell-'));
    const entries = [];
    for (const name of names) {
      const cache = await caches.open(name);
      for (const request of await cache.keys()) {
        const response = await cache.match(request);
        entries.push({ path: new URL(request.url).pathname, body: await response.text() });
      }
    }
    return entries;
  });
  assert.ok(shell.some(entry => entry.path === '/'), 'The public offline shell is present');
  assert.ok(shell.every(entry => entry.path !== '/account/' && !entry.path.startsWith(fixturePath + '/')),
    'The shared shell excludes Account and its private API routes');
  assert.ok(shell.every(entry => owners.every(owner => !entry.body.includes(owner.note) &&
    !entry.body.includes(owner.email))), 'Shared cache bodies exclude the synthetic private markers');
}

const guestHeading = page => page.getByRole('heading', { name: 'Sign in to your private workspace' });
async function signIn(page, owner, credential = password) {
  await page.locator('#authEmail').fill(owner.email);
  await page.locator('#authPassword').fill(credential);
  await page.locator('#authSubmit').click();
}
async function checkOwnerNote(page, owner, otherOwner) {
  await page.locator('#identity').filter({ hasText: /^Signed in$/ }).waitFor();
  await page.locator('[data-tab="research"]').click();
  await page.locator('#tab-research').getByText(owner.note, { exact: true }).first().waitFor();
  assert.equal(await page.locator('#tab-research').getByText(otherOwner.note, { exact: true }).count(), 0);
}
async function expireSession(page) {
  await page.evaluate(key => {
    const session = JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key, JSON.stringify({ ...session, expires_at: 1 }));
  }, sessionKey);
  await page.reload();
}

try {
  const first = await fixtureContext({ offlineShell: true });
  const second = await fixtureContext();
  const firstPage = await first.context.newPage();
  const secondPage = await second.context.newPage();
  await firstPage.goto(accountUrl);
  await secondPage.goto(accountUrl);
  await guestHeading(firstPage).waitFor();
  await guestHeading(secondPage).waitFor();
  await firstPage.evaluate(() => navigator.serviceWorker.register('/sw.js'));
  await firstPage.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  assert.equal(first.calls.privateReads + second.calls.privateReads, 0);

  await firstPage.locator('[data-mode="signup"]').click();
  await firstPage.locator('#authEmail').fill(owners[0].email);
  await firstPage.locator('#authPassword').fill(password);
  await firstPage.locator('#authSubmit').click();
  await firstPage.getByText('Account created. Verify your email, then sign in.').waitFor();
  await firstPage.locator('[data-mode="reset"]').click();
  await firstPage.locator('#authSubmit').click();
  await firstPage.getByText('Password reset email requested. Check your inbox.').waitFor();
  assert.equal(first.calls.signup, 1);
  assert.equal(first.calls.recover, 1);

  await firstPage.locator('[data-mode="signin"]').click();
  await signIn(firstPage, owners[0], 'incorrect fixture password');
  await firstPage.getByText('Fixture credentials rejected.').waitFor();
  assert.equal(first.calls.privateReads, 0);
  await signIn(firstPage, owners[0]);
  await signIn(secondPage, owners[1]);
  await checkOwnerNote(firstPage, owners[0], owners[1]);
  await checkOwnerNote(secondPage, owners[1], owners[0]);

  await firstPage.locator('[data-tab="account"]').click();
  await firstPage.getByRole('heading', { name: 'Delete account and private data' }).waitFor();
  assert.equal(await firstPage.locator('#deleteAccountForm button').isDisabled(), true);

  const legacyKey = 'ictfos.journal.v1';
  const marker = 'fios.p5.imported.' + owners[0].id;
  const trade = { id: 'fixture', direction: 'long', market: 'MNQ' };
  const reads = first.calls.privateReads;
  for (const [raw, message] of [
    [JSON.stringify([trade, { direction: 'unknown' }]), /direction/i],
    ['{', /unreadable/i],
    [JSON.stringify(Array(1001).fill(trade)), /limit/i],
    [JSON.stringify([trade, trade]), /duplicate/i],
  ]) {
    await firstPage.evaluate(([key, value]) => localStorage.setItem(key, value), [legacyKey, raw]);
    await firstPage.locator('#importLocal').click();
    await firstPage.getByRole('status').filter({ hasText: message }).waitFor();
    assert.equal(await firstPage.evaluate(key => localStorage.getItem(key), marker), null);
    assert.equal(await firstPage.evaluate(key => localStorage.getItem(key), legacyKey), raw);
  }
  // A historical completion marker cannot prove every local row was imported.
  const historical = '2026-12-01T00:00:00Z';
  await firstPage.evaluate(([key, value]) => localStorage.setItem(key, value), [marker, historical]);
  for (const [raw, message] of [
    [JSON.stringify([trade, { direction: 'unknown' }]), /row 2 needs.*Export backup/i],
    [JSON.stringify([trade]), /ICT journal 1.*Cloud records were not checked/i],
    ['{', /unreadable.*Keep this browser/i],
  ]) {
    await firstPage.evaluate(([key, value]) => localStorage.setItem(key, value), [legacyKey, raw]);
    await firstPage.locator('#importLocal').press('Enter');
    await firstPage.locator('#importStatus').filter({ hasText: message }).waitFor();
    assert.equal(await firstPage.evaluate(key => localStorage.getItem(key), marker), historical);
    assert.equal(await firstPage.evaluate(key => localStorage.getItem(key), legacyKey), raw);
  }
  await firstPage.evaluate(key => localStorage.removeItem(key), marker);
  assert.equal(first.calls.privateReads, reads);
  await firstPage.evaluate(key => localStorage.removeItem(key), legacyKey);

  await expireSession(firstPage);
  await checkOwnerNote(firstPage, owners[0], owners[1]);
  assert.equal(first.calls.refresh, 1);
  first.rejectRefresh();
  await expireSession(firstPage);
  await guestHeading(firstPage).waitFor();
  await firstPage.getByText(/Session could not be restored/).waitFor();
  assert.equal(first.calls.refresh, 2);
  assert.equal(await firstPage.evaluate(key => localStorage.getItem(key), sessionKey), null);

  await signIn(firstPage, owners[0]);
  await checkOwnerNote(firstPage, owners[0], owners[1]);
  const peerTab = await first.context.newPage();
  await peerTab.goto(accountUrl);
  await checkOwnerNote(peerTab, owners[0], owners[1]);
  await checkSharedCache(firstPage);
  firstPage.once('dialog', dialog => dialog.accept());
  await firstPage.getByRole('button', { name: 'Sign out', exact: true }).click();
  await guestHeading(firstPage).waitFor();
  await guestHeading(peerTab).waitFor();
  assert.equal(first.calls.logout, 1);
  assert.equal(await firstPage.locator('.account-workspace').count(), 0);
  assert.equal(await peerTab.locator('.account-workspace').count(), 0);
  await checkSharedCache(firstPage);
  assert.equal(await secondPage.locator('#tab-research').getByText(owners[1].note, { exact: true }).first().isVisible(), true);
  await signIn(firstPage, owners[1]);
  await checkOwnerNote(firstPage, owners[1], owners[0]);
  console.log('Account authentication fixtures passed: guest, sign-up, reset request, invalid credentials, sign-in, session refresh, logout, shared cache privacy, account switch, and two profiles.');
} finally {
  await browser.close();
}
