import { providerRegistry } from "../cloudflare/src/provider-registry.mjs";
import worker from '../cloudflare/src/index.js';
import { refreshSecFilings } from '../cloudflare/src/sec-edgar.mjs';
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { browserEvidence } from './qa_browser_evidence.mjs';

const [dependencies, output] = process.argv.slice(2);
const evidence = browserEvidence(process.env.QA_BROWSER_EVIDENCE);
const { chromium } = createRequire(join(dependencies, 'package.json'))('playwright');
const site = 'http://127.0.0.1:8798';
const cases = [
  ['home', '/'], ['learn', '/ict-lab/learn/'],
  ['c34', '/ict-lab/learn/c34/'], ['charts', '/charts/'], ['reports', '/research/reports/'],
];

async function checkManifestRoutes() {
  const manifest = await fetch(site + '/route-manifest.json', {
    redirect: 'error', signal: AbortSignal.timeout(10000),
  });
  assert.equal(manifest.status, 200, 'Generated route manifest');
  const { routes } = await manifest.json();
  const paths = Object.keys(routes);
  assert.ok(paths.length > 0, 'Generated route manifest is empty');

  const failures = [];
  const batchSize = 8;
  for (let offset = 0; offset < paths.length; offset += batchSize) {
    const results = await Promise.allSettled(paths.slice(offset, offset + batchSize).map(async path => {
      const response = await fetch(site + path, {
        redirect: 'manual', signal: AbortSignal.timeout(10000),
      });
      const html = await response.text();
      assert.equal(response.status, 200, path);
      assert.match(response.headers.get('content-type') ?? '', /^text\/html\b/i, path);
      if (html.includes('data-os-shell') || html.includes('class="academy-page')) {
        assert.equal(html.split('class="os-nav-link os-automation-link" href="/data-health/#researchAutomation"').length, 2, path);
        assert.match(html, /(?:id|data-os-control)="sidebarToggle"/, path);
      }
      assert.match(html, /<title>\s*[^<]+<\/title>/i, path);
    }));
    results.forEach((result, index) => {
      if (result.status === 'rejected') {
        evidence.failure(result.reason, paths[offset + index]);
        failures.push(`${paths[offset + index]}: ${result.reason.message}`);
      }
    });
  }
  assert.equal(failures.length, 0, failures.join('\n'));
  console.log(`Verified HTTP delivery of ${paths.length} generated HTML routes.`);
}

await checkManifestRoutes();

await mkdir(output, { recursive: true });
const browser = await chromium.launch();
const blockExternal = route => route.request().url().startsWith(site + '/')
  ? route.continue() : route.abort();
async function fixturePage(options = {}) {
  const page = await browser.newPage({ ...options, serviceWorkers: 'block' });
  evidence.track(page);
  await page.route('**/*', blockExternal);
  return page;
}
async function checkAcademyContrast() {
  const { routes } = await (await fetch(site + '/route-manifest.json')).json();
  const candidates = Object.keys(routes).filter(path =>
    /^\/ict-futures\/academy\/(?:tutorials\/(?:[^/]+\.html)?|[^/]+\.html)$/.test(path));
  const pathIndex = '/ict-futures/academy/tutorials/';
  const observed = { lessons: 0, workbooks: 0, index: 0 };
  const selectors = [
    '.lesson-section a', '.lesson-section .eyebrow', '.lesson-section .section-head > span',
    '.reference-item p', '.reference-item small', 'figcaption', '.chart-meta-grid span',
    '.lesson-section .small-note', '.progress-foot span', '.progress-status',
    '.tutorial-grid .module-card :is(h3, p, span)',
  ].join(',');

  async function measure(page, label) {
    const results = await page.locator(selectors).evaluateAll(elements => {
      function luminance(rgb) {
        return rgb.slice(0, 3).reduce((sum, channel, index) => {
          const value = channel / 255;
          return sum + [0.2126, 0.7152, 0.0722][index] *
            (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
        }, 0);
      }
      const channels = color => color.match(/[\d.]+/g).map(Number);
      return elements.filter(element => element.getClientRects().length && element.textContent.trim())
        .map(element => {
          const ink = luminance(channels(getComputedStyle(element).color));
          for (let surface = element; surface; surface = surface.parentElement) {
            const style = getComputedStyle(surface);
            const stops = style.backgroundImage.match(/rgb\([^)]+\)/g);
            const solid = channels(style.backgroundColor);
            const backgrounds = stops ? stops.map(channels) : solid.length === 3 ? [solid] : [];
            if (!backgrounds.length) continue;
            const ratio = Math.min(...backgrounds.map(color => {
              const base = luminance(color);
              return (Math.max(ink, base) + 0.05) / (Math.min(ink, base) + 0.05);
            }));
            return { text: element.textContent.trim().slice(0, 80), ratio };
          }
          return { text: element.textContent.trim().slice(0, 80), ratio: 0 };
        });
    });
    assert.ok(results.length, label + ' has no contrast samples');
    assert.deepEqual(results.filter(sample => sample.ratio < 4.5), [], label);
    return Math.min(...results.map(sample => sample.ratio));
  }

  async function setTheme(page, light) {
    const theme = light ? 'light' : 'dark';
    await page.evaluate(value => localStorage.setItem('fios.theme.preference.v1', value), theme);
    await page.reload({ waitUntil: 'domcontentloaded' });
    // Wait for paint of the themed surface as well as the class set by the script.
    await page.waitForFunction(({ theme, light }) => {
      const card = document.querySelector('.lesson-section, .tutorial-grid .module-card');
      const heading = card?.querySelector('h2, h3');
      const surface = light ? 'rgb(255, 255, 255)' : 'rgb(25, 49, 41)';
      const ink = light ? 'rgb(23, 41, 35)' : 'rgb(229, 240, 230)';
      return document.body.classList.contains('os-' + theme) && heading &&
        getComputedStyle(card).backgroundColor === surface && getComputedStyle(heading).color === ink;
    }, { theme, light });
  }

  const page = await fixturePage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  let minimum = Infinity;
  for (const path of candidates) {
    await page.goto(site + path, { waitUntil: 'domcontentloaded' });
    if (path === pathIndex) observed.index += 1;
    else if (!await page.locator('main[data-academy-lesson]').count()) continue;
    else if (path.includes('/tutorials/')) observed.workbooks += 1;
    else observed.lessons += 1;
    for (const light of [false, true]) {
      await setTheme(page, light);
      minimum = Math.min(minimum, await measure(page, path + (light ? ' light' : ' dark')));
    }
  }
  assert.deepEqual(observed, { lessons: 82, workbooks: 9, index: 1 });
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/ict-futures/academy/amd-po3.html', '/ict-futures/academy/tutorials/time-and-session.html', pathIndex]) {
      await page.goto(site + path, { waitUntil: 'domcontentloaded' });
      const links = page.locator(path === pathIndex ? '.tutorial-grid .module-card' : '.lesson-section a');
      const link = links.first();
      for (const light of [false, true]) {
        await setTheme(page, light);
        const label = path + ' at ' + width + (light ? ' light' : ' dark');
        await link.hover();
        minimum = Math.min(minimum, await measure(page, label + ' hover'));
        await page.mouse.move(0, 0);
        await page.keyboard.press('Tab');
        await link.focus();
        assert.equal(await link.evaluate(node => node.matches(':focus-visible')), true, label);
        minimum = Math.min(minimum, await measure(page, label + ' focus'));
      }
    }
  }
  console.log('Academy contrast: 92 routes, measured minimum ' + minimum.toFixed(2) + ':1');
  await page.close();
}

async function checkPrimaryNavigation() {
  const page = await fixturePage({ reducedMotion: 'reduce' });
  const cryptoRequests = [];
  const collectCryptoRequest = request => cryptoRequests.push(new URL(request.url()));
  page.on('request', collectCryptoRequest);
  await page.goto(site + '/markets/');
  await page.getByRole('link', { name: /Crypto perpetual data status/ }).click();
  assert.equal(new URL(page.url()).pathname, '/markets/crypto/');
  await page.getByRole('heading', { name: 'Market data unavailable' }).waitFor();
  assert.equal(await page.getByRole('link', { name: 'Use an authorized CSV in Strategy Lab' }).getAttribute('href'), '/strategy-lab/');
  assert.ok(!cryptoRequests.some(url => /\/api\/v1\/crypto\//.test(url.pathname) || /binance|bybit|okx/i.test(url.hostname)));
  page.off('request', collectCryptoRequest);
  const navigation = page.locator('#appSidebar .os-sidebar-nav');
  const failures = [];
  try {
    await page.goto(site + '/');
    const paths = await navigation.getByRole('link').evaluateAll(links => links.map(link => link.pathname));
    assert.ok(paths.length > 0, 'Primary navigation has no destinations');
    assert.equal(new Set(paths).size, paths.length, 'Duplicate primary navigation destinations');

    await page.setViewportSize({ width: 320, height: 900 });
    await page.addScriptTag({ url: site + '/assets/site-shell.js' });
    const menu = page.getByRole('button', { name: 'Open navigation' });
    await menu.waitFor();
    const updates = await menu.evaluate(button => {
      const observer = new MutationObserver(() => {});
      observer.observe(button, { attributeFilter: ['aria-expanded'] });
      button.click();
      const changes = observer.takeRecords().length;
      observer.disconnect();
      return changes;
    });
    assert.equal(updates, 1, 'One menu click should update the expanded state once');
    assert.equal(await page.locator('#sidebarToggle').getAttribute('aria-expanded'), 'true');

    for (const width of [320, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of paths) {
        try {
          await page.goto(site + '/');
          if (width === 320) {
            await page.getByRole('button', { name: 'Open navigation' }).press('Enter');
          }
          const link = navigation.locator(`a[href="${path}"]`);
          if (path === '/') {
            await link.press('Enter', { timeout: 5000 });
          } else {
            const navigationDone = page.waitForURL(site + path, { timeout: 10000 });
            await Promise.all([navigationDone, link.press('Enter', { timeout: 5000 })]);
          }
          const heading = page.locator('main h1').first();
          await heading.waitFor({ state: 'visible', timeout: 5000 });
          assert.ok((await heading.innerText()).trim(), 'Empty page heading');
          assert.equal(await navigation.locator('[aria-current="page"]').getAttribute('href', { timeout: 5000 }), path);
          const layout = await page.evaluate(() => {
            const root = document.documentElement;
            const overflow = root.scrollWidth - root.clientWidth;
            if (overflow <= 1) return { overflow };
            const elements = Array.from(document.querySelectorAll('main *, header *'))
              .filter(node => {
                const bounds = node.getBoundingClientRect();
                return bounds.width > 0 && bounds.right > root.clientWidth + 1
                  && !node.closest('.fi-table-wrap');
              })
              .slice(0, 12)
              .map(node => node.tagName + ':' + (node.id || node.getAttribute('class') || node.getAttribute('name') || ''));
            return { overflow, elements };
          });
          assert.ok(layout.overflow <= 1, `Document overflows horizontally by ${layout.overflow}px (${layout.elements?.join(', ')})`);
          // A field can spill into the next card without widening the document.
          const clipped = await page.locator(
            'main .os-spec-field, main .calc-grid, main .os-overview-grid .os-widget, main .os-home-shortcuts'
          ).evaluateAll(nodes => nodes
            .filter(node => node.clientWidth && node.scrollWidth > node.clientWidth + 1)
            .map(node => [node.className, node.scrollWidth - node.clientWidth]));
          assert.deepEqual(clipped, [], 'Content exceeds its card or calculator grid');
        } catch (error) {
          failures.push(`${width}px ${path}: ${error.message.split('\n')[0]}`);
        }
      }
    }
    assert.equal(failures.length, 0, failures.join('\n'));
    console.log(`Verified keyboard navigation, page headings, active state and layout for ${paths.length} primary destinations at 320px and 1440px.`);
  } finally {
    await page.close();
  }
}

async function captureDesignFamilies() {
  const routes = [
    ['dashboard', '/'], ['desk', '/futures-intelligence/'], ['markets', '/markets/'],
    ['charts', '/charts/'], ['macro', '/macro/'], ['sessions', '/sessions/'],
    ['positioning', '/research/positioning/'], ['news', '/news/'], ['reports', '/research/reports/'],
    ['academy', '/academy/'], ['ict', '/ict-lab/practice/16/'], ['risk', '/risk/'],
    ['strategy', '/strategy-lab/'], ['account', '/account/'], ['data-health', '/data-health/'],
  ];
  const base = process.env.FINANCE_OS_VISUAL_BASE;
  const baseline = base ? execFileSync('git', ['show', base + ':assets/site-shell.css']) : null;
  for (const [variant, stylesheet] of [['after', null], ...(baseline ? [['before', baseline]] : [])]) {
    const page = await fixturePage({ reducedMotion: 'reduce' });
    if (stylesheet) {
      await page.route(site + '/assets/site-shell.css', route => route.fulfill({
        contentType: 'text/css', body: stylesheet,
      }));
    }
    try {
      for (const width of variant === 'after' ? [360, 768, 1440] : [360, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        for (const [name, path] of routes) {
          const response = await page.goto(site + path);
          assert.equal(response.status(), 200, path);
          await page.locator('main h1').first().waitFor({ state: 'visible' });
          if (variant === 'after') {
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <=
              document.documentElement.clientWidth + 1), `${name} overflows at ${width}px`);
          }
          if (width !== 768) {
            await page.screenshot({ path: join(output, `${variant}-${name}-${width}.png`) });
          }
        }
      }
    } finally {
      await page.close();
    }
  }
  console.log(`Captured visual evidence for ${routes.length} template routes; ${baseline ? 'before and after' : 'after only'}.`);
}

function sampleTextContrast(elements) {

  const channels = value => value.match(/[\d.]+/g).map(Number);
  const luminance = rgb => rgb.slice(0, 3).reduce((sum, value, index) => {
    const srgb = value / 255;
    const linear = srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
    return sum + linear * [0.2126, 0.7152, 0.0722][index];
  }, 0);
  return elements.filter(element => element.textContent.trim() && element.getClientRects().length).map(element => {
    const layers = [];
    for (let node = element; node; node = node.parentElement) {
      const color = channels(getComputedStyle(node).backgroundColor);
      layers.push(color);
      if ((color[3] ?? 1) === 1) break;
    }
    const background = layers.reverse().reduce((base, color) => {
      const alpha = color[3] ?? 1;
      return base.map((value, index) => color[index] * alpha + value * (1 - alpha));
    }, [255, 255, 255]);
    const style = getComputedStyle(element);
    const foreground = luminance(channels(style.color));
    const surface = luminance(background);
    const size = parseFloat(style.fontSize);
    const large = size >= 24 || (size >= 18.6667 && Number(style.fontWeight) >= 700);
    return {
      tag: element.tagName, label: element.textContent.trim().slice(0, 100), large,
      ratio: (Math.max(foreground, surface) + 0.05) / (Math.min(foreground, surface) + 0.05),
    };
  });
}
async function checkProfessionalDesign() {
  const page = await fixturePage({ reducedMotion: 'reduce' });
  await page.route('**/assets/runtime-config.js', route => route.fulfill({
    contentType: 'application/javascript', body: 'window.FINANCE_OS_CONFIG={apiBase:location.origin};',
  }));
  let cot;
  let held;
  const report = { status: 'fresh', normalizedRows: [{ marketName: 'S&P 500', positionDate: '2026-11-27' }] };
  await page.route('**/api/v1/cot?**', async route => {
    if (cot === 'hold') await held;
    if (cot === 'error') return route.fulfill({ status: 503, json: {} });
    return route.fulfill({ json: cot === 'empty' ? { ...report, normalizedRows: [] } : report });
  });
  await page.route('**/api/v1/news', route => route.fulfill({ status: 503, json: {} }));

  async function measure(selector) {
    const samples = await page.locator(selector).evaluateAll(sampleTextContrast);
    assert.ok(samples.length > 0, selector);
    for (const sample of samples) {
      const minimum = sample.large ? 3 : 4.5;
      assert.ok(sample.ratio >= minimum, `${selector} ${sample.label}: ${sample.ratio.toFixed(2)} < ${minimum}`);
    }
  }

  const lesson = '/ict-futures/academy/market-structure.html';
  for (const theme of ['dark', 'light']) {
    for (const width of [320, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(site + '/academy/');
      await page.evaluate(value => localStorage.setItem('fios.theme.preference.v1', value), theme);
      await page.reload();
      await page.waitForFunction(value => document.body.classList.contains('os-' + value), theme);
      if (width !== 768) {
        await measure('main h1, main .ict-tabs a, main form button');
        await page.goto(site + lesson);
        await page.waitForFunction(value => document.body.classList.contains('os-' + value), theme);
        await measure('.lesson-hero h1, .lesson-hero .lead, .lesson-body-copy, .section-head h2, .progress-status, .progress-foot span, .quiz-option span');
        const firstQuiz = page.locator('.academy-quiz').first();
        await firstQuiz.locator('[data-check-answer]').press('Enter');
        await firstQuiz.locator('[data-quiz-feedback]').filter({ hasText: 'Select one answer first' }).waitFor();
        await measure('.quiz-feedback.bad');
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        const backToAcademy = page.getByRole('link', { name: /Open Academy curriculum/ });
        await page.keyboard.press('Tab');
        await backToAcademy.focus();
        assert.ok(await backToAcademy.evaluate(element => element.matches(':focus-visible')));
        await page.keyboard.press('Enter');
        await page.waitForURL(site + '/academy/');
        await page.goBack();
        await page.waitForURL(site + lesson);
        await page.reload();
        await page.waitForFunction(value => document.body.classList.contains('os-' + value), theme);
      }

      let release;
      cot = 'hold';
      held = new Promise(resolve => { release = resolve; });
      await page.goto(site + '/futures-intelligence/');
      try {
        await page.getByRole('status').filter({ hasText: /^LOADING$/ }).waitFor();
        await measure('#fiCotStatus, #fiCotRows td');
      } finally {
        cot = 'populated';
        release();
      }
      await page.locator('#fiCotRows').getByText('S&P 500', { exact: true }).waitFor();
      await measure('.fi-title-row h1, .fi-subtitle, .fi-btn.primary, .fi-tier.t3, .fi-table th, #fiCotRows td');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      cot = 'empty';
      const reports = page.locator('[data-cot]');
      await reports.nth(1).press('Enter');
      await page.locator('#fiCotRows').getByText(/No normalized/).waitFor();
      await measure('#fiCotRows td');
      cot = 'error';
      await page.locator('[data-cot]').first().press('Enter');
      await page.locator('#fiCotStatus').filter({ hasText: /^UNAVAILABLE$/ }).waitFor();
      await page.locator('#fiNewsList').getByText(/News snapshot unavailable/).waitFor();
      await measure('#fiCotStatus, #fiCotRows td, #fiNewsList .fi-error, #fiNewsList .fi-error a');
    }
  }
  console.log('Professional design: Desk and Academy contrast, theme persistence, labeled states and navigation passed.');
  await page.close();
}

async function assertNamedIcons(page, scope) {
  const controls = page.locator(scope).locator('a:has(svg.os-icon):visible, button:has(svg.os-icon):visible');
  assert.ok(await controls.count() > 0, scope);
  for (const control of await controls.all()) {
    const details = await control.evaluate(node => ({
      role: node.tagName === 'A' ? 'link' : 'button',
      name: node.getAttribute('aria-label') || node.innerText.trim().replace(/\s+/g, ' ') || node.title,
      decorative: [...node.querySelectorAll('svg.os-icon')].every(svg =>
        svg.getAttribute('aria-hidden') === 'true' && svg.getAttribute('focusable') === 'false'),
    }));
    assert.ok(details.name && details.decorative, scope);
    const snapshot = await control.ariaSnapshot();
    const name = `- ${details.role} ${JSON.stringify(details.name)}`;
    assert.ok(snapshot === name || snapshot.startsWith(name + ' ') || snapshot.startsWith(name + ':'), snapshot);
    assert.equal(await control.getByRole('img').count(), 0, snapshot);
  }
}

async function checkIconography() {
  const page = await fixturePage({ viewport: { width: 320, height: 900 } });
  await page.route('**/*', route => route.request().resourceType() === 'font' ? route.abort() : route.fallback());
  await page.goto(site + '/');
  const menu = page.locator('#sidebarToggle');
  await menu.press('Enter');
  const overview = page.locator('#appSidebar').getByRole('link', { name: 'Overview', exact: true });
  await overview.waitFor();
  await page.waitForFunction(() => document.querySelector('.os-nav-link svg use')?.getBBox().width > 0);
  assert.equal(await overview.locator('svg').getAttribute('width'), '20');
  const type = await overview.evaluate(node => ({ size: getComputedStyle(node).fontSize, family: getComputedStyle(node).fontFamily }));
  assert.equal(type.size, '13px');
  assert.match(type.family, /system-ui/);
  await assertNamedIcons(page, '#appSidebar');
  const account = page.locator('#appSidebar').getByRole('link', { name: 'Account', exact: true });
  await account.press('Enter');
  await page.waitForURL(site + '/account/');
  await page.getByRole('heading', { name: 'Your private cloud workspace' }).waitFor();
  await page.goBack();
  await page.waitForURL(site + '/');
  await page.setViewportSize({ width: 1440, height: 900 });
  await assertNamedIcons(page, '.os-topbar');
  await assertNamedIcons(page, '.os-home-search');
  const theme = page.locator('#osThemeToggle');
  const before = await theme.locator('use').getAttribute('href');
  await theme.press('Enter');
  assert.notEqual(await theme.locator('use').getAttribute('href'), before);
  const after = await theme.locator('use').getAttribute('href');
  await page.reload();
  assert.equal(await theme.locator('use').getAttribute('href'), after);
  await menu.press('Enter');
  assert.equal(await overview.locator('.os-nav-label').isVisible(), false);
  await assertNamedIcons(page, '#appSidebar');
  await page.goto(site + '/research/reports/');
  for (const width of [480, 481, 482, 599, 600, 601, 602, 850, 851]) {
    await page.setViewportSize({ width, height: 900 });
    const layout = await page.locator('.os-topbar').evaluate(header => {
      const title = header.querySelector('.os-topbar-start').getBoundingClientRect();
      const actions = header.querySelector('.os-topbar-actions').getBoundingClientRect();
      const controls = [...header.querySelectorAll('.os-topbar-actions :is(a,button)')]
        .filter(control => control.getClientRects().length);
      return {
        separate: title.right <= actions.left,
        controlsFit: controls.every(control => control.getBoundingClientRect().right <= innerWidth),
        pageFits: document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
      };
    });
    assert.deepEqual(layout, { separate: true, controlsFit: true, pageFits: true },
      'Shared header overlaps or overflows at ' + width + 'px');
  }
  await page.close();
}

try {
  await checkPrimaryNavigation();
  await checkAcademyContrast();
  await checkProfessionalDesign();
  await checkIconography();
  const learning = await fixturePage({ viewport: { width: 320, height: 900 } });
  await learning.goto(site + '/academy/');
  const start = learning.getByRole('link', { name: 'Start learning', exact: true });
  await start.waitFor();
  assert.ok(await learning.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const first = await start.getAttribute('href');
  await start.press('Enter');
  await learning.waitForURL(site + first);
  await learning.waitForFunction(async () => {
    const {openLearningRecords}=await import('/assets/learning-records.mjs');
    const db=await openLearningRecords('guest');
    try { return (await db.list('resume')).length > 0; } finally { db.close(); }
  });
  await learning.goBack();
  const resume = learning.getByRole('link', { name: 'Resume lesson', exact: true });
  await resume.waitFor();
  assert.equal(await resume.getAttribute('href'), first);
  await learning.setViewportSize({width:1440,height:900});
  await learning.reload();
  await resume.waitFor();
  assert.equal(await resume.getAttribute('href'), first);
  await learning.close();

  const completion = await fixturePage({ viewport: { width: 320, height: 900 } });
  try {
    const id = 'listed-futures-market-basics';
    const filePath = site + '/ict-futures/academy/' + id + '.html';
    const cleanUrl = filePath.slice(0, -'.html'.length) + '/';
    await completion.route(cleanUrl, async route => {
      await route.fulfill({ response: await route.fetch({ url: filePath }) });
    });
    await completion.goto(cleanUrl);
    const lesson = completion.locator('main[data-academy-lesson]');
    assert.equal(await lesson.getAttribute('data-academy-lesson'), id);
    const mark = lesson.locator('[data-mark-complete]');
    assert.ok(await mark.isDisabled());

    for (const check of await lesson.locator('[data-exercise-check]').all()) await check.check();
    const questions = await lesson.locator('[data-academy-quiz-question]').all();
    const answers = JSON.parse(await completion.locator('#academyQuizData').textContent());
    assert.ok(questions.length > 0);
    assert.equal(questions.length, answers.length);
    for (const [index, question] of questions.entries()) {
      await question.locator('input[type="radio"][value="' + answers[index].correctIndex + '"]').check();
      await question.locator('[data-check-answer]').click();
      await question.locator('[data-quiz-feedback]').filter({ hasText: /^Correct\./ }).waitFor();
    }

    const firstQuestion = questions[0];
    const correctRadio = 'input[type="radio"][value="' + answers[0].correctIndex + '"]';
    await firstQuestion.locator('input[type="radio"]:not([value="' + answers[0].correctIndex + '"])').first().check();
    await firstQuestion.locator('[data-check-answer]').click();
    await firstQuestion.locator('[data-quiz-feedback]').filter({ hasText: /^Not quite\./ }).waitFor();
    assert.ok(await mark.isDisabled());
    await firstQuestion.locator(correctRadio).check();
    await firstQuestion.locator('[data-check-answer]').click();

    const waitForSavedStatus = status => completion.waitForFunction(async ({ id, status }) => {
      const { openLearningRecords } = await import('/assets/learning-records.mjs');
      const db = await openLearningRecords('guest');
      try {
        const records = await db.list('progress');
        return records.length === 1 && records[0].value.id === id && records[0].value.status === status;
      } finally { db.close(); }
    }, { id, status });

    const message = lesson.locator('[data-progress-message]');
    const savedMessage = 'Lesson completed. Your progress is saved.';
    await mark.click();
    assert.equal(await message.textContent(), savedMessage);
    await waitForSavedStatus('completed');
    await mark.click();
    assert.equal(await message.textContent(), 'Lesson reopened for review.');
    await waitForSavedStatus('in-progress');
    await mark.click();
    await waitForSavedStatus('completed');
    await completion.reload();
    await lesson.locator('[data-progress-status]').filter({ hasText: /^Completed$/ }).waitFor();
    assert.equal(await message.textContent(), savedMessage);
    await waitForSavedStatus('completed');

    await completion.goto(site + '/academy/progress/');
    await completion.waitForFunction(() => {
      const metric = [...document.querySelectorAll('[data-analytics-metrics] dt')]
        .find(label => label.textContent === 'Concepts completed');
      return /^1 \/ \d+$/.test(metric?.nextElementSibling?.firstChild?.textContent ?? '');
    });
    await completion.screenshot({ path: join(output, 'academy-clean-url-progress-320.png') });
    console.log('Academy clean-URL lesson completion persists once after replay and reload.');
  } finally {
    await completion.close();
  }

  const roadmap = await fixturePage({ viewport: { width: 320, height: 900 } });
  await roadmap.goto(site + '/academy/');
  await roadmap.getByRole('link', { name: 'Learning roadmap', exact: true }).press('Enter');
  await roadmap.waitForURL(site + '/academy/roadmap/');
  const paths = roadmap.getByRole('navigation', { name: 'Roadmap paths' });
  assert.equal(await paths.locator('ol > li').count(), 8);
  await paths.getByRole('link', { name: 'Chart Practice and Replay', exact: true }).press('Enter');
  await roadmap.waitForURL(site + '/academy/roadmap/#chart-practice');
  const sequence = roadmap.locator('#chart-practice');
  assert.ok(await sequence.locator('ol > li').count() >= 4);
  const currentLesson = sequence.getByRole('link', { name: 'Open current lesson', exact: true });
  await currentLesson.waitFor();
  assert.equal(await currentLesson.getAttribute('href'),
    '/ict-futures/academy/tutorials/entry-model-replay.html');
  assert.ok(await roadmap.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const goals = roadmap.locator('[data-roadmap-goals]');
  await goals.getByLabel('Activities per study day').fill('2');
  await goals.getByLabel('Activities per week').fill('5');
  await goals.getByRole('button', {name:'Save study goals'}).press('Enter');
  await goals.getByText('Saved on this device.').waitFor();
  await roadmap.setViewportSize({ width: 1440, height: 900 });
  await roadmap.reload();
  await goals.waitFor();
  assert.equal(await goals.getByLabel('Activities per week').inputValue(), '5');
  assert.equal(new URL(roadmap.url()).hash, '#chart-practice');
  await roadmap.goBack();
  assert.equal(new URL(roadmap.url()).pathname, '/academy/roadmap/');
  await roadmap.close();
  const lessonUrl = site + '/ict-futures/academy/listed-futures-market-basics.html';
  const lessonWorkspace = await fixturePage({ viewport: { width: 320, height: 900 } });
  await lessonWorkspace.goto(lessonUrl + '#study-section-16');
  const outline = lessonWorkspace.getByRole('navigation', { name: 'Lesson contents' });
  const references = outline.getByRole('link', { name: 'Video and references' });
  const draftsLink = outline.getByRole('link', { name: 'Notes and drafts' });
  await references.waitFor();
  await lessonWorkspace.waitForFunction(() =>
    document.querySelector('[data-lesson-outline] [aria-current="location"]')?.hash === '#study-section-16');
  await draftsLink.press('Enter');
  await lessonWorkspace.waitForURL(lessonUrl + '#lesson-drafts');
  const notes = lessonWorkspace.getByLabel('Personal notes', { exact: true });
  await notes.fill('Disposable chart study notes <example>');
  await lessonWorkspace.getByLabel('Assignment draft', { exact: true }).fill('Identify a contract specification.');
  await references.press('Enter');
  await lessonWorkspace.waitForFunction(() =>
    document.querySelector('[data-draft-status]').textContent === 'Saved on this device.');
  await lessonWorkspace.setViewportSize({ width: 1440, height: 900 });
  await lessonWorkspace.reload();
  assert.equal(new URL(lessonWorkspace.url()).hash, '#study-section-16');
  await lessonWorkspace.waitForFunction(() =>
    document.querySelector('[data-lesson-outline] [aria-current="location"]')?.hash === '#study-section-16');
  await lessonWorkspace.goBack();
  await lessonWorkspace.waitForURL(lessonUrl + '#lesson-drafts');
  await notes.waitFor();
  assert.equal(await notes.inputValue(), 'Disposable chart study notes <example>');
  assert.equal(await lessonWorkspace.getByLabel('Assignment draft', { exact: true }).inputValue(), 'Identify a contract specification.');
  await lessonWorkspace.setViewportSize({ width: 320, height: 900 });
  assert.ok(await lessonWorkspace.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await lessonWorkspace.close();
  const staticLesson = await fixturePage({ javaScriptEnabled: false });
  await staticLesson.goto(lessonUrl + '#study-section-16');
  await staticLesson.getByRole('heading', { name: 'Learning objectives', exact: true }).waitFor();
  assert.ok(await staticLesson.locator('#lesson-objectives li').count());
  assert.ok(await staticLesson.locator('#study-section-16 a[href^="https://"]').count());
  await staticLesson.close();
  const guestRecords = (page, kind) => page.evaluate(async kind => {
    const { openLearningRecords } = await import('/assets/learning-records.mjs');
    const db = await openLearningRecords('guest');
    try { return await db.list(kind); }
    finally { db.close(); }
  }, kind);
  const checkpoint = await fixturePage({ viewport: { width: 320, height: 900 } });
  await checkpoint.goto(site + '/academy/videos/');
  const detailPath = '/academy/videos/C_0Jh7HwCUI/';
  await checkpoint.locator('main a[href="' + detailPath + '"]').first().press('Enter');
  await checkpoint.waitForURL(site + detailPath);
  const study = checkpoint.locator('[data-video-study][data-video-lesson="liquidity"]');
  const openStudy = async () => {
    if (!await study.evaluate(node => node.open)) await study.locator('summary').press('Enter');
  };
  await openStudy();
  assert.equal(await study.locator('[data-video-watch]').getAttribute('href'),
    'https://www.youtube.com/watch?v=C_0Jh7HwCUI');
  for (const [id, text] of [['concept-evidence', 'Evidence from example A'], ['practice-observation', 'Practice observation B']]) {
    const panel = study.locator('[data-video-record="' + id + '"]');
    await panel.getByLabel('Checkpoint response').fill(text);
    await panel.getByRole('button', { name: 'Save response' }).press('Enter');
    await panel.getByText('Saved on this device.', { exact: true }).waitFor();
  }
  const progress = study.locator('[data-video-record="watch-progress"]');
  await progress.getByRole('combobox', { name: 'Watch progress' }).selectOption('complete');
  await progress.getByLabel('Bookmark for this lesson').check();
  await progress.getByLabel('Resume position in seconds (optional)').fill('143');
  await progress.getByRole('button', { name: 'Save watch progress' }).press('Enter');
  await progress.getByText('Saved on this device.', { exact: true }).waitFor();
  const resumeHref = await progress.locator('[data-video-resume]').getAttribute('href');
  assert.equal(new URL(resumeHref).searchParams.get('t'), '143s');
  await checkpoint.context().route('https://www.youtube.com/**', route =>
    route.fulfill({ contentType: 'text/html', body: 'Disposable provider page' }));
  const providerOpened = checkpoint.waitForEvent('popup');
  await study.locator('[data-video-watch]').press('Enter');
  const provider = await providerOpened;
  await provider.waitForURL('https://www.youtube.com/watch?v=C_0Jh7HwCUI');
  await provider.close();
  assert.ok(await checkpoint.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await checkpoint.setViewportSize({ width: 1440, height: 900 });
  await checkpoint.reload();
  await openStudy();
  const responses = study.getByLabel('Checkpoint response');
  await responses.first().waitFor();
  assert.equal(await responses.nth(0).inputValue(), 'Evidence from example A');
  assert.equal(await responses.nth(1).inputValue(), 'Practice observation B');
  assert.equal(await progress.getByRole('combobox', { name: 'Watch progress' }).inputValue(), 'complete');
  assert.ok(await progress.getByLabel('Bookmark for this lesson').isChecked());
  const practiceUrl = site + '/ict-futures/academy/liquidity.html#study-section-17';
  const practiceLink = study.getByRole('link', { name: 'Continue to lesson practice' });
  const openPractice = () => Promise.all([
    checkpoint.waitForURL(practiceUrl, { waitUntil: 'load' }),
    practiceLink.press('Enter'),
  ]);
  await openPractice();
  assert.equal(await checkpoint.locator('[data-progress-status]').textContent(), 'Not started');
  const openLessonNotebook = () => checkpoint.getByRole('link', { name: 'Open notebook for this lesson', exact: true }).press('Enter');
  await openLessonNotebook();
  await checkpoint.waitForURL('**/academy/notes/?lesson=liquidity*');
  const checkpointNoteTitle = 'Liquidity checkpoint review';
  const checkpointNoteBody = 'Revisited the saved checkpoint after the practice lesson.';
  await checkpoint.getByRole('button', { name: 'New note', exact: true }).press('Enter');
  await checkpoint.getByLabel('Title', { exact: true }).fill(checkpointNoteTitle);
  const checkpointNote = checkpoint.getByLabel('Note body (Markdown)', { exact: true });
  await checkpointNote.fill(checkpointNoteBody);
  await checkpoint.getByRole('button', { name: 'Save note', exact: true }).press('Enter');
  await checkpoint.getByText('Saved on this device.', { exact: true }).waitFor();
  const checkpointNoteId = new URL(checkpoint.url()).searchParams.get('note');
  assert.ok(checkpointNoteId);
  await checkpoint.reload();
  await checkpoint.getByText('Saved on this device.', { exact: true }).waitFor();
  assert.equal(await checkpointNote.inputValue(), checkpointNoteBody);
  await checkpoint.goBack();
  await checkpoint.waitForURL(practiceUrl);
  await checkpoint.goBack();
  await checkpoint.waitForURL(site + detailPath);
  await openStudy();
  await responses.first().waitFor();
  assert.equal(await responses.nth(1).inputValue(), 'Practice observation B');
  const recordedCheckpoint = (await guestRecords(checkpoint, 'video-checkpoint')).filter(row =>
    row.value.lesson === 'liquidity' && row.value.video === 'C_0Jh7HwCUI' && row.value.prompt === 'practice-observation');
  assert.equal(recordedCheckpoint.length, 1);
  assert.equal(recordedCheckpoint[0].value.response, 'Practice observation B');
  await openPractice();
  await openLessonNotebook();
  await checkpoint.waitForURL('**/academy/notes/?lesson=liquidity*');
  const checkpointNoteButton = checkpoint.getByRole('button', { name: checkpointNoteTitle, exact: true });
  await checkpointNoteButton.waitFor();
  assert.equal(await checkpointNoteButton.count(), 1);
  await checkpointNoteButton.press('Enter');
  assert.equal(new URL(checkpoint.url()).searchParams.get('note'), checkpointNoteId);
  assert.equal(await checkpointNote.inputValue(), checkpointNoteBody);
  const relatedNotes = (await guestRecords(checkpoint, 'learning-note')).filter(row => row.value.lessonId === 'liquidity');
  assert.equal(relatedNotes.length, 1);
  assert.equal(relatedNotes[0].id, checkpointNoteId);
  await checkpoint.screenshot({ path: join(output, 'academy-checkpoint-note-reopened.png') });
  await checkpoint.goto(lessonUrl + '#study-section-16');
  assert.equal(await checkpoint.locator('[data-video-study]').count(), 0);
  assert.ok(await checkpoint.getByText('VIDEO NEEDED', { exact: true }).isVisible());
  await checkpoint.close();
  const notebookContext = await browser.newContext({
    viewport: { width: 320, height: 900 }, serviceWorkers: 'block',
  });
  await notebookContext.route('**/*', blockExternal);
  const notebook = await notebookContext.newPage();
  evidence.track(notebook);
  await notebook.goto(lessonUrl + '#lesson-drafts');
  await notebook.getByRole('link', { name: 'Open notebook for this lesson', exact: true }).press('Enter');
  await notebook.waitForURL(site + '/academy/notes/?lesson=listed-futures-market-basics*');
  const noteTitle = notebook.getByLabel('Title', { exact: true });
  const noteBody = notebook.getByLabel('Note body (Markdown)', { exact: true });
  const noteSave = notebook.getByRole('button', { name: 'Save note', exact: true });
  const savedNote = async () => notebook.waitForFunction(() =>
    document.querySelector('[data-note-save-status]').textContent === 'Saved on this device.');
  await noteTitle.fill('First lesson note');
  await noteBody.fill('# Review\n- Evidence A\n- [x] Check completed\n<script>Not markup</script>');
  await noteSave.press('Enter');
  await savedNote();
  assert.equal(await notebook.locator('[data-note-preview] h4').textContent(), 'Review');
  assert.ok(await notebook.locator('[data-note-preview] input[type="checkbox"]').isChecked());
  assert.equal(await notebook.locator('[data-note-preview] script').count(), 0);
  const firstNoteId = new URL(notebook.url()).searchParams.get('note');
  assert.ok(firstNoteId);
  const firstNoteBody = await noteBody.inputValue();
  await notebook.reload();
  await savedNote();
  assert.equal(new URL(notebook.url()).searchParams.get('note'), firstNoteId);
  assert.equal(await noteBody.inputValue(), firstNoteBody);
  await notebook.getByRole('button', { name: 'New note', exact: true }).press('Enter');
  await noteTitle.fill('Second lesson note');
  await noteBody.fill('Evidence B');
  await noteSave.press('Enter');
  await savedNote();
  await notebook.getByRole('button', { name: 'First lesson note', exact: true }).press('Enter');
  assert.match(await noteBody.inputValue(), /Evidence A/);
  await notebook.evaluate(() => {
    const transaction = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function (stores, mode, options) {
      if (mode === 'readwrite' && stores.includes('pending')) throw new DOMException('Disposable denied write', 'QuotaExceededError');
      return transaction.call(this, stores, mode, options);
    };
  });
  await noteBody.fill('Draft survived denied storage.');
  await noteSave.press('Enter');
  await notebook.getByText('Could not save. Your draft is still here. Retry Save note.', { exact: true }).waitFor();
  assert.equal(await noteBody.inputValue(), 'Draft survived denied storage.');
  assert.ok(await notebook.getByRole('button', { name: 'Copy draft', exact: true }).isVisible());
  await notebook.screenshot({ path: join(output, 'academy-notebook-draft-recovery.png') });
  assert.ok(await notebook.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await notebook.setViewportSize({ width: 1440, height: 900 });
  await notebook.reload();
  await noteBody.waitFor();
  assert.equal(await noteBody.inputValue(), 'Draft survived denied storage.');
  await noteSave.press('Enter');
  await savedNote();
  assert.equal(new URL(notebook.url()).searchParams.get('note'), firstNoteId);
  const staleNotebook = await notebookContext.newPage();
  try {
    evidence.track(staleNotebook);
    await staleNotebook.goto(notebook.url());
    const staleBody = staleNotebook.getByLabel('Note body (Markdown)', { exact: true });
    await staleNotebook.getByText('Saved on this device.', { exact: true }).waitFor();
    assert.equal(await staleBody.inputValue(), 'Draft survived denied storage.');

    const winningBody = 'Acknowledged revision from the first tab.';
    await noteBody.fill(winningBody);
    await noteSave.press('Enter');
    await savedNote();
    const readFirstNote = async () => (await guestRecords(notebook, 'learning-note')).find(row => row.id === firstNoteId);
    const winningNote = await readFirstNote();
    assert.equal(winningNote.value.body, winningBody);
    assert.equal(winningNote.value.lessonId, 'listed-futures-market-basics');

    await staleBody.fill('Competing draft from the stale tab.');
    await staleNotebook.getByRole('button', { name: 'Save note', exact: true }).press('Enter');
    const conflict = staleNotebook.locator('[data-note-conflict]');
    await conflict.waitFor();
    assert.match(await conflict.locator('[data-note-other]').textContent(), /Acknowledged revision from the first tab/);
    assert.equal(await staleBody.inputValue(), 'Competing draft from the stale tab.');
    const afterConflict = await readFirstNote();
    assert.equal(afterConflict.revision, winningNote.revision);
    assert.equal(afterConflict.value.body, winningBody);
    await staleNotebook.screenshot({ path: join(output, 'academy-notebook-conflict.png') });
    await conflict.getByRole('button', { name: 'Use saved version' }).press('Enter');
    await conflict.waitFor({ state: 'hidden' });
    assert.equal(await staleBody.inputValue(), winningBody);
  } finally {
    await staleNotebook.close();
  }
  await notebook.getByRole('button', { name: 'Second lesson note', exact: true }).press('Enter');
  assert.equal(await noteBody.inputValue(), 'Evidence B');
  await notebook.goBack();
  await notebook.waitForURL(lessonUrl + '#lesson-drafts');
  await notebookContext.close();
  const replayReset = await fixturePage({ viewport: { width: 1024, height: 900 } });
  try {
    await replayReset.goto(site + '/academy/practice/13/?chart=1&instrument=NQ');
    const practice = replayReset.locator('[data-ict-practice="13"]');
    const boundary = practice.locator('[data-visible-bars]');
    const reason = practice.getByLabel('Evidence at the current candle');
    const label = practice.getByLabel('Optional label');
    const type = practice.getByLabel('Drawing type');
    await reason.fill('Synthetic replay decision before resetting');
    await practice.getByRole('button', { name: 'Save decision and step forward' }).click();
    await practice.locator('[data-visible-bars="5"]').waitFor();
    await type.selectOption('Range rectangle');
    await label.fill('Unsaved rectangle');
    await practice.getByLabel('End price').fill('20008');
    await practice.getByRole('button', { name: 'Start another attempt' }).click();
    assert.equal(await boundary.getAttribute('data-visible-bars'), '4');
    assert.equal(await type.inputValue(), 'Horizontal level');
    assert.equal(await label.inputValue(), '');
    assert.equal(await practice.getByLabel('End price', { exact: true }).inputValue(), '');
    await practice.getByText('Other saved attempts', { exact: true }).click();
    await label.fill('Unsaved label on the new attempt');
    await practice.getByRole('button', { name: /5 closed candles/ }).click();
    assert.equal(await boundary.getAttribute('data-visible-bars'), '5');
    assert.equal(await label.inputValue(), '');
    assert.match(await practice.getByRole('listitem').filter({ hasText: 'Synthetic replay decision before resetting' }).textContent(), /Bar 4/);
  } finally {
    await replayReset.close();
  }
  const assessment = await fixturePage({ viewport: { width: 320, height: 900 } });
  await assessment.goto(lessonUrl + '#study-section-18');
  await assessment.getByRole('link', { name: 'Open graded assessment', exact: true }).press('Enter');
  await assessment.waitForURL('**/academy/assessments/?lesson=listed-futures-market-basics*');
  const submitAssessment = assessment.getByRole('button', { name: 'Submit assessment', exact: true });
  await submitAssessment.press('Enter');
  assert.equal(await assessment.evaluate(() => document.activeElement.closest('[data-question]')?.dataset.question),
    'listed-futures-market-basics-q1');
  assert.ok(!await assessment.getByRole('heading', { name: 'Attempt review' }).isVisible());
  const answerAssessment = async lower => assessment.evaluate(lower => {
    const root = document.querySelector('[data-assessment]');
    const data = JSON.parse(root.querySelector('[data-assessment-catalog]').textContent);
    for (const [index, item] of [...root.querySelectorAll('[data-question]')].entries()) {
      const question = data.questions[item.dataset.question];
      const ids = lower && index === 0 ? [question.options.find(option => !question.correct.includes(option.id)).id] : question.correct;
      for (const control of item.querySelectorAll('input[type=checkbox],input[type=radio]')) control.checked = ids.includes(control.value);
    }
  }, lower);
  await answerAssessment(false);
  await assessment.locator('[data-assessment-form]').evaluate(form => { form.requestSubmit(); form.requestSubmit(); });
  const storedResult = async () => assessment.waitForFunction(() =>
    document.querySelector('[data-assessment-status]').textContent === 'Saved on this device.');
  await storedResult();
  assert.equal(await assessment.locator('[data-assessment-history] li').count(), 1);
  const replayed = await assessment.evaluate(async () => {
    const { openLearningRecords } = await import('/assets/learning-records.mjs');
    const db = await openLearningRecords('guest');
    try {
      const [saved] = await db.list('assessment-attempt');
      await db.save({ kind: saved.kind, id: saved.id, opId: saved.opId, revision: 0, value: saved.value });
      return (await db.list('assessment-attempt')).length;
    } finally { db.close(); }
  });
  assert.equal(replayed, 1);
  await assessment.getByRole('button', { name: 'Start retake', exact: true }).press('Enter');
  await answerAssessment(true);
  await submitAssessment.press('Enter');
  await storedResult();
  assert.equal(await assessment.locator('[data-assessment-best]').textContent(), '100%');
  assert.equal(await assessment.locator('[data-assessment-latest]').textContent(), '80%');
  assert.equal(await assessment.locator('[data-assessment-average]').textContent(), '90%');
  assert.ok(await assessment.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await assessment.setViewportSize({ width: 1440, height: 900 });
  await assessment.reload();
  await assessment.waitForFunction(() => document.querySelectorAll('[data-assessment-history] li').length === 2);
  await assessment.goBack();
  await assessment.waitForURL(lessonUrl + '#study-section-18');
  await assessment.close();
  const assignment = await fixturePage({ viewport: { width: 320, height: 900 } });
  const assignmentLesson = site + '/ict-futures/academy/ifvg.html#study-section-17';
  await assignment.goto(assignmentLesson);
  await assignment.getByRole('link', { name: 'Open practical assignment', exact: true }).press('Enter');
  await assignment.waitForURL('**/academy/assignments/?lesson=ifvg*');
  const step = assignment.locator('[data-assignment-steps] > li').first();
  await step.waitFor();
  assert.ok(await step.evaluate(el => {
    const badge = getComputedStyle(el, '::before');
    const row = getComputedStyle(el);
    return row.borderTopStyle === 'solid' && el.scrollWidth <= el.clientWidth + 1 &&
      parseFloat(row.paddingInlineStart) > parseFloat(badge.insetInlineStart) + parseFloat(badge.width);
  }), 'Assignment text should clear the number badge and fit inside the card');
  const openExample = assignment.getByRole('button', { name: 'Open worked example', exact: true });
  const sendAssignment = assignment.getByRole('button', { name: 'Submit assignment', exact: true });
  const answer = assignment.getByLabel('Answer', { exact: true });
  await sendAssignment.press('Enter');
  assert.ok(!await openExample.isVisible());
  assert.ok(await assignment.getByText('Write an answer and complete at least one chart mark with a UTC timestamp, price, and label.', { exact: true }).isVisible());
  await answer.fill('First decision before the outcome.');
  await assignment.getByLabel('Evidence reference', { exact: true }).fill('Synthetic C17 fixture');
  await assignment.getByRole('button', { name: 'Add chart mark', exact: true }).press('Enter');
  await assignment.getByLabel('UTC timestamp 1', { exact: true }).fill('2026-11-27T14:30');
  await assignment.getByLabel('Price 1', { exact: true }).fill('20010.25');
  await assignment.getByLabel('Mark label 1', { exact: true }).fill('Original zone');
  const savedAssignment = async () => assignment.waitForFunction(() =>
    document.querySelector('[data-assignment-status]').textContent === 'Submission saved on this device.');
  await sendAssignment.press('Enter');
  await savedAssignment();
  await assignment.route('**/academy/assignments/worked-examples.json', route => route.fulfill({ status: 503, body: '' }));
  await openExample.press('Enter');
  await assignment.getByText('Worked example unavailable. Your decision is saved. Open the example again to retry.', { exact: true }).waitFor();
  assert.equal(await assignment.locator('[data-assignment-answer]').textContent(), 'First decision before the outcome.');
  await assignment.unroute('**/academy/assignments/worked-examples.json');
  await openExample.press('Enter');
  await assignment.waitForFunction(() => document.querySelector('[data-assignment-worked]').textContent.includes('20005 close'));
  await assignment.locator('[data-assignment-checks] input[type=checkbox]').first().check();
  await assignment.getByRole('button', { name: 'Save self-review', exact: true }).press('Enter');
  await assignment.getByText('Self-review saved on this device.', { exact: true }).waitFor();
  assert.match(await assignment.locator('[data-assignment-verification]').textContent(), /Self-reviewed.*Independent verification unavailable/);
  await assignment.getByText('Draft saved on this device.', { exact: true }).waitFor();
  await assignment.getByRole('button', { name: 'Draft a revision from this submission', exact: true }).press('Enter');
  await answer.fill('Revised decision with a separate record.');
  await sendAssignment.press('Enter');
  await savedAssignment();
  assert.equal(await assignment.locator('[data-submission]').count(), 2);
  assert.ok(await assignment.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await assignment.setViewportSize({ width: 1440, height: 900 });
  await assignment.reload();
  await assignment.locator('[data-submission]').last().press('Enter');
  assert.equal(await assignment.locator('[data-assignment-answer]').textContent(), 'First decision before the outcome.');
  assert.match(await assignment.locator('[data-assignment-verification]').textContent(), /Self-reviewed.*Objective grade unavailable/);
  await sendAssignment.press('Enter');
  await assignment.getByText('Edit the draft before submitting a revision.', { exact: true }).waitFor();
  assert.equal(await assignment.locator('[data-submission]').count(), 2);
  await answer.fill('New work after the last submission.');
  await assignment.getByText('Draft saved on this device.', { exact: true }).waitFor();
  let replacementPrompt;
  assignment.once('dialog', async dialog => {
    replacementPrompt = dialog.message();
    await dialog.dismiss();
  });
  await assignment.getByRole('button', { name: 'Draft a revision from this submission', exact: true }).press('Enter');
  assert.match(replacementPrompt, /overwrite your draft/);
  assert.equal(await answer.inputValue(), 'New work after the last submission.');
  await assignment.goBack();
  await assignment.waitForURL(assignmentLesson);
  await assignment.close();
  {
    const modelContext = await browser.newContext({ viewport: { width: 320, height: 900 }, serviceWorkers: 'block' });
    await modelContext.route('**/*', blockExternal);
    const models = await modelContext.newPage();
    await models.goto(site + '/academy/playbooks/');
    await models.getByRole('link', { name: /P01.*ICT 2022 Mentorship setup/ }).press('Enter');
    await models.waitForURL('**/academy/playbooks/p01/');
    const study = models.locator('[data-model="P01"]');
    assert.equal(await study.locator('[data-model-chart-unavailable]').count(), 0);
    assert.ok(await study.evaluate(el => {
      const practice = el.querySelector('[data-model-practice]');
      return ['preconditions', 'invalidation', 'example'].every(name =>
        el.querySelector('[data-model-' + name + ']').compareDocumentPosition(practice) & Node.DOCUMENT_POSITION_FOLLOWING);
    }));
    await study.getByRole('link', { name: 'Compare ICT 2022 Model in Entry Models', exact: true }).press('Enter');
    await models.waitForURL('**/entry-models/#model-ict-2022-model');
    const model = models.locator('#model-ict-2022-model');
    await model.locator('[data-model-record] > summary').press('Enter');
    const notes = model.getByRole('textbox', { name: 'Personal notes' });
    await notes.waitFor({ state: 'visible' });
    const status = model.locator('[data-model-status]');
    await model.getByRole('button', { name: 'Save study record' }).press('Enter');
    await status.filter({ hasText: 'before saving' }).waitFor();
    await model.getByRole('checkbox').first().press('Space');
    await model.getByRole('checkbox', { name: 'Bookmark this model' }).press('Space');
    await notes.fill('<b>Written before replay</b>');
    const saveModel = model.getByRole('button', { name: 'Save study record' });
    await saveModel.press('Enter');
    await status.filter({ hasText: 'Saved on this device.' }).waitFor();
    await notes.fill('Second version');
    await saveModel.press('Enter');
    await status.filter({ hasText: 'Saved on this device.' }).waitFor();
    assert.equal(await model.locator('[data-model-revisions] ol > li').count(), 2);
    assert.ok(await model.getByText('<b>Written before replay</b>', { exact: false }).isVisible());
    assert.ok(await models.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await models.setViewportSize({ width: 1440, height: 900 });
    await models.reload();
    await model.locator('[data-model-record] > summary').press('Enter');
    await notes.waitFor({ state: 'visible' });
    assert.equal(await notes.inputValue(), 'Second version');
    assert.equal(await model.getByRole('checkbox', { name: 'Bookmark this model' }).isChecked(), true);
    const other = await modelContext.newPage();
    await other.goto(site + '/entry-models/#model-ict-2022-model');
    const otherModel = other.locator('#model-ict-2022-model');
    await otherModel.locator('[data-model-record] > summary').press('Enter');
    await otherModel.getByRole('textbox', { name: 'Personal notes' }).fill('Saved in a competing tab');
    await otherModel.getByRole('button', { name: 'Save study record' }).press('Enter');
    await otherModel.locator('[data-model-status]').filter({ hasText: 'Saved on this device.' }).waitFor();
    await other.close();
    await notes.fill('Retain my draft after review');
    await saveModel.press('Enter');
    const comparison = model.locator('[data-model-conflict]');
    await comparison.getByText('Saved in a competing tab', { exact: false }).waitFor();
    assert.equal(await notes.inputValue(), 'Retain my draft after review');
    await comparison.getByRole('button', { name: 'Keep my draft' }).press('Enter');
    await comparison.waitFor({ state: 'hidden' });
    await saveModel.press('Enter');
    await status.filter({ hasText: 'Saved on this device.' }).waitFor();
    assert.equal(await model.locator('[data-model-revisions] ol > li').count(), 4);
    await model.getByRole('link', { name: /P01.*ICT 2022 Mentorship setup/ }).press('Enter');
    await models.waitForURL('**/academy/playbooks/p01/');
    await models.goBack();
    await models.waitForURL('**/entry-models/#model-ict-2022-model');
    await models.goto(site + '/entry-models/#model-fvg-continuation-model');
    const fallback = models.locator('#model-fvg-continuation-model');
    await fallback.locator('[data-model-chart-unavailable]').waitFor({ state: 'visible' });
    assert.ok(await fallback.getByRole('link', { name: 'Open the full Academy tutorial and references' }).isVisible());
    assert.ok(await fallback.getByRole('link', { name: /official source portal/ }).isVisible());
    await modelContext.close();
  }
  {
    const tabs = await browser.newContext({ serviceWorkers: 'block' });
    try {
      await tabs.route('**/*', route => route.request().url().startsWith(site + '/') ? route.continue() : route.abort());
      const first = await tabs.newPage();
      const stale = await tabs.newPage();
      const bookmark = page => page.locator('[data-resource-bookmark]:visible').first();
      for (const page of [first, stale]) {
        await page.goto(site + '/academy/podcasts/');
        await bookmark(page).waitFor();
      }
      await bookmark(first).press('Enter');
      await first.locator('[data-resource-bookmark][aria-pressed=true]').first().waitFor();
      const link = stale.locator('[data-resource-open]:visible').first();
      await link.evaluate(el => el.addEventListener('click', event => event.preventDefault(), { once: true }));
      await link.press('Enter');
      await stale.locator('[data-resource-conflict]').waitFor();
      await stale.reload();
      await stale.locator('[data-resource-mine]').press('Enter');
      await stale.locator('[data-resource-status]').filter({ hasText: /Saved on this device/ }).waitFor();
      await stale.reload();
      await bookmark(stale).waitFor();
      assert.equal(await bookmark(stale).getAttribute('aria-pressed'), 'true');
      await bookmark(first).press('Enter');
      await first.locator('[data-resource-mine]').press('Enter');
      await first.locator('[data-resource-status]').filter({ hasText: /Saved on this device/ }).waitFor();
      await first.reload();
      await bookmark(first).waitFor();
      assert.equal(await bookmark(first).getAttribute('aria-pressed'), 'false');
      await first.locator('#resource-collection').selectOption('recent');
      assert.equal(await first.locator('[data-resource-card]:visible').count(), 1);
      // The stale tab still has the bookmark. Resolve against the newer removal.
      await bookmark(stale).press('Enter');
      await stale.locator('[data-resource-current]').press('Enter');
      assert.ok(await bookmark(stale).evaluate(button => document.activeElement === button));
      assert.equal(await bookmark(stale).getAttribute('aria-pressed'), 'false');

      // Repeating Enter must not discard the next pending edit.
      for (const page of [first, stale]) {
        await page.goto(site + '/academy/podcasts/');
        await bookmark(page).waitFor();
      }
      for (const index of [1, 2]) {
        await first.locator('[data-resource-bookmark]:visible').nth(index).press('Enter');
        await first.locator('[data-resource-bookmark][aria-pressed=true]').nth(index - 1).waitFor();
        const resource = stale.locator('[data-resource-open]:visible').nth(index);
        await resource.evaluate(el => el.addEventListener('click', event => event.preventDefault(), { once: true }));
        await resource.press('Enter');
        await stale.locator('[data-resource-bookmark][aria-pressed=true]').nth(index - 1).waitFor();
      }
      const review = stale.locator('[data-resource-comparison]');
      const firstReview = await review.innerText();
      await stale.locator('[data-resource-current]').press('Enter');
      await stale.keyboard.press('Enter');
      assert.ok(await review.evaluate(el => el === document.activeElement));
      assert.notEqual(await review.innerText(), firstReview);
      await stale.keyboard.press('Tab');
      assert.ok(await stale.locator('[data-resource-current]').evaluate(el => el === document.activeElement));
    } finally {
      await tabs.close();
    }
  }
  {
    const library = await fixturePage({ viewport: { width: 320, height: 900 } });
    const alias = site + '/ict-lab/resources/?resource-kind=concept#resource-library';
    await library.goto(alias);
    await library.waitForURL('**/academy/videos/?resource-kind=concept#resource-library');
    const panel = library.locator('[data-resource-library]');
    const resourceType = panel.getByLabel('Resource type', { exact: true });
    const creator = panel.getByLabel('Creator', { exact: true });
    const query = panel.getByRole('searchbox', { name: 'Search resources' });
    assert.equal(await resourceType.inputValue(), 'concept');
    await creator.selectOption({ label: 'TTrades' });
    await query.fill('0:21');
    const exact = 'https://www.youtube.com/watch?v=PePk1V0Q4QQ&t=21s';
    const target = panel.locator('[data-resource-card]:visible').filter({
      has: library.locator('a[href="' + exact + '"]'),
    }).first();
    await target.waitFor();
    assert.equal(await target.locator('[data-resource-open]').getAttribute('href'), exact);
    assert.ok(await target.getByText('0:21', { exact: true }).isVisible());
    await target.locator('[data-resource-bookmark]').press('Enter');
    await target.locator('[data-resource-bookmark][aria-pressed="true"]').waitFor();
    await panel.getByLabel('Collection').selectOption('saved');
    await library.reload();
    await target.locator('[data-resource-bookmark][aria-pressed="true"]').waitFor();
    assert.equal(await creator.inputValue(), 'TTrades');
    assert.equal(await target.locator('[data-resource-open]').getAttribute('href'), exact);
    assert.ok(await library.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await library.setViewportSize({ width: 1440, height: 900 });
    await target.locator('a[href="/ict-futures/academy/market-structure.html"]').press('Enter');
    await library.waitForURL('**/ict-futures/academy/market-structure.html');
    await library.goBack();
    await target.waitFor();
    await panel.getByRole('button', { name: 'Clear filters' }).press('Enter');
    await resourceType.selectOption('discovery');
    const discovery = panel.locator('[data-resource-discovery]');
    await discovery.getByRole('link', { name: /Search YouTube/ }).first().waitFor();
    assert.equal(await panel.locator('[data-resource-direct] article:visible').count(), 0);
    await library.goto(site + '/academy/podcasts/');
    await panel.getByLabel('Format', { exact: true }).selectOption({ label: 'Clip' });
    assert.equal(await panel.locator('[data-resource-card]:visible').count(), 2);
    await library.goto(site + '/academy/mentors/');
    await creator.selectOption({ label: 'TTrades' });
    const mentor = panel.locator('[data-resource-card]:visible');
    assert.equal(await mentor.count(), 1);
    assert.equal(await mentor.locator('[data-resource-open]').getAttribute('href'), 'https://www.youtube.com/@TTrades_edu');
    await library.close();
  }
  {
    const learningCloud = await fixturePage({ viewport: { width: 320, height: 900 } });
    const identity = '74000000-0000-4000-8000-000000000001';
    const note = '74000000-0000-4000-8000-000000000010';
    const operation = '74000000-0000-4000-8000-000000000020';
    const tokenKey = 'finance-os-supabase-session-v1';
    await learningCloud.route('**/assets/runtime-config.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: 'window.FINANCE_OS_CONFIG={learningCloudSync:true,supabaseUrl:location.origin+"/learning-fixture",supabaseAnonKey:"fixture"};',
    }));
    let reads = 0, refreshes = 0, expired = false, canRefresh = true;
    const cloudNote = { id: note, user_id: identity, schema_version: 1, revision: 1, last_op_id: operation,
      payload: { type: 'learning-note', value: { title: 'Cloud note', body: 'Disposed fixture', tags: [] } },
      updated_at: '2026-12-04T12:00:00.000001+00:00', deleted_at: null };
    await learningCloud.route('**/learning-fixture/**', route => {
      const target = new URL(route.request().url());
      if (target.pathname.endsWith('/auth/v1/token')) {
        refreshes++;
        return route.fulfill(canRefresh ? {json:{access_token:'renewed',refresh_token:'fixture-refresh',
          expires_in:3600,user:{id:identity}}} : {status:401,json:{}});
      }
      if (target.pathname.endsWith('/auth/v1/user')) {
        const renewed = route.request().headers().authorization === 'Bearer renewed';
        return route.fulfill(expired && !(renewed && canRefresh) ? {status:401,json:{}} : {json:{id:identity}});
      }
      if (target.pathname.endsWith('/rest/v1/learning_records')) {
        reads++;
        return route.fulfill({json: target.searchParams.has('or') ? [] : [cloudNote]});
      }
      if (target.pathname.endsWith('/rest/v1/rpc/apply_learning_mutation')) {
        const input = route.request().postDataJSON();
        assert.equal(input.record_id, note);
        assert.equal(input.expected_revision, 1);
        return route.fulfill({json:{status:'conflict',record:{...cloudNote,revision:2}}});
      }
      return route.fulfill({json:[]});
    });
    await learningCloud.goto(site + '/academy/notes/');
    const panel = learningCloud.locator('[data-learning-cloud]');
    await panel.getByText('Guest learning records stay on this device.').waitFor();
    assert.equal(reads, 0);
    await learningCloud.evaluate(([key, user]) => localStorage.setItem(key, JSON.stringify({access_token:'fixture',refresh_token:'fixture-refresh',expires_at:Math.floor(Date.now()/1000)+3600,user:{id:user}})), [tokenKey,identity]);
    await learningCloud.reload();
    await panel.getByText(/Synced.*restored/).waitFor();
    assert.ok(reads > 0);
    await learningCloud.evaluate(async ([user, id]) => {
      const {openLearningRecords} = await import('/assets/learning-records.mjs');
      const db = await openLearningRecords(user);
      const restored = await db.get(id);
      if (restored?.value.title !== 'Cloud note') throw Error('Remote note was not restored');
      await db.save({id,kind:'learning-note',revision:restored.revision,opId:crypto.randomUUID(),
        value:{...restored.value,title:'Pending edit'}});
      db.close();
    }, [identity,note]);
    await panel.getByText(/Review the conflicting revisions/).waitFor();
    await panel.getByText('Device version', {exact:true}).press('Enter');
    await panel.getByText(/Pending edit/).waitFor();
    await panel.getByRole('button', {name:'Use cloud version'}).press('Enter');
    await panel.getByText(/Synced/).waitFor();
    assert.ok(await learningCloud.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await learningCloud.setViewportSize({ width: 1440, height: 900 });
    await learningCloud.goto(site + '/account/');
    await panel.getByText(/Synced/).waitFor();
    await learningCloud.goBack();
    await panel.getByText(/Synced/).waitFor();
    expired = true;
    await learningCloud.reload();
    await panel.getByText(/Synced/).waitFor();
    assert.equal(refreshes, 1);
    canRefresh = false;
    await learningCloud.reload();
    await panel.getByText(/Sign in again to sync/).waitFor();
    assert.equal(refreshes, 2);
    assert.equal(await panel.locator('[data-learning-cloud-conflicts] li').count(),0);
    await learningCloud.close();
  }
  {
    const backupContext = await browser.newContext({viewport:{width:320,height:900},serviceWorkers:'allow'});
    const backup = await backupContext.newPage();
    await backup.goto(site + '/account/');
    await backup.getByRole('link', {name:'Device backup and offline settings',exact:true}).press('Enter');
    await backup.waitForURL('**/academy/settings/');
    const section = backup.locator('[data-device-backup]');
    const status = section.locator('[data-backup-status]');
    await status.getByText(/Guest device profile/).waitFor();
    const note = (id, opId, title) => ({owner:'guest', id, opId, kind:'learning-note', schemaVersion:1, revision:1,
      updatedAt:'2026-12-04T12:00:00Z', value:{title,body:'Disposable note <b>text</b>',tags:[], context:'',related:'',video:'',lessonId:null,seconds:null,screenshot:null,pinned:false,favorite:false,archived:false,deletedAt:null}});
    const existing = note('74000000-0000-4000-8000-000000000031','74000000-0000-4000-8000-000000000041','Keep device note');
    const restored = note('74000000-0000-4000-8000-000000000032','74000000-0000-4000-8000-000000000042','Restore this note');
    await backup.evaluate(async value => {
      const {openLearningRecords} = await import('/assets/learning-records.mjs');
      const db = await openLearningRecords('guest');
      await db.save({...value,revision:0});
      db.close();
    },existing);
    const rows = () => backup.evaluate(async () => {
      const {openLearningRecords} = await import('/assets/learning-records.mjs');
      const db = await openLearningRecords('guest');
      try { return (await db.backupSnapshot()).backup.records; } finally { db.close(); }
    });
    const input = section.getByLabel('Choose an Academy JSON backup');
    const choose = contents => input.setInputFiles({name:'fixture.json',mimeType:'application/json',buffer:Buffer.from(contents)});
    await choose('{"format":');
    await status.getByText(/not readable JSON/).waitFor();
    assert.equal((await rows()).length,1);
    const envelope = {owner:'guest',format:'finance-os-academy-device',version:1,exportedAt:'2026-12-04T12:00:00Z',
      counts:{'learning-note':2},records:[restored,existing],pending:[]};
    envelope.records[1] = {...existing,value:{...existing.value,title:'Imported conflicting note'}};
    await choose(JSON.stringify({...envelope,owner:'74000000-0000-4000-8000-000000000055'}));
    await status.getByText(/different device profile or account/).waitFor();
    assert.equal((await rows()).length,1);
    const confirm = section.getByRole('button',{name:'Confirm device restore'});
    await choose(JSON.stringify(envelope));
    await section.getByText('1 new · 0 identical · 1 conflicts · 0 rejected.').waitFor();
    assert.equal((await rows()).length,1);
    await confirm.press('Enter');
    await status.getByText(/previous snapshot is retained/).waitFor();
    assert.equal((await rows()).length,2);
    await backup.reload();
    await section.getByRole('button',{name:'Undo this restore'}).press('Enter');
    await status.getByText(/Restore undone/).waitFor();
    assert.equal((await rows()).length,1);
    await choose(JSON.stringify(envelope));
    await confirm.press('Enter');
    await section.getByRole('button',{name:'Verify and keep restored records'}).press('Enter');
    await status.getByText(/Restore verified/).waitFor();
    const exported = backup.waitForEvent('download');
    await section.getByRole('button',{name:'Download JSON backup'}).press('Enter');
    const report = JSON.parse(await readFile(await (await exported).path(),'utf8'));
    assert.deepEqual(report.records.find(row=>row.id===restored.id),restored);
    assert.equal(report.records.find(row=>row.id===existing.id).value.title,existing.value.title);
    await section.getByRole('button',{name:'Download both versions for review'}).waitFor();
    assert.ok(await backup.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await backup.setViewportSize({width:1440,height:900});
    await backup.goBack();
    await backup.waitForURL('**/account/');
    await backup.goForward();
    await backup.waitForURL('**/academy/settings/');
    await backup.evaluate(async () => { await navigator.serviceWorker.ready; });
    await backup.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    const cached = await backup.evaluate(async () => (await Promise.all((await caches.keys()).map(async key =>
      (await (await caches.open(key)).keys()).map(request=>new URL(request.url).pathname)))).flat());
    assert.ok(cached.includes('/academy/settings/'));
    assert.ok(!cached.some(path=>path.startsWith('/account/') || path.startsWith('/rest/') || path.startsWith('/api/')));
    await backupContext.setOffline(true);
    await backup.reload();
    await section.getByText(/Offline. Device storage/).waitFor();
    await status.getByText(/2 saved records/).waitFor();
    const atomic = await backup.evaluate(async () => {
      const {openLearningRecords} = await import('/assets/learning-records.mjs');
      const {exportBackup} = await import('/assets/learning-backup-format.mjs');
      const owner = '76000000-0000-4000-8000-000000000000';
      const db = await openLearningRecords(owner);
      const row = digit => ({owner,id:'76000000-0000-4000-8000-00000000000'+digit,
        opId:'76000000-0000-4000-8000-00000000001'+digit,schemaVersion:1,revision:1,kind:'learning-note',
        updatedAt:'2026-12-04T12:00:00Z',value:{title:'Atomic fixture',body:'fixture',tags:[], context:'',related:'',video:'',lessonId:null,seconds:null,screenshot:null,pinned:false,favorite:false,archived:false,deletedAt:null}});
      const first=row(1), second=row(2);
      const input=exportBackup(owner,[first,second],[first,second]);
      const preview=await db.previewRestore(input);
      const add=IDBObjectStore.prototype.add;
      IDBObjectStore.prototype.add=function(value,...args){
        if(this.name==='records' && value.id===second.id){
          IDBObjectStore.prototype.add=add;this.transaction.abort();return;
        }
        return add.call(this,value,...args);
      };
      let failure=false;
      try {await db.commitRestore(input,preview.baseline);} catch {failure=true;}
      const afterFailure=await db.backupSnapshot();
      const committed=await db.commitRestore(input,preview.baseline);
      const earlierPending=await db.cloudPending();
      const verified=await db.verifyRestore(false);
      const restoredPending=await db.cloudPending();
      db.close();
      return {failure,count:afterFailure.backup.records.length,held:earlierPending.length,
        committed,verified,pending:restoredPending.map(record=>record.opId).sort()};
    });
    assert.deepEqual(atomic,{failure:true,count:0,held:0,committed:'committed',verified:'verified',
      pending:['76000000-0000-4000-8000-000000000011','76000000-0000-4000-8000-000000000012']});
    const offlineNotebook = await backupContext.newPage();
    await offlineNotebook.goto(site + '/academy/notes/');
    await offlineNotebook.getByRole('button',{name:'Restore this note',exact:true}).waitFor();
    await offlineNotebook.close();
    await backup.evaluate(() => {
      const key = 'finance-os-supabase-session-v1';
      localStorage.setItem(key, JSON.stringify({access_token:'disposable-unverified-session'}));
      window.dispatchEvent(new StorageEvent('storage',{key}));
    });
    await status.getByText(/Connect to verify this account/).waitFor();
    assert.equal(await section.locator('[data-backup-queue]').textContent(),'');
    await backupContext.close();
  }
  const navPage = await fixturePage({ viewport: { width: 320, height: 900 } });
  await navPage.goto(site + '/academy/');
  const child = '/academy/learn/c01/';
  await navPage.locator('main a[href="' + child + '"]').first().press('Enter');
  await navPage.waitForURL(site + child);
  await navPage.reload();
  const opener = navPage.locator('#sidebarToggle');
  await opener.press('Enter');
  const learn = navPage.locator('#appSidebar').getByRole('button', { name: 'LEARN', exact: true });
  assert.equal(await learn.getAttribute('aria-expanded'), 'true');
  assert.equal(await navPage.locator('#appSidebar a[href="/academy/"]').getAttribute('aria-current'), 'location');
  await learn.press('Enter');
  assert.equal(await learn.getAttribute('aria-expanded'), 'false');
  await navPage.keyboard.press('Escape');
  assert.equal(await opener.evaluate(node => node === document.activeElement), true);
  await navPage.goBack();
  await navPage.waitForURL(site + '/academy/');
  await navPage.evaluate(() => {
    localStorage.setItem('fios.app-sidebar.groups.v1', JSON.stringify(['LEARN', 'MARKETS']));
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  });
  await opener.press('Enter');
  assert.equal(await learn.getAttribute('aria-expanded'), 'true');
  const marketsGroup = navPage.locator('#appSidebar').getByRole('button', { name: 'MARKETS', exact: true });
  assert.equal(await marketsGroup.getAttribute('aria-expanded'), 'false');
  await navPage.keyboard.press('Escape');
  await navPage.close();
  await captureDesignFamilies();
  const overview = await fixturePage();
  await overview.route('**/assets/runtime-config.js', route => route.fulfill({
    contentType:'application/javascript', body:'window.FINANCE_OS_CONFIG={apiBase:location.origin};'
  }));
  let requestCount = 0;
  let releaseFirst;
  const firstHeld = new Promise(resolve => { releaseFirst = resolve; });
  let firstStarted;
  const firstRequest = new Promise(resolve => { firstStarted = resolve; });
  await overview.route('**/api/v1/cot?**', async route => {
    const request = ++requestCount;
    if (request === 1) { firstStarted(); await firstHeld; }
    return route.fulfill({json:{
      status:'stale', report_family:'tff', report_variant:'futures-only', unit:'contracts',
      position_date:request === 1 ? '2026-11-10' : '2026-11-24',
      retrieved_at:'2026-11-28T12:00:00Z', rows:[]
    }});
  });
  await overview.goto(site + '/');
  await firstRequest;
  const contract = overview.locator('#overviewContract');
  const initial = await contract.inputValue();
  await contract.selectOption(initial === 'es' ? 'nq' : 'es');
  await overview.locator('#overviewCotSummary').getByText('2026-11-24').waitFor();
  await contract.selectOption(initial);
  await overview.locator('#overviewCotSummary').getByText('2026-11-24').waitFor();
  const oldResponse = overview.waitForResponse(response => response.url().includes('/api/v1/cot'));
  releaseFirst();
  await (await oldResponse).finished();
  await overview.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.match(await overview.locator('#overviewCotSummary').innerText(), /2026-11-24/);
  assert.match(await overview.locator('#overviewCotAttribution').innerText(), /published timestamp not supplied · unit: contracts/);
  await overview.locator('#overviewCotBadge').getByText('STALE SNAPSHOT').waitFor();
  await overview.close();
  const macro = await fixturePage();
  const beaRoute = '**/api/v1/economic/bea';
  const observation = { series_id: 'T10101:A191RL', series_name: 'Real GDP', unit: 'percent' };
  await macro.route(beaRoute, route => route.fulfill({ json: { status: 'stale', records: [
    { ...observation, observation_date: '2026-04-01', value: 2, vintage_start: '2026-07-01' },
    { ...observation, observation_date: '2026-04-01', value: 3, vintage_start: '2026-08-01' },
    { ...observation, observation_date: '2026-01-01', value: 0 },
  ] } }));
  await macro.goto(site + '/macro/');
  const bea = macro.locator('.economic-provider-card').filter({ has: macro.getByRole('heading', { name: /BEA · National Accounts/ }) });
  await bea.getByText('Stale snapshot').waitFor();
  await bea.getByText('Observation history').click();
  assert.equal(await bea.locator('svg circle').count(), 2);
  await bea.getByText(/2026-04-01 · 3 percent.*Vintage 2026-08-01/).waitFor();
  await bea.getByText(/2026-01-01 · 0 percent · Published date unavailable/).waitFor();
  await macro.unroute(beaRoute);
  await macro.route(beaRoute, route => route.fulfill({ json: { status: 'not-configured' } }));
  await macro.reload();
  await bea.getByText('Credential required').waitFor();
  assert.equal(await bea.locator('svg').count(), 0);
  await macro.close();
  const page = await fixturePage({ reducedMotion: 'reduce' });
  for (const theme of ['dark', 'light']) {
    for (const width of [320, 360, 390, 768, 1280, 1440]) {
      await page.setViewportSize({ width, height: width < 768 ? 844 : 1000 });
      for (const [name, path] of cases) {
        const response = await page.goto(site + path);
        assert.equal(response.status(), 200, path);
        await page.evaluate(value => localStorage.setItem('fios.theme.preference.v1', value), theme);
        await page.reload();
        await page.waitForFunction(value => document.body.classList.contains('os-' + value), theme);
        const dimensions = await page.evaluate(() => ({
          viewport: document.documentElement.clientWidth,
          content: document.documentElement.scrollWidth,
        }));
        assert.ok(dimensions.content <= dimensions.viewport + 1,
          [name, width, theme, JSON.stringify(dimensions)].join(' '));
        if ([390, 1440].includes(width)) {
          await page.screenshot({ path: join(output, name + '-' + width + '-' + theme + '.png') });
        }
      }
    }
  }

  for (const [path, selector] of [
    ['/research/positioning/', '#cotReport'],
    ['/academy/', '.ict-tabs a[aria-current="page"]'],
  ]) {
    await page.goto(site + path);
    const control = page.locator(selector).first();
    await control.waitFor({ state: 'visible' });
    for (const theme of ['dark', 'light']) {
      await page.evaluate(value => localStorage.setItem('fios.theme.preference.v1', value), theme);
      await page.reload();
      await page.waitForFunction(value => document.body.classList.contains('os-' + value), theme);
      assert.equal(await control.evaluate(node => getComputedStyle(node).backgroundColor),
        path === '/research/positioning/'
          ? (theme === 'dark' ? 'rgb(34, 60, 49)' : 'rgb(240, 244, 240)')
          : (theme === 'dark' ? 'rgb(36, 69, 54)' : 'rgb(230, 241, 233)'),
        path + ' ' + theme);
      await page.keyboard.press('Tab');
      await control.focus();
      assert.notEqual(await control.evaluate(node => getComputedStyle(node).outlineStyle), 'none', path);
    }
  }

  await page.goto(site + '/research/reports/');
  const edgar = page.getByRole('region', { name: 'SEC issuer filing research' });
  assert.ok(await edgar.getByText('REFERENCE ONLY', { exact: true }).isVisible());
  assert.equal(await edgar.getByRole('link', { name: 'Search official SEC filings' }).getAttribute('href'),
    'https://www.sec.gov/edgar/search/');
  assert.equal(await edgar.getByRole('link', { name: 'Review provider status' }).getAttribute('href'),
    '/data-health/#provider-registry');

  await page.setViewportSize({ width: 1265, height: 900 });
  for (const theme of ['light', 'dark']) {
    for (const [path, heading] of [
      ['/macro/', 'Federal Reserve and funding rates'],
      ['/news/', 'Official releases'],
      ['/research/reports/', 'Publisher directory'],
      ['/data-health/integrations/', 'Platform credentials'],
    ]) {
      await page.goto(site + path);
      await page.evaluate(value => localStorage.setItem('fios.theme.preference.v1', value), theme);
      await page.reload();
      await page.waitForFunction(value => document.body.classList.contains('os-' + value), theme);
      const section = page.locator('.content-section').filter({
        has: page.getByRole('heading', { name: heading, exact: true }),
      });
      const text = section.locator('h2, h3, p');
      let samples = await text.evaluateAll(sampleTextContrast);
      for (let retry = 0; retry < 8 && samples.some(sample => sample.ratio < 4.5); retry++) {
        await new Promise(resolve => setTimeout(resolve,50));
        samples = await text.evaluateAll(sampleTextContrast);
      }
      assert.ok(samples.some(sample => sample.tag === 'H2') && samples.some(sample => sample.tag === 'P'), path);
      for (const sample of samples) {
        assert.ok(sample.ratio >= 4.5, `${theme} ${path}: ${sample.label} has contrast ${sample.ratio.toFixed(2)}:1`);
      }
    }
  }

  for (const theme of ['light', 'dark']) {
    await page.goto(site + '/futures-intelligence/');
    await page.evaluate(value => localStorage.setItem('fios.theme.preference.v1', value), theme);
    await page.reload();
    await page.waitForFunction(value => document.body.classList.contains('os-' + value), theme);
    for (const selector of ['.fi-table th', '.fi-disclaimer b', '.fi-disclaimer > a']) {
      const samples = await page.locator(selector).evaluateAll(sampleTextContrast);
      assert.ok(samples.length > 0, selector);
      for (const sample of samples) {
        assert.ok(sample.ratio >= 4.5, `${theme} Futures Desk: ${sample.label} has contrast ${sample.ratio.toFixed(2)}:1`);
      }
    }
    assert.equal(await page.locator('html').evaluate(node => getComputedStyle(node).scrollBehavior), 'auto');
  }

  for (const theme of ['light', 'dark']) {
    await page.goto(site + '/');
    await page.evaluate(value => localStorage.setItem('fios.theme.preference.v1', value), theme);
    await page.reload();
    await page.waitForFunction(value => document.body.classList.contains('os-' + value), theme);
    const selectors = [
      '.os-overview-header h1', '.os-overview-header p', '.os-overview-updated',
      '#overviewPrimaryMarkets', '.os-primary-markets article a', '.os-overview-rail h2',
      '.os-overview-rail .os-widget-head p', '.os-overview-rail .os-context-links a',
      '#overviewContractName', '#overviewContractMeta', '#overviewQuoteDetail',
      '#overviewContractProfile', '#overviewClockET', '.os-field-compact',
      '.os-overview-grid .os-state-chip', '#overviewHealthDetail',
    ];
    for (const selector of selectors) {
      const samples = await page.locator(selector).evaluateAll(sampleTextContrast);
      assert.ok(samples.length, theme + ' ' + selector + ' must have visible text');
      for (const sample of samples) {
        const minimum = sample.tag === 'H1' ? 3 : 4.5;
        assert.ok(sample.ratio >= minimum, `${theme} Overview: ${sample.label} has contrast ${sample.ratio.toFixed(2)}:1`);
      }
    }
  }

  await page.evaluate(() => localStorage.setItem('fios.theme.preference.v1', 'dark'));
  for (const [width, market, heading] of [
    [1280, 'nq', /Nasdaq-100 E-mini/],
    [320, 'es', /S&P 500 E-mini/],
  ]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(site + '/markets/');
    await page.waitForFunction(() => document.body.classList.contains('os-dark'));
    await page.locator('main a[href="/ict-futures/markets/' + market + '.html"]').first().click();
    await page.getByRole('heading', { name: heading, level: 1 }).waitFor();
    await page.waitForFunction(() => document.body.classList.contains('os-dark'));
    assert.equal(await page.locator('.market-profile .hero').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(25, 49, 41)');
    assert.equal(await page.locator('.market-profile .links a').first().evaluate(el => getComputedStyle(el).color), 'rgb(165, 235, 173)');
    assert.equal(await page.locator('#appSidebar [aria-current="location"]').getAttribute('href'), '/markets/');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    const toggle = page.getByRole('button', { name: 'Switch to light theme' });
    await toggle.click();
    await page.waitForFunction(() => document.body.classList.contains('os-light'));
    await page.reload();
    await page.waitForFunction(() => document.body.classList.contains('os-light'));
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.market-profile .hero')).backgroundColor === 'rgb(255, 255, 255)');
    const profileContrast = await page.locator('.market-profile h1, .market-profile .hero p, .market-profile .links a').evaluateAll(sampleTextContrast);
    assert.ok(profileContrast.length > 3 && profileContrast.every(sample => sample.ratio >= 4.5), market);
    await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    await page.waitForFunction(() => document.body.classList.contains('os-dark'));
  }

  for (const width of [1265, 320]) {
    await page.setViewportSize({ width, height: 900 });
    for (const theme of ['dark', 'light']) {
      await page.evaluate(value => localStorage.setItem('fios.theme.preference.v1', value), theme);
      for (const [path, selector] of [
        ['/entry-models/', '.card-tag'],
        ['/risk/', '.calc-grid label:has(#costAsOf)'],
      ]) {
        await page.goto(site + path);
        await page.waitForFunction(value => document.body.classList.contains('os-' + value), theme);
        const target = page.locator(selector);
        const samples = await target.evaluateAll(sampleTextContrast);
        assert.ok(samples.some(sample => sample.label.includes(path === '/risk/' ? 'Cost source date' : 'Exact model video needed')));
        for (const sample of samples) {
          assert.ok(sample.ratio >= 4.5, theme + ' ' + width + ' ' + sample.label + ': ' + sample.ratio);
        }
        if (path === '/entry-models/') {
          assert.ok(await target.evaluateAll(badges => badges.every(badge =>
            parseFloat(getComputedStyle(badge).fontSize) >= 12 &&
            badge.scrollWidth <= badge.clientWidth
          )));
        }
      }
    }
  }

  const cardPage = await fixturePage({ reducedMotion: 'no-preference' });
  const cardEvidence = [];
  const cardRoutes = [
      "/",
      "/search/",
      "/academy/",
      "/entry-models/",
      "/futures-intelligence/",
      "/markets/",
      "/charts/",
      "/contract-specs/",
      "/news/",
      "/research/reports/",
      "/macro/",
      "/macro/energy/",
      "/macro/global/",
      "/research/positioning/",
      "/volume-open-interest/",
      "/data-health/",
      "/data-health/integrations/",
      "/sessions/",
      "/strategy-lab/",
      "/risk/",
      "/ict-lab/practice/16/",
      "/account/",
      "/academy/learn/",
      "/academy/learn/c17/",
      "/academy/playbooks/",
      "/academy/playbooks/p01/",
      "/academy/practice/",
      "/academy/practice/14/",
      "/academy/podcasts/",
      "/academy/podcasts/8OX-mcSHWhg/",
      "/academy/videos/",
      "/academy/videos/g3oDYq4P9ZE/",
      "/academy/mentors/",
      "/academy/mentors/m01/",
      "/ict-futures/markets/nq.html",
      "/ict-futures/academy/ict-2022-model.html"
  ];
  for (const path of cardRoutes) {
    assert.equal((await cardPage.goto(site + path)).status(), 200, path);
    const viewportChecks = [];
    for (const width of [320, 390, 768, 1265]) {
      await cardPage.setViewportSize({ width, height: 900 });
      const layout = await cardPage.locator('main').evaluate(main => {
        const selectors = '.fi-contract-card,.module-card,.ict-card,.os-widget,.directory-card,.news-card,.market-profile > section';
        const cards = [...main.querySelectorAll(selectors)].filter(card => card.getClientRects().length);
        const first = cards[0];
        const style = first && getComputedStyle(first);
        return {
          heading: main.querySelector('h1')?.textContent.trim() || document.title,
          viewport: document.documentElement.clientWidth,
          documentWidth: document.documentElement.scrollWidth,
          cardCount: cards.length,
          card: style ? {
            surface: style.backgroundColor, color: style.color, padding: style.padding,
            radius: style.borderRadius, motion: style.transitionProperty,
            duration: style.transitionDuration,
            width: Math.round(first.getBoundingClientRect().width),
          } : null,
        };
      });
      assert.equal(layout.viewport, width, path);
      assert.ok(layout.card === null || layout.card.width > 0, path);
      viewportChecks.push({ width, ...layout });
    }
    cardEvidence.push({ path, viewportChecks });
  }
  for (const [path, selector, control] of [
    ['/futures-intelligence/', '.fi-contract-card[data-market="es"]', '.fi-contract-card[data-market="es"]'],
    ['/markets/', '.module-card', '.module-card'],
    ['/entry-models/', '.module-card', '.module-card'],
    ['/academy/playbooks/', '.ict-card-link', '.ict-card-link'],
  ]) {
    await cardPage.mouse.move(0, 0);
    await cardPage.goto(site + path);
    const card = cardPage.locator(selector).first();
    await card.waitFor({ state: 'visible' });
    const base = await card.evaluate(el => {
      const style = getComputedStyle(el);
      return [style.padding, style.borderRadius, style.backgroundColor, style.transitionProperty];
    });
    assert.deepEqual(base.slice(0, 3), ['16px', '15px', 'rgb(25, 49, 41)'], path);
    assert.ok(!base[3].split(',').map(value => value.trim()).includes('all'), path);
    await card.hover();
    assert.equal(await card.evaluate(el => el.matches(':hover')), true, path);
    await cardPage.keyboard.press('Tab');
    const target = path.startsWith('/academy/') ? card.locator('h3 a') : cardPage.locator(control).first();
    await target.focus();
    assert.equal(await target.evaluate(el => el.matches(':focus-visible')), true, path);
    if (path === '/futures-intelligence/') {
      await target.press('Enter');
      assert.equal(await target.getAttribute('aria-pressed'), 'true');
      await cardPage.waitForFunction(() => getComputedStyle(document.querySelector('.fi-contract-card.selected')).backgroundColor === 'rgb(36, 69, 54)');
    }
    await cardPage.emulateMedia({ reducedMotion: 'reduce' });
    const motion = await card.evaluate(el => getComputedStyle(el).transitionDuration);
    assert.ok(motion.split(',').every(duration => parseFloat(duration) <= 0.00001), path + ' ' + motion);
    await cardPage.emulateMedia({ reducedMotion: 'no-preference' });
    cardEvidence.find(entry => entry.path === path).interactions = { hover: true, focusVisible: true, reducedMotion: motion };
  }
  await writeFile(join(output, 'card-design-evidence.json'), JSON.stringify(cardEvidence, null, 2));
  await cardPage.close();

  const tutorial = await fixturePage({ colorScheme: 'dark', viewport: { width: 320, height: 880 } });
  const tutorialPath = '/ict-futures/academy/tutorials/supplemental-source-audit.html';
  const lesson = tutorial.getByRole('link', {
    name: 'New York Lunch Algorithmic Reversal (community label) →',
    exact: true,
  });
  for (const width of [320, 360, 390]) {
    await tutorial.setViewportSize({ width, height: 880 });
    assert.equal((await tutorial.goto(site + tutorialPath)).status(), 200);
    await lesson.scrollIntoViewIfNeeded();
    assert.ok(await lesson.isVisible());
    const bounds = await lesson.evaluate(link => {
      const parent = link.parentElement.getBoundingClientRect();
      const box = link.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(link);
      const text = range.getBoundingClientRect();
      const root = document.documentElement;
      return {
        viewport: root.clientWidth,
        content: root.scrollWidth,
        linkFitsParent: box.left >= parent.left && box.right <= parent.right,
        textFitsLink: text.left >= box.left && text.right <= box.right,
      };
    });
    assert.equal(bounds.viewport, width);
    assert.equal(bounds.content, width, 'Tutorial must fit at ' + width + 'px');
    assert.ok(bounds.linkFitsParent && bounds.textFitsLink, JSON.stringify({ width, ...bounds }));
  }
  const destination = '/ict-futures/academy/ny-lunch-reversal.html';
  assert.equal(await lesson.getAttribute('href'), destination);
  await lesson.click();
  await tutorial.waitForURL(site + destination);
  await tutorial.close();

  for (const [path, target] of [['/futures-intelligence/', 'content'], ['/ict-futures/', 'top']]) {
    for (const width of [360, 768, 1440]) {
      const skipPage = await fixturePage({ viewport: { width, height: 900 } });
      await skipPage.goto(site + path);
      const skip = skipPage.getByRole('link', { name: 'Skip to content', exact: true });
      assert.equal(await skip.count(), 1, path + ' at ' + width + 'px');
      assert.equal(await skip.getAttribute('href'), '#' + target);
      await skipPage.keyboard.press('Tab');
      assert.ok(await skip.evaluate(link => {
        const rect = link.getBoundingClientRect();
        return link === document.activeElement && rect.bottom > 0 && rect.top < innerHeight;
      }), path + ' first Tab at ' + width + 'px');
      await skipPage.keyboard.press('Enter');
      assert.equal(new URL(skipPage.url()).hash, '#' + target);
      assert.equal(await skipPage.evaluate(() => document.activeElement.matches('main#' + location.hash.slice(1))), true);
      await skipPage.close();
    }
  }

  const desk = await fixturePage({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  await desk.route("**/assets/runtime-config.js", route => route.fulfill({
    contentType: "application/javascript",
    body: 'window.FINANCE_OS_CONFIG = {apiBase: location.origin};'
  }));
  let deskCotFixture;
  let briefFixtureState = 'populated';
  await desk.route('**/data/news-snapshot.json', route => route.fulfill({status:503}));
  await desk.route("**/api/v1/**", route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/macro/funding")) return route.fulfill({json:{
      status:"fresh",rates:[{type:"SOFR",percentRate:4.5,effectiveDate:"2026-11-25"}]
    }});
    if (path.endsWith("/cot")) {
      return deskCotFixture
        ? route.fulfill({ json: deskCotFixture })
        : route.fulfill({ status: 503, json: { error: "COT unavailable" } });
    }
    if (path.endsWith("/news") && briefFixtureState === 'unavailable') return route.fulfill({status:503});
    if (path.endsWith("/news") && briefFixtureState === 'empty') return route.fulfill({json:{status:'fresh',articles:[]}});
    if (path.endsWith("/news")) return route.fulfill({json:{
      status:"stale",articles:[{title:"Fixture headline",markets:["gc"],url:"https://publisher.example/article"}]
    }});
    if (path.startsWith('/api/v1/events') &&
        (briefFixtureState === 'unavailable' || briefFixtureState === 'empty' && path.endsWith('/eia'))) {
      return route.fulfill({status:503});
    }
    return route.fulfill({json:{status:"fresh",events:[]}});
  });
  await desk.goto(site + "/futures-intelligence/?market=gc&horizon=30#daily-brief");
  const brief = desk.locator("#daily-brief");
  assert.match(await brief.locator('[data-brief-news]').innerText(), /Load snapshots/);
  assert.match(await brief.locator('[data-brief-events]').innerText(), /Load snapshots/);
  briefFixtureState = 'unavailable';
  await brief.getByRole('button',{name:'Load snapshots'}).press('Enter');
  await brief.getByText(/Headlines unavailable/).waitFor();
  await brief.getByText(/Publisher schedules unavailable/).waitFor();
  briefFixtureState = 'empty';
  await brief.getByRole('button',{name:'Load snapshots'}).press('Enter');
  await brief.getByText(/No tagged headlines/).waitFor();
  await brief.getByText(/No matching events in the schedules that loaded/).waitFor();
  briefFixtureState = 'populated';
  await brief.getByRole("button",{name:"Load snapshots"}).click();
  await brief.getByText(/SOFR 4.5%/).waitFor();
  await brief.getByText(/Positioning snapshot unavailable/).waitFor();
  await brief.getByRole("link",{name:/Fixture headline/}).waitFor();
  await brief.locator('select[name="horizon"]').selectOption("1");
  await desk.reload();
  assert.equal(await brief.locator('select[name="market"]').inputValue(),"gc");
  assert.equal(await brief.locator('select[name="horizon"]').inputValue(),"1");
  assert.equal(await brief.getByRole("link",{name:"Charts",exact:true}).getAttribute("href"),"/charts/?market=gc");
  // Export after loading provider data so an accidental inclusion fails even with a populated brief.
  await brief.getByRole("button",{name:"Load snapshots"}).click();
  await brief.getByRole("link",{name:/Fixture headline/}).waitFor();
  const download = desk.waitForEvent("download");
  await brief.getByRole("button",{name:"Export local research plan"}).click();
  const payload = JSON.parse(await readFile(await (await download).path(),"utf8"));
  assert.deepEqual(Object.keys(payload).sort(),["end","generatedAt","horizonDays","market","schemaVersion","start"]);
  assert.equal(payload.market,"gc");
  assert.equal(payload.horizonDays,1);
  const contractGrid = desk.locator('#fiContractGrid');
  const esCard = contractGrid.locator('button[data-market="es"]');
  await esCard.focus();
  await desk.keyboard.press('Enter');
  assert.equal(await esCard.getAttribute('aria-pressed'), 'true');
  assert.match(await desk.locator('#fiSelectedTitle').innerText(), /S&P 500/);
  assert.ok(await esCard.evaluate(button => button === document.activeElement));

  await desk.locator('#fiTierFilters [data-tier="T1"]').click();
  assert.equal(await contractGrid.locator('button[data-market="cl"]').count(), 0);
  const nqCard = contractGrid.locator('button[data-market="nq"]');
  await esCard.focus();
  await desk.keyboard.press('Shift+Tab');
  assert.ok(await nqCard.evaluate(button => button === document.activeElement));
  await desk.keyboard.press('Space');
  assert.equal(await nqCard.getAttribute('aria-pressed'), 'true');
  assert.equal(await esCard.getAttribute('aria-pressed'), 'false');
  assert.match(await desk.locator('#fiSelectedTitle').innerText(), /Nasdaq-100/);
  assert.ok(await nqCard.evaluate(button => button === document.activeElement));
  await desk.keyboard.press('Tab');
  assert.ok(await esCard.evaluate(button => button === document.activeElement));
  await desk.keyboard.press('Shift+Tab');
  assert.ok(await nqCard.evaluate(button => button === document.activeElement));
  await desk.goto(site + '/futures-intelligence/');
  const tiers = desk.locator('#fiTierFilters');
  const allMarkets = tiers.getByRole('button', { name: 'All markets', exact: true });
  const contextTier = tiers.getByRole('button', { name: 'Tier 2 · Context', exact: true });
  const pressedCards = contractGrid.getByRole('button', { pressed: true });
  const pressedTiers = tiers.getByRole('button', { pressed: true });
  await contractGrid.getByRole('button', { name: /Nasdaq-100 E-mini/, pressed: true }).waitFor();
  assert.equal(await pressedCards.count(), 1);
  assert.equal(await pressedTiers.count(), 1);
  assert.match(await allMarkets.ariaSnapshot(), /\[pressed\]/);
  assert.equal(await contractGrid.getByRole('button', { name: /S&P 500 E-mini/, pressed: false }).count(), 1);

  await contextTier.press('Space');
  assert.equal(await pressedTiers.count(), 1);
  assert.match(await contextTier.ariaSnapshot(), /\[pressed\]/);
  assert.equal(await pressedCards.count(), 0);
  assert.equal(await allMarkets.getAttribute('aria-pressed'), 'false');

  const dowCard = contractGrid.getByRole('button', { name: /Dow E-mini/, pressed: false });
  await dowCard.press('Enter');
  assert.equal(await pressedCards.count(), 1);
  assert.match(await pressedCards.ariaSnapshot(), /Dow E-mini.*\[pressed\]/);
  assert.match(await desk.locator('#fiSelectedTitle').innerText(), /Dow E-mini/);

  await allMarkets.press('Enter');
  assert.equal(await pressedTiers.count(), 1);
  assert.match(await allMarkets.ariaSnapshot(), /\[pressed\]/);
  assert.equal(await contextTier.getAttribute('aria-pressed'), 'false');
  assert.equal(await contractGrid.getByRole('button').count(), 15);
  assert.equal(await pressedCards.count(), 1);
  assert.match(await pressedCards.ariaSnapshot(), /Dow E-mini.*\[pressed\]/);
  deskCotFixture = {
    status: 'fresh', position_date: '2026-11-24',
    normalizedRows: [
      { marketName: 'NASDAQ & FUTURES', contractMarketCode: 'A123', positionDate: '2026-11-24', traderCategory: 'Dealer' },
      { marketName: 'S&P 500 FUTURES', contractMarketCode: 'B456', reportDate: '2026-11-17', traderCategory: 'Asset Manager' },
      { traderCategory: 'Leveraged Funds' },
    ],
  };
  await desk.reload();
  const cotRows = desk.locator('#fiCotRows tr');
  await cotRows.first().getByText('NASDAQ & FUTURES · A123', { exact: true }).waitFor();
  assert.deepEqual(await cotRows.evaluateAll(rows => rows.map(row =>
    [...row.cells].slice(0, 3).map(cell => cell.textContent)
  )), [
    ['NASDAQ & FUTURES · A123', '2026-11-24', 'Dealer'],
    ['S&P 500 FUTURES · B456', '2026-11-17', 'Asset Manager'],
    ['Market not supplied', 'Date not supplied', 'Leveraged Funds'],
  ]);
  const headers = await desk.locator('#fiCotRows').evaluate(body =>
    [...body.closest('table').tHead.rows[0].cells].map(cell => cell.textContent.trim())
  );
  assert.deepEqual(headers.slice(0, 3), ['Market', 'Report date', 'Trader category']);
  await desk.addInitScript(() => {
    const fetchOnline = window.fetch.bind(window);
    window.cotRequests = [];
    window.fetch = (input, options) => {
      const url = new URL(input, location.href);
      if (url.pathname !== '/api/v1/cot') return fetchOnline(input, options);
      return new Promise((resolve, reject) => {
        window.cotRequests.push({
          report: url.searchParams.get('report'), market: url.searchParams.get('q'),
          resolve, reject,
        });
      });
    };
  });

  const cotState = () => desk.evaluate(() => Object.fromEntries(
    ['fiCotRows', 'fiCotAsOf', 'fiCotProvider', 'fiCotStatus', 'fiOverallStatus'].map(id =>
      [id, document.getElementById(id).innerText]
    )
  ));
  for (const outcome of ['success', 'error']) {
    await desk.goto(site + '/futures-intelligence/?market=nq');
    await desk.waitForFunction(() => window.cotRequests.some(request =>
      request.report === 'tff' && /Nasdaq/i.test(request.market)
    ));
    await desk.locator('#fiContractGrid [data-market="gc"]').click();
    await desk.locator('[data-cot="disaggregated"]').click();
    await desk.waitForFunction(() => window.cotRequests.some(request =>
      request.report === 'disaggregated' && /Gold/i.test(request.market)
    ));
    await desk.evaluate(() => {
      const gold = window.cotRequests.find(request => request.report === 'disaggregated' && /Gold/i.test(request.market));
      gold.resolve(Response.json({
        provider: 'Gold fixture provider', status: 'fresh', position_date: '2026-11-24',
        normalizedRows: [{ marketName: 'Gold fixture row', positionDate: '2026-11-24' }],
      }));
    });
    await desk.locator('#fiCotRows').getByText('Gold fixture row', { exact: true }).waitFor();
    await desk.waitForFunction(() => document.getElementById('fiOverallStatus').textContent.includes('feeds responding'));
    const active = await cotState();
    assert.equal(active.fiCotStatus, 'FRESH');
    assert.equal(active.fiCotAsOf, 'Latest report date 2026-11-24');
    assert.equal(active.fiCotProvider, 'Gold fixture provider');

    await desk.evaluate(async lateOutcome => {
      const nasdaq = window.cotRequests.find(request => request.report === 'tff' && /Nasdaq/i.test(request.market));
      if (lateOutcome === 'error') {
        nasdaq.reject(new Error('Late fixture network error'));
      } else {
        const response = Response.json({
          provider: 'Nasdaq fixture provider', status: 'stale', position_date: '2026-11-17',
          normalizedRows: [{ marketName: 'Nasdaq fixture row' }],
        });
        const readJson = response.json.bind(response);
        let parsed;
        const parsedBody = new Promise(resolve => { parsed = resolve; });
        response.json = () => readJson().finally(parsed);
        nasdaq.resolve(response);
        await parsedBody;
      }
      // Drain the fetch/JSON continuations before inspecting the rendered state.
      await new Promise(resolve => setTimeout(resolve, 0));
    }, outcome);
    assert.deepEqual(await cotState(), active, 'Late CFTC ' + outcome + ' must not replace Gold');
  }
  await desk.close();
  const terminalActions = await fixturePage({reducedMotion:'reduce'});
  await terminalActions.goto(site + '/ict-futures/');
  for (const width of [360,768,1440]) {
    await terminalActions.setViewportSize({width,height:900});
    for (const selector of ['#refreshBrief','#openChartExternal','#calculateRisk','.notice a[href="/ict-futures/academy/tutorials/"]']) {
      const action = terminalActions.locator(selector);
      await action.waitFor();
      for (const state of ['default','hover','focus']) {
        if(state==='hover')await action.hover();
        if(state==='focus'){await terminalActions.mouse.move(0,0);await action.focus();}
        const [sample] = await action.evaluateAll(sampleTextContrast);
        assert.ok(sample.ratio>=4.5, 'Legacy terminal '+width+' '+state+' '+selector+' '+sample.ratio.toFixed(2));
      }
    }
  }
  await terminalActions.close();

  {
    const p = await fixturePage();
    const act = button => button.press('Enter');
    const revision = '2026-11-20T12:00:00Z';
    const changes = [];
    let mode = 'fail', listed = true, hasItem = true;
    await p.route('**/assets/runtime-config.js', r=>r.fulfill({contentType:'application/javascript',body:"window.FINANCE_OS_CONFIG={supabaseUrl: location.origin+'/mock',supabaseAnonKey:'fixture'}"}));
    await p.addInitScript(()=>localStorage.setItem('finance-os-supabase-session-v1',JSON.stringify({access_token:'fixture',refresh_token:'fixture',expires_at:Math.floor(Date.now()/1000)+3600})));
    await p.route('**/mock/**',r=>{
      const url=new URL(r.request().url()), table=url.pathname.split('/').pop();
      if(r.request().method()==='DELETE'){
        changes.push([table,url.searchParams.get('updated_at'),r.request().headers().prefer]);
        if(table==='watchlist_items')hasItem=false;
        if(table==='watchlists' && mode==='fail')return r.fulfill({status:409,json:{message:'Fixture conflict'}});
        if(mode==='stale')return r.fulfill({json:[]});
        if(table==='watchlists')listed=hasItem=false;
        return r.fulfill({json:[{id:table==='watchlists'?'list':'item'}]});
      }
      const json=table==='user'?{id:'fixture',email:'test@example.invalid'}:
        table==='watchlists'&&listed?[{id:'list',name:'Sample list',updated_at:revision}]:
        table==='watchlist_items'&&hasItem?[{id:'item',watchlist_id:'list',market_id:'ESH7',updated_at:revision}]:[];
      return r.fulfill({json});
    });
    p.on('dialog',dialog=>dialog.accept());
    await p.goto(site+'/account/#watchlists');
    const del=p.locator('[data-delete-list="list"]'), remove=p.locator('[data-remove-item="item"]');
    await remove.waitFor();
    await act(del);
    const message=p.locator('#watchlistDeleteError');
    await message.waitFor({state:'visible'});
    assert.deepEqual(changes,[['watchlists','eq.'+revision,'return=representation']]);
    await p.reload();
    await remove.waitFor();
    mode='stale';
    await act(remove);
    await message.filter({hasText:'changed'}).waitFor();
    assert.deepEqual(changes[1],['watchlist_items','eq.'+revision,'return=representation']);
    assert.ok(await remove.isVisible());
    mode='success';
    await act(del);
    await del.waitFor({state:'detached'});
    assert.equal(await remove.count(),0);
    assert.equal(changes.length,3);
    await p.close();
  }

  const contractNews = await fixturePage();
  await contractNews.route('**/assets/runtime-config.js', route => route.fulfill({
    contentType: 'application/javascript',
    body: 'window.FINANCE_OS_CONFIG = {apiBase: location.origin};',
  }));
  let newsFixture = { json: { status: 'unavailable', articles: [] } };
  await contractNews.route('**/api/v1/**', route => route.fulfill(
    new URL(route.request().url()).pathname === '/api/v1/news'
      ? newsFixture : { json: { status: 'unavailable' } },
  ));
  await contractNews.goto(site + '/futures-intelligence/?market=nq');
  const newsList = contractNews.locator('#fiNewsList');
  const count = contractNews.locator('#fiNewsCount');
  const refresh = contractNews.locator('#fiRefreshNews');
  const unavailable = newsList.getByText(/News snapshot unavailable/);
  const empty = newsList.getByText(/No direct headlines matched/);
  await unavailable.waitFor();
  assert.equal(await count.innerText(), '— items');
  assert.equal(await empty.count(), 0);
  assert.equal(await newsList.getByRole('link', { name: 'official publisher sources' }).getAttribute('href'), '/news/#official-releases');
  await contractNews.locator('#fiContractGrid button[data-market="es"]').click();
  assert.ok(await unavailable.isVisible());

  const recovery = newsList.getByRole('link', { name: 'official publisher sources' });
  const longProviderName = 'SyntheticExchangeDivision'.repeat(6);
  await unavailable.evaluate((element, name) => { element.firstChild.textContent = name + ' is unavailable. Check '; }, longProviderName);
  for (const width of [390, 1440]) {
    await contractNews.setViewportSize({ width, height: 900 });
    await recovery.press('Tab');
    await contractNews.keyboard.press('Shift+Tab');
    assert.ok(await recovery.evaluate(element => element.matches(':focus-visible')));
    assert.ok(await newsList.evaluate(list => list.scrollWidth <= list.clientWidth + 1),
      'Futures Desk news diagnostic overflows at ' + width + 'px');
  }

  newsFixture = { json: { status: 'fresh', articles: [] } };
  await refresh.click();
  await empty.waitFor();
  assert.equal(await count.innerText(), '0 items');

  const articles = [{ title: 'Contract news fixture', markets: ['es'], url: 'https://publisher.example/story' }];
  const headline = newsList.getByRole('link', { name: /Contract news fixture/ });
  for (const status of ['fresh', 'stale', 'cached', 'partial']) {
    newsFixture = { json: { status, articles } };
    await refresh.click();
    await contractNews.waitForFunction(expected =>
      document.getElementById('fiNewsStatus').textContent === expected, status.toUpperCase());
    await headline.waitFor();
    assert.equal(await count.innerText(), '1 items');
  }

  const longHeadline = 'Market bulletin ' + 'SyntheticContractAnnouncement'.repeat(6);
  newsFixture = { json: { status: 'fresh', articles: [{ ...articles[0], title: longHeadline }] } };
  await contractNews.setViewportSize({ width: 390, height: 900 });
  await refresh.click();
  await newsList.getByRole('link', { name: new RegExp(longHeadline) }).waitFor();
  assert.ok(await newsList.evaluate(list => list.scrollWidth <= list.clientWidth + 1),
    'Futures Desk news headline overflows at 390px');

  newsFixture = { status: 503, json: { error: 'Fixture unavailable' } };
  await refresh.click();
  await unavailable.waitFor();
  assert.equal(await count.innerText(), '— items');
  assert.equal(await headline.count(), 0);
  await contractNews.close();

  await page.setViewportSize({ width: 768, height: 900 });
  await page.goto(site + '/');
  const family = page.getByRole('combobox', { name: 'FUTURES FAMILY', exact: true });
  await family.locator('option[value="es"]').waitFor({ state: 'attached' });
  assert.equal(await family.inputValue(), 'nq');
  const profilesDirectory = page.getByRole('link', { name: 'All family profiles ↗', exact: true });
  assert.equal(await profilesDirectory.getAttribute('href'), '/markets/');
  await family.selectOption('es');
  assert.equal(await page.locator('#overviewContractSpecs').getAttribute('href'), '/contract-specs/#es');
  assert.equal(await profilesDirectory.getAttribute('href'), '/markets/');
  await profilesDirectory.click();
  await page.waitForURL(site + '/markets/');
  assert.ok(await page.locator('main a[href="/ict-futures/markets/nq.html"]').first().isVisible());
  assert.ok(await page.locator('main a[href="/ict-futures/markets/es.html"]').first().isVisible());
  await page.goto(site + '/');

  const sourcesRail = page.getByRole('complementary', { name: 'Data sources' });
  const railWidth = (await sourcesRail.boundingBox()).width;
  const railCards = sourcesRail.locator(':scope > section');
  assert.equal(await railCards.count(), 2, 'Expected clock and source cards in the rail');
  assert.ok(await sourcesRail.locator('#overviewClockTitle').isVisible());
  assert.ok(await sourcesRail.locator('#overviewHealthDetail').isVisible());
  const marketColumn = page.locator('.os-overview-main');
  const fundingCard = marketColumn.locator(':scope > section:has(#overviewFunding)');
  assert.equal(await fundingCard.count(), 1);
  assert.ok(await fundingCard.isVisible());
  assert.ok(Math.abs((await fundingCard.boundingBox()).width - (await marketColumn.boundingBox()).width) <= 1,
    'Funding should fill the column below economic releases');
  const overviewResearchRow = page.locator('.os-overview-research');
  assert.ok(await overviewResearchRow.locator('#overviewNewsTitle').isVisible());
  assert.ok(await overviewResearchRow.locator('#overviewCotTitle').isVisible());
  assert.ok(Math.abs((await overviewResearchRow.boundingBox()).width - (await page.locator('.os-overview-grid').boundingBox()).width) <= 1,
    'Lower research row should span the full dashboard');
  for (const card of await railCards.all()) {
    assert.ok(await card.isVisible());
    assert.ok(Math.abs((await card.boundingBox()).width - railWidth) <= 1,
      'Each overview rail card should fill the available column');
  }
  const sourceLibrary = sourcesRail.getByRole('link', { name: /Browse reviewed futures sources/ });
  await sourceLibrary.click();
  assert.equal(new URL(page.url()).pathname, '/sources/');

  await page.setViewportSize({ width: 1024, height: 900 });
  await page.goto(site + '/');
  const sidebarMarket = page.getByRole('navigation', { name: 'Futures product areas' })
    .getByRole('link', { name: 'Markets', exact: true });
  await page.getByRole('button', { name: 'Collapse navigation' }).click();
  assert.equal(await sidebarMarket.locator('.os-nav-label').isVisible(), false);
  await page.getByRole('button', { name: 'Expand navigation' }).click();
  assert.equal(await sidebarMarket.locator('.os-nav-label').isVisible(), true);

  await page.goto(site + '/macro/energy/');
  const activeResearch = page.locator('#appSidebar [aria-current]');
  assert.equal(await activeResearch.getAttribute('href'), '/macro/energy/');
  assert.equal(await activeResearch.getAttribute('aria-current'), 'page');
  assert.equal(await page.locator('#appSidebar a[href="/macro/agriculture/"]').count(), 0);
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), 'auto');

  const researchShortcuts = [
    ['Energy Intelligence', '/macro/energy/'],
    ['Global Macro & Liquidity', '/macro/global/'],
    ['Integration Setup', '/data-health/integrations/'],
  ];
  const sidebar = page.locator('#appSidebar');
  for (const collapsed of [true, false]) {
    const toggleName = collapsed ? 'Collapse navigation' : 'Expand navigation';
    await page.getByRole('button', { name: toggleName, exact: true }).click();
    for (const [name, path] of researchShortcuts) {
      for (const method of ['mouse', 'keyboard']) {
        const link = sidebar.getByRole('link', { name, exact: true });
        assert.equal(await link.count(), 1, name);
        assert.ok(await link.isVisible(), name);
        assert.equal(await link.locator('.os-nav-child-symbol').isVisible(), collapsed, name);
        assert.equal(await link.locator('.os-nav-label').isVisible(), !collapsed, name);
        assert.equal(await link.getAttribute('href'), path);
        if (method === 'mouse') await link.click();
        else {
          await link.focus();
          assert.ok(await link.evaluate(el => el === document.activeElement), name);
          await link.press('Enter', { timeout: 5000 });
        }
        await page.waitForURL(site + path);
        const current = sidebar.locator('[aria-current="page"]');
        assert.equal(await current.count(), 1, path);
        assert.equal(await current.getAttribute('href'), path);
        assert.ok(await current.isVisible(), path);
        await page.waitForFunction(() => {
          const link = document.querySelector('#appSidebar .os-nav-child[aria-current="page"]');
          return link && getComputedStyle(link).backgroundColor === 'rgb(48, 79, 64)';
        });
        await page.goto(site + '/');
      }
    }
  }

  await page.goto(site + '/academy/crosswalk/');
  assert.equal(await page.locator('#appSidebar [aria-current]').getAttribute('aria-current'), 'location');
  assert.equal(await page.locator('#appSidebar [aria-current]').getAttribute('href'), '/academy/');

  await page.goto(site + '/charts/?market=nq&comparison=nq&interval=15');
  const charts = page.locator('#public-chart-controls');
  const market = charts.locator('select[name="market"]');
  const comparison = charts.locator('select[name="comparison"]');
  const comparisonChart = page.locator('[data-chart-slot]').nth(1);
  assert.equal(await comparison.inputValue(), '');
  assert.equal(await comparison.locator('option[value="nq"]').evaluate(option => option.disabled), true);
  assert.equal(await comparisonChart.isVisible(), false);
  await comparison.selectOption('es');
  assert.equal(await comparisonChart.isVisible(), true);
  await market.selectOption('es');
  assert.equal(await comparison.inputValue(), '');
  assert.equal(await comparisonChart.isVisible(), false);
  await page.goBack();
  assert.equal(await comparison.inputValue(), 'es');
  assert.equal(await comparisonChart.isVisible(), true);

  const widgetPage = await fixturePage({ viewport: { width: 320, height: 844 } });
  const unavailableChart = await fixturePage({ viewport: { width: 320, height: 844 } });
  await unavailableChart.route('**/assets/private-candles.mjs', route => route.abort());
  const chartLocation = site + '/charts/?market=es&interval=60';
  await unavailableChart.goto(chartLocation);
  await unavailableChart.locator('[data-enable-private-chart]').press('Enter');
  await unavailableChart.getByRole('status').getByText(/Private chart unavailable/).waitFor();
  const reloadChart = unavailableChart.getByRole('button', {name:'Reload chart workspace'});
  await unavailableChart.unroute('**/assets/private-candles.mjs');
  await Promise.all([unavailableChart.waitForEvent('load'), reloadChart.press('Enter')]);
  assert.equal(unavailableChart.url(), chartLocation);
  assert.equal(await unavailableChart.locator('#public-chart-controls [name=market]').inputValue(),'es');
  await unavailableChart.close();
  const requests = [];
  const vendor = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
  await widgetPage.route(vendor, route => {
    requests.push(route.request().url());
    return route.fulfill({ contentType: 'application/javascript', body:
      '(() => { const widget = document.currentScript.parentElement.querySelector(".tradingview-widget-container__widget");' +
      'const frame = document.createElement("iframe"); frame.src = "about:blank"; widget.append(frame); })();'
    });
  });
  await widgetPage.goto(site + '/charts/?market=nq&comparison=es&interval=60');
  const previewButton = widgetPage.getByRole('button', {name:'Load previews'});
  await previewButton.waitFor();
  assert.equal(requests.length,0);
  await previewButton.click();
  const frames = widgetPage.locator('[data-chart-mount] iframe');
  await frames.nth(1).waitFor();
  assert.equal(await frames.count(),2);
  assert.match(await frames.first().getAttribute('title'),/TradingView/);
  assert.equal(await widgetPage.locator('.tradingview-widget-copyright a').count(),2);
  const config = () => widgetPage.locator('[data-chart-mount] script').first().evaluate(node => JSON.parse(node.textContent));
  assert.equal((await config()).interval,'60');
  const themeButton = widgetPage.locator('#osThemeToggle');
  const themeBefore = (await config()).theme;
  await themeButton.click();
  await widgetPage.waitForFunction(prior => {
    const script = document.querySelector('[data-chart-mount] script');
    return script && JSON.parse(script.textContent).theme !== prior;
  },themeBefore);
  assert.ok(await widgetPage.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
  await widgetPage.locator('#public-chart-controls [name=market]').selectOption('dx');
  assert.equal(await widgetPage.locator('[data-chart-mount] script').count(),0);
  await widgetPage.locator('#public-chart-controls [name=comparison]').selectOption('');
  assert.equal(await previewButton.isEnabled(), false);
  assert.match(await widgetPage.locator('#public-chart-status').textContent(), /No hosted preview for these selections/);
  assert.equal(await widgetPage.locator('[data-chart-mount] script').count(),0);
  assert.match(await widgetPage.getByRole('link',{name:'Open chart on TradingView'}).getAttribute('href'),/ICEUS%3ADX1/);
  await widgetPage.goto(site + '/charts/?market=6e');
  const previewStatus = widgetPage.locator('#public-chart-status');
  const chartControls = widgetPage.locator('#public-chart-controls');
  const comparisonSelect = chartControls.locator('[name=comparison]');
  const directLinks = widgetPage.getByRole('link', { name: 'Open chart on TradingView' });
  assert.equal(await previewButton.isDisabled(), true);
  assert.match(await previewStatus.textContent(), /No hosted preview/);
  assert.match(await widgetPage.locator('[data-chart-mount]').first().textContent(), /Hosted preview unavailable/);
  assert.equal(new URL(widgetPage.url()).pathname, '/charts/');
  assert.match(await directLinks.getAttribute('href'), /CME%3A6E1/);
  const requestsBeforeSelection = requests.length;
  await comparisonSelect.selectOption('nq');
  assert.equal(await previewButton.isEnabled(), true);
  assert.match(await previewStatus.textContent(), /Load previews/);
  await comparisonSelect.selectOption('');
  assert.equal(await previewButton.isDisabled(), true);
  await widgetPage.goBack();
  assert.equal(await comparisonSelect.inputValue(), 'nq');
  assert.equal(await previewButton.isEnabled(), true);
  assert.ok(await directLinks.isVisible());
  const comparisonLink = widgetPage.getByRole('link', { name: 'Open comparison on TradingView' });
  assert.match(await comparisonLink.getAttribute('href'), /CME_MINI%3ANQ1/);
  assert.equal(requests.length, requestsBeforeSelection);
  await previewButton.click();
  await frames.first().waitFor();
  assert.equal(await frames.count(), 1);
  assert.equal(await widgetPage.locator('[data-chart-slot]').first().locator('[data-chart-mount] iframe').count(), 0);
  await widgetPage.goBack();
  assert.equal(await comparisonSelect.inputValue(), '');
  assert.equal(await previewButton.isDisabled(), true);
  assert.match(await previewStatus.textContent(), /No hosted preview/);
  assert.equal(await frames.count(), 0);
  assert.match(await directLinks.getAttribute('href'), /CME%3A6E1/);
  const privatePanel = widgetPage.locator('#private-candles');
  const vendorRequests = [];
  widgetPage.on('request', request => {
    if (request.url().includes('lightweight-charts-5.0.9.mjs')) vendorRequests.push(request.url());
  });
  await widgetPage.reload();
  assert.equal(vendorRequests.length, 0);
  await privatePanel.getByRole('button', {name:'Enable private preview'}).click();
  const localCsv = privatePanel.getByLabel('Authorized CSV');
  await localCsv.waitFor();
  assert.equal(vendorRequests.length, 1);
  const quoteUnit = privatePanel.getByLabel('Quote unit');
  const loadCandles = privatePanel.getByRole('button', {name:'Load local candles'});
  const csvHeader = 'timestamp,open,high,low,close,signal,contract,expiry';
  const candleRows = Array.from({length:30}, (_, i) =>
    [new Date(Date.UTC(2026, 2, 2, 14, i)).toISOString(),100,101,99,100,'FLAT','ESH6','2026-03-20'].join(','));
  const upload = rows => localCsv.setInputFiles({
    name:'private.csv', mimeType:'text/csv', buffer:Buffer.from([csvHeader,...rows].join('\n'))
  });
  await upload(candleRows);
  await quoteUnit.fill('   ');
  await loadCandles.click();
  assert.ok(await quoteUnit.evaluate(input => input.validity.patternMismatch));
  assert.equal(await privatePanel.locator('canvas').count(), 0);
  await quoteUnit.fill('USD per index point');
  await loadCandles.click();
  await privatePanel.getByText(/ESH6 · USD per index point · 30 imported bars/).waitFor();
  await privatePanel.locator('canvas').first().waitFor();
  await privatePanel.getByLabel('Visible bars').selectOption('500');
  await widgetPage.setViewportSize({width:1280,height:900});
  await upload([candleRows[0],...candleRows]);
  await loadCandles.click();
  await privatePanel.getByText(/duplicate or out-of-order/).waitFor();
  assert.equal(await privatePanel.locator('canvas').count(),0);
  await widgetPage.close();

  await page.goto(site + '/charts/?market=gc');
  await page.getByRole('button',{name:'Load previews'}).click();
  await page.getByText('Preview unavailable. Open the direct TradingView link.').waitFor();
  assert.equal(await page.getByRole('link',{name:'Open chart on TradingView'}).isVisible(),true);

  const noScripts = await fixturePage({ javaScriptEnabled:false });
  await noScripts.goto(site + '/charts/');
  assert.match(await noScripts.getByRole('link',{name:'Open chart on TradingView'}).getAttribute('href'),/CME_MINI%3ANQ1/);
  await noScripts.close();

  const calendarPage = await fixturePage({ viewport: {width:390,height:844}, timezoneId:"UTC" });
  await calendarPage.route("**/assets/runtime-config.js", route => route.fulfill({
    contentType:"application/javascript",body:"window.FINANCE_OS_CONFIG={apiBase:location.origin};"
  }));
  await calendarPage.route("**/api/v1/events**", route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/bea")) return route.fulfill({status:503,json:{status:"unavailable"}});
    const rows = path.endsWith("/fomc") ? [{
      event_id:"date",title:"Fixture committee meeting",scheduled_date:"2099-11-02",scheduled_end_date:"2099-11-03",
      date_only:true,scheduled_timezone:"America/New_York",schedule_status:"tentative"
    }] : path === "/api/v1/events" ? [{
      event_id:"timed",title:"Fixture payroll release",scheduled_at_utc:"2099-11-06T13:30:00Z",
      scheduled_date:"2099-11-06",scheduled_timezone:"America/New_York",schedule_status:"scheduled"
    }] : [];
    return route.fulfill({json:{status:"fresh",events:rows}});
  });
  await calendarPage.goto(site + "/sessions/#calendar");
  await calendarPage.locator("#sessionsRange").selectOption("all");
  await calendarPage.getByText("Fixture payroll release").waitFor();
  assert.match(await calendarPage.locator("#sessionsFeedState").innerText(),/PARTIAL/);
  await calendarPage.locator("#sessionsPublisher").selectOption("FOMC");
  const meeting = calendarPage.locator(".sessions-event-card");
  assert.equal(await meeting.count(),1);
  assert.match(await meeting.innerText(),/date only/i);
  assert.match(await meeting.innerText(),/Tentative/);
  assert.doesNotMatch(await meeting.innerText(),/Asia\/Kolkata:/);
  await calendarPage.locator("#sessionsPublisher").selectOption("BLS");
  assert.match(await meeting.innerText(),/Asia\/Kolkata:/);
  assert.match(await meeting.innerText(),/America\/New_York:/);
  assert.equal(await calendarPage.locator("#windows").count(),1);
  await calendarPage.clock.install({ time: new Date("2026-11-28T01:30:00Z") });
  await calendarPage.reload();
  const asianRange = calendarPage.locator(".sessions-window-card").filter({ has: calendarPage.getByRole("heading", { name: "Asian Range", exact: true }) });
  await calendarPage.locator("#sessionsTimezone").selectOption("Asia/Kolkata");
  assert.match(await asianRange.innerText(), /06:30\s*[–-]\s*10:30/);
  assert.match(await asianRange.innerText(), /Active reference window/);
  assert.equal(await calendarPage.locator("#sessionsWindowDate").inputValue(), "2026-11-27");
  await calendarPage.clock.setSystemTime(new Date("2026-11-28T05:00:00Z"));
  await calendarPage.clock.runFor(30000);
  assert.equal(await calendarPage.locator("#sessionsWindowDate").inputValue(), "2026-11-28");
  assert.match(await asianRange.innerText(), /Upcoming reference window/);
  await calendarPage.locator("#sessionsWindowDate").fill("2026-11-25");
  await calendarPage.clock.runFor(30000);
  assert.equal(await calendarPage.locator("#sessionsWindowDate").inputValue(), "2026-11-25");
  assert.match(await asianRange.innerText(), /Reference date/);
  await calendarPage.close();

  const newsPage = await fixturePage({ viewport:{width:390,height:844} });
  await newsPage.route("**/assets/runtime-config.js", route => route.fulfill({
    contentType:"application/javascript",body:"window.FINANCE_OS_CONFIG={apiBase:location.origin};"
  }));
  let newsDiscoveryAvailable = false;
  await newsPage.route("**/api/v1/news**", route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/official")) return route.fulfill({json:{status:"stale",releases:[{
      title:"<markup> Fixture policy release",url:"https://www.federalreserve.gov/newsevents/pressreleases/monetary20990101a.htm",published_at:null
    },{
      title:"Duplicate Fed release",url:"https://www.federalreserve.gov/newsevents/pressreleases/monetary20990101a.htm?tracking=1"
    },{
      title:"Unrelated Fed page",url:"https://www.federalreserve.gov/aboutthefed.htm"
    },{
      title:"Dated policy release",url:"https://www.federalreserve.gov/newsevents/pressreleases/monetary20990102a.htm",published_at:"2026-11-27T15:00:00Z"
    }]}});
    if (newsDiscoveryAvailable) return route.fulfill({json:{status:"fresh",articles:[{
      title:"Fixture headline",publisher:"Fixture Publisher",url:"https://example.com/fixture"
    }]}});
    return route.fulfill({status:503,json:{error:{message:"Fixture discovery unavailable"}}});
  });
  await newsPage.goto(site + "/news/");
  const official = newsPage.locator("#official-releases");
  await official.getByRole("link",{name:"<markup> Fixture policy release"}).waitFor();
  assert.equal(await official.locator("markup").count(),0);
  assert.equal(await official.locator("#officialNewsList a").count(),2);
  assert.equal(await official.locator("time").getAttribute("datetime"),"2026-11-27T15:00:00.000Z");
  assert.match(await official.innerText(),/Publication time unavailable/);
  await newsPage.getByText(/Fixture discovery unavailable/).waitFor();
  newsDiscoveryAvailable = true;
  await newsPage.reload();
  await newsPage.getByRole('link', { name: 'Fixture headline' }).waitFor();
  const newsFilterNames = ['Contract family', 'Event type', 'Publisher', 'GDELT seen within'];
  for (const name of newsFilterNames) {
    const filter = newsPage.getByRole('combobox', { name, exact: true });
    assert.equal(await filter.count(), 1, name);
    assert.ok(await filter.isVisible(), name);
    const firstValue = await filter.inputValue();
    await filter.selectOption({ index: 1 });
    assert.notEqual(await filter.inputValue(), firstValue, name);
    assert.equal(await newsPage.getByRole('combobox', { name, exact: true }).count(), 1, name);
  }
  for (const width of [320, 360, 390]) {
    await newsPage.setViewportSize({ width, height: 844 });
    const fits = await newsPage.locator('.news-filters').evaluate(row => {
      const bounds = row.getBoundingClientRect();
      return row.scrollWidth <= row.clientWidth && bounds.left >= 0 &&
        bounds.right <= document.documentElement.clientWidth &&
        [...row.querySelectorAll('label, select')].every(element => {
          const box = element.getBoundingClientRect();
          return box.width > 0 && box.left >= bounds.left && box.right <= bounds.right + 1;
        });
    });
    assert.ok(fits, 'News filter labels and controls fit at ' + width + 'px');
  }
  await newsPage.close();

  const sources = await fixturePage({ viewport: { width: 320, height: 844 } });
  await sources.route('**/resources.json', route => route.fulfill({ json: { resources: [
    { name: 'Fixture Exchange', category: 'Exchange', url: 'https://example.com/exchange' },
    { name: 'Fixture Regulator', category: 'Regulator', url: 'https://example.com/regulator' },
  ] } }));
  await sources.goto(site + '/sources/');
  await sources.getByText('2 of 2 resources', { exact: true }).waitFor();
  const sourceSearch = sources.getByRole('searchbox', { name: 'Search sources', exact: true });
  const sourceCategory = sources.getByRole('combobox', { name: 'Category', exact: true });
  assert.ok(await sourceSearch.isVisible());
  assert.equal(await sourceCategory.inputValue(), '');
  await sourceSearch.focus();
  await sources.keyboard.type('Fixture');
  await sources.keyboard.press('Tab');
  assert.ok(await sourceCategory.evaluate(element => element === document.activeElement));
  await sources.keyboard.press('End');
  await sources.getByText('1 of 2 resources', { exact: true }).waitFor();
  assert.equal(await sourceCategory.inputValue(), 'Regulator');
  assert.ok(await sources.getByRole('heading', { name: 'Fixture Regulator' }).isVisible());
  await sources.keyboard.press('Shift+Tab');
  assert.ok(await sourceSearch.evaluate(element => element === document.activeElement));
  await sources.keyboard.type(' missing');
  await sources.getByText('No matching resources.', { exact: true }).waitFor();
  assert.equal(await sourceCategory.inputValue(), 'Regulator');
  await sources.close();

  const energy = await fixturePage({ viewport:{width:390,height:844} });
  await energy.route("**/assets/runtime-config.js", route => route.fulfill({
    contentType:"application/javascript",body:"window.FINANCE_OS_CONFIG={apiBase:location.origin};"
  }));
  await energy.route("**/api/v1/economic/eia", route => route.fulfill({json:{status:"not-configured",records:[]}}));
  await energy.route("**/api/v1/events/eia", route => route.fulfill({json:{status:"fresh",events:[{
    scheduled_at_utc:"2099-12-24T16:00:00Z",timezone_basis:"publisher-holiday-exception",schedule_status:"scheduled"
  }]}}));
  await energy.goto(site + "/macro/energy/");
  await energy.getByText(/EIA API key is not configured/).waitFor();
  await energy.getByText(/Publisher holiday exception/).waitFor();
  assert.equal(await energy.locator("#energySeries article").count(),3);
  assert.match(await energy.locator("#energySeries").innerText(),/Billion cubic feet/);
  assert.ok(await energy.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
  await energy.close();

  const staticNavigation = await fixturePage({javaScriptEnabled:false, viewport:{width:320,height:844}});
  await staticNavigation.goto(site + '/macro/');
  assert.equal(await staticNavigation.locator('#sidebarToggle').isVisible(), false);
  await staticNavigation.getByRole('link', {name:'Browse public pages', exact:true}).click();
  await staticNavigation.locator('#public-search summary').click();
  const publicFallback = staticNavigation.getByRole('navigation', {name:'Browse public pages'});
  await publicFallback.getByRole('link', {name:'Integration Setup', exact:true}).click();
  assert.equal(new URL(staticNavigation.url()).pathname, '/data-health/integrations/');
  await staticNavigation.goBack();
  assert.equal(new URL(staticNavigation.url()).pathname, '/search/');
  const staticDirectory = staticNavigation.locator('#public-search details');
  if (await staticDirectory.getAttribute('open') === null) await staticDirectory.locator('summary').click();
  await publicFallback.getByRole('link', {name:'Global Macro & Liquidity', exact:true}).waitFor();
  await staticNavigation.goBack();
  assert.equal(new URL(staticNavigation.url()).pathname, '/macro/');
  await staticNavigation.getByRole('link', {name:'Browse public pages', exact:true}).waitFor();
  await staticNavigation.close();

  const staticEnergy = await fixturePage({javaScriptEnabled:false});
  await staticEnergy.goto(site + "/macro/energy/");
  assert.equal(await staticEnergy.getByRole("link",{name:"OPEC Monthly Oil Market Report"}).isVisible(),true);
  assert.equal(await staticEnergy.getByRole("link",{name:"EIA Weekly Petroleum Status Report"}).isVisible(),true);
  await staticEnergy.close();

  const globalMacro = await fixturePage({ viewport:{width:390,height:844} });
  await globalMacro.route("**/assets/runtime-config.js", route => route.fulfill({
    contentType:"application/javascript",body:"window.FINANCE_OS_CONFIG={apiBase:location.origin};"
  }));
  await globalMacro.route("**/api/v1/economic/world-bank", route => route.fulfill({json:{status:"fresh",records:[
    {series_id:"NY.GDP.MKTP.KD.ZG:IND",series_name:"Real GDP growth",observation_date:"2025-01-01",value:6,unit:"Annual percent"},
    {series_id:"NY.GDP.MKTP.KD.ZG:USA",series_name:"Real GDP growth",observation_date:"2024-01-01",value:2,unit:"Annual percent"}
  ]}}));
  await globalMacro.route("**/api/v1/economic/ecb", route => route.fulfill({json:{status:"fresh",records:[
    {series_id:"EXR:D.USD.EUR.SP00.A:0:0",observation_date:"2026-11-25",value:1.1234}
  ]}}));
  await globalMacro.goto(site + "/macro/global/");
  await globalMacro.getByText("India · 6 Annual percent").waitFor();
  assert.match(await globalMacro.locator("#globalWdi").innerText(),/United States · Unavailable/);
  await globalMacro.locator("#globalYear").selectOption("2024");
  await globalMacro.getByText("United States · 2 Annual percent").waitFor();
  assert.match(await globalMacro.locator("#globalWdi").innerText(),/India · Unavailable/);
  await globalMacro.getByText(/1\.1234 USD per EUR/).waitFor();
  assert.equal(await globalMacro.getByRole("link",{name:"6E Futures Charts"}).getAttribute("href"),"/charts/?market=6e");
  assert.ok(await globalMacro.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
  await globalMacro.close();

  async function checkTableContrast(tab, selector) {
    for (const theme of ['dark', 'light']) {
      const active = await tab.locator('body').evaluate((body, value) => body.classList.contains('os-' + value), theme);
      if (!active) await tab.locator('#osThemeToggle').click();
      await tab.waitForFunction(value => document.body.classList.contains('os-' + value), theme);
      const samples = await tab.locator(selector).evaluateAll(sampleTextContrast);
      assert.ok(samples.length, theme + ' ' + selector);
      for (const sample of samples) {
        assert.ok(sample.ratio >= 4.5, `${theme} ${selector}: ${sample.label} has contrast ${sample.ratio.toFixed(2)}:1`);
      }
    }
  }

  const voi = await fixturePage();
  await voi.route("**/assets/runtime-config.js", route => route.fulfill({
    contentType: "application/javascript", body: "window.FINANCE_OS_CONFIG={apiBase:location.origin};",
  }));
  await voi.route("**/api/v1/futures-observations?**", route => route.fulfill({ json: { observations: [] } }));
  const populated = (marketName, openInterest, dates = ['2026-11-17', '2026-11-24']) => ({
    status: 'fresh', source_url: 'https://example.com/cftc-fixture', retrievedAt: '2026-11-25T00:00:00Z',
    observations: dates.map((reportDate, index) => ({
      reportDate, marketName, openInterest: index === dates.length - 1 ? openInterest : 100,
    })),
  });
  let finishEmpty;
  const emptyResponse = new Promise(resolve => { finishEmpty = resolve; });
  await voi.route("**/api/v1/volume-open-interest?**", async route => {
    const params = new URL(route.request().url()).searchParams;
    const query = params.get('q');
    if (query === 'S&P 500') {
      await emptyResponse;
      return route.fulfill({ json: { status: 'fresh', observations: [] } });
    }
    if (query === 'GOLD') return route.fulfill({ json: populated('Gold fixture', 175) });
    if (query === 'CRUDE OIL') return route.fulfill({ json: populated('Crude fixture', 200, ['2026-11-24']) });
    const dates = params.get('variant') === 'combined' ? ['2026-11-10', '2026-11-24'] : undefined;
    return route.fulfill({ json: populated('Nasdaq fixture', 145, dates) });
  });
  await voi.goto(site + '/volume-open-interest/');
  await voi.locator('#voiLatest').getByText('145', { exact: true }).waitFor();
  assert.equal(await voi.locator('#voiChange').innerText(), '+45');
  await checkTableContrast(voi, '.cot-table th, #voiTable td, #exchangeObservationFilters button');
  assert.deepEqual(await voi.locator('#voiTable tr td:nth-child(3)').allTextContents(), ['+45', '—']);
  await voi.locator('#voiMarket').selectOption('es');
  assert.equal(await voi.locator('#voiStatus').innerText(), 'LOADING');
  assert.equal(await voi.locator('#voiRetrieved').innerText(), 'Retrieval pending');
  assert.doesNotMatch(await voi.locator('#voiSource').getAttribute('href'), /cftc-fixture/);
  assert.equal(await voi.locator('#voiLatest').innerText(), '—');
  await checkTableContrast(voi, '#voiTable td');
  finishEmpty();
  await voi.locator('#voiTable').getByText('No open-interest observations for this selection.').waitFor();
  assert.equal(await voi.locator('#voiLatest').innerText(), '—');
  assert.equal(await voi.locator('#voiChange').innerText(), '—');
  assert.equal(await voi.locator('#voiChange').getAttribute('class'), 'metric-value');
  assert.equal(await voi.locator('#voiAsOf').innerText(), 'No report date available');
  assert.equal(await voi.locator('#voiRange').innerText(), '0 report observations');
  await checkTableContrast(voi, '#voiTable td, #exchangeObservationRows td');
  await voi.locator('#voiMarket').selectOption('gc');
  await voi.locator('#voiLatest').getByText('175', { exact: true }).waitFor();
  assert.equal(await voi.locator('#voiChange').innerText(), '+75');
  assert.equal(await voi.locator('#voiAsOf').innerText(), 'Report date 2026-11-24');
  assert.equal(await voi.locator('#voiRange').innerText(), '2 report observations');
  assert.match(await voi.locator('#voiTable').innerText(), /Gold fixture/);
  await voi.locator('#voiVariant').selectOption('combined');
  await voi.locator('#voiMarket').selectOption('nq');
  await voi.locator('#voiTable').getByText('2026-11-10', { exact: true }).waitFor();
  assert.equal(await voi.locator('#voiLatest').innerText(), '145');
  assert.equal(await voi.locator('#voiChange').innerText(), '—');
  assert.deepEqual(await voi.locator('#voiTable tr td:first-child').allTextContents(), ['2026-11-24', '2026-11-10']);
  assert.deepEqual(await voi.locator('#voiTable tr td:nth-child(3)').allTextContents(), ['—', '—']);
  assert.equal(await voi.locator('#voiChart .oi-bar-col').count(), 2);

  await voi.locator('#voiMarket').selectOption('cl');
  await voi.locator('#voiTable').getByText('Crude fixture', { exact: true }).waitFor();
  assert.equal(await voi.locator('#voiLatest').innerText(), '200');
  assert.equal(await voi.locator('#voiChange').innerText(), '—');
  assert.deepEqual(await voi.locator('#voiTable tr td:nth-child(3)').allTextContents(), ['—']);
  assert.equal(await voi.locator('#voiChart .oi-bar-col').count(), 1);
  await voi.close();

  const positioning = await fixturePage({ viewport:{width:390,height:844} });
  await positioning.route("**/assets/runtime-config.js", route => route.fulfill({
    contentType:"application/javascript",body:"window.FINANCE_OS_CONFIG={apiBase:location.origin};"
  }));
  await positioning.route("**/api/v1/cot?*",route=>{
    const query=new URL(route.request().url()).searchParams;
    assert.equal(query.get("contract_market_code"),"A123");
    return route.fulfill({json:{status:"fresh",report_family:query.get("report"),report_variant:query.get("variant"),normalizedRows:[{
      reportFamily:query.get("report"),reportVariant:query.get("variant"),contractMarketCode:"A123",
      marketName:"Fixture market",traderCategory:"Leveraged Funds",net:10,netChange:2,
      reportDate:"2026-11-13",positionDate:"2026-11-13",priorReportDate:"2026-11-10",
      netPercentile:{value:50,count:3,from:"2026-10-27",to:"2026-11-13"}
    }]}});
  });
  await positioning.goto(site + "/research/positioning/");
  await checkTableContrast(positioning, '.cot-table th, #cotRows td');
  await positioning.locator("#cotSearchMode").selectOption("code");
  await positioning.locator("#cotSearch").fill("A123");
  await positioning.getByRole("button",{name:"Search CFTC market"}).click();
  await positioning.getByText("n=3 · 2026-10-27 → 2026-11-13").waitFor();
  await positioning.locator("#cotMarket").selectOption("A123");
  await positioning.locator("#cotCategory").selectOption("Leveraged Funds");
  await positioning.locator("#cotChart svg").waitFor();
  await checkTableContrast(positioning, '#cotRows td');
  assert.ok(await positioning.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
  await positioning.close();

  await page.goto(site + '/ict-lab/learn/c17/');
  const worked = page.locator('[data-ifvg-worked]');
  const saveDecision = page.getByRole('button', { name: 'Save decision and reveal chart' });
  assert.equal(await worked.isVisible(), false);
  await page.locator('[data-ifvg-practice] select[name="decision"]').selectOption('Wait');
  await page.getByLabel('Short invalidation price').fill('20012');
  await page.evaluate(() => {
    window.originalStorageSet = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new Error('Fixture storage error'); };
  });
  await saveDecision.click();
  assert.equal(await worked.isVisible(), false);
  await page.evaluate(() => { Storage.prototype.setItem = window.originalStorageSet; });
  await saveDecision.click();
  await page.getByRole('heading', { name: 'After saving your decision' }).waitFor();
  assert.equal(await worked.isVisible(), true);

  for (const [width, path] of [[320, '/ict-futures/'], [851, '/status/'], [1120, '/ict-futures/']]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(site + path);
    assert.ok(await page.evaluate(() =>
      document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), path + ' at ' + width);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(site + '/');
  const toggle = page.getByRole('button', { name: 'Open navigation' });
  await toggle.focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement.closest('#appSidebar')?.id), 'appSidebar');
  assert.equal(await page.locator('.os-main-column').evaluate(node => node.inert), true);
  await page.keyboard.press('Shift+Tab');
  assert.equal(await page.evaluate(() => document.activeElement.closest('[role="dialog"]')?.id), 'appSidebar');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'sidebarToggle');
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  assert.equal(await page.locator('.os-main-column').evaluate(node => node.inert), false);
  await toggle.press('Enter');
  await page.getByRole('dialog').getByRole('button', { name: 'Close navigation', exact: true }).click();
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  await page.goto(site + '/');
  await page.keyboard.press('Tab');
  await page.getByRole('link', { name: 'Skip to content' }).press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'content');
  await page.getByRole('searchbox', { name: 'Search markets, lessons and tools' }).fill('FVG');
  await page.getByRole('search', { name: 'Global search' }).getByRole('button', { name: 'Search' }).click();
  assert.equal(new URL(page.url()).searchParams.get('q'), 'FVG');
  await page.waitForURL(url => url.pathname === '/search/');
  for (const value of ['NQ', 'FVG', 'IFVG', 'MSS', 'COT']) {
    const query = page.getByRole('searchbox', { name: 'Search the site' });
    await query.fill(value);
    await query.press('Enter');
    assert.ok(await page.locator('[data-results] a').count(), value);
  }
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  assert.equal(new URL(page.url()).searchParams.has('q'), false);
  await page.goBack();
  assert.equal(await page.getByRole('searchbox', { name: 'Search the site' }).inputValue(), 'COT');
  for (const [query, path] of [
    ['C17', '/academy/learn/c17/'],
    ['P01', '/academy/playbooks/p01/'],
    ['C01', '/academy/learn/c01/'],
    ['13', '/academy/practice/13/'],
  ]) {
    await page.goto(site + '/search/?q=' + query);
    assert.equal(await page.locator('[data-results] a[href="' + path + '"]').count(), 1, query);
    assert.equal(await page.locator('[data-results] a[href^="/ict-lab/"]').count(), 0, query);
  }
  for (const [query, path, category] of [
    ['Videos', '/academy/videos/', 'Academy videos'],
    ['Podcasts', '/academy/podcasts/', 'Academy podcasts'],
    ['Mentors', '/academy/mentors/', 'Academy mentors'],
    ['g3oDYq4P9ZE', '/academy/videos/g3oDYq4P9ZE/', 'Academy video'],
    ['Liquidity and futures execution', '/academy/podcasts/8OX-mcSHWhg/', 'Academy podcast'],
    ['TTrades', '/academy/mentors/m01/', 'Academy mentor'],
  ]) {
    await page.goto(site + '/search/?q=' + encodeURIComponent(query));
    const hit = page.locator('[data-results] a[href="' + path + '"]');
    await hit.waitFor({ state: 'visible' });
    assert.equal(await hit.count(), 1, query);
    assert.ok((await hit.locator('..').textContent()).endsWith(' · ' + category), query);
    await hit.click();
    await page.waitForURL(site + path);
    assert.ok(await page.locator('main h1').isVisible(), query);
  }
  await page.goto(site + '/search/?q=BSL');
  assert.equal(await page.locator('[data-results] a[href="/academy/learn/c01/"]').count(), 1);
  assert.equal(await page.locator('[data-results] a[href="/ict-futures/academy/bsl.html"]').count(), 0);
  await page.goto(site + '/search/?q=Inversion&category=concept');
  const publicCategory = page.getByLabel('Category', {exact:true});
  await page.locator('[data-results] mark').first().waitFor();
  assert.equal(await publicCategory.inputValue(),'concept');
  await publicCategory.selectOption('report');
  await page.getByText(/No results/).waitFor();
  await page.goBack();
  assert.equal(await publicCategory.inputValue(),'concept');
  await page.reload();
  assert.equal(await publicCategory.inputValue(),'concept');
  const lessonPath = '/ict-futures/academy/ifvg-reversal-model.html';
  for (const query of ['Inversion FVG (IFVG) Reversal Model', '  iNvErSiOn FvG (iFvG) rEvErSaL mOdEl  ']) {
    await page.goto(site + '/search/?category=lesson&q=' + encodeURIComponent(query));
    const result = page.locator(`[data-results] a[href="${lessonPath}"]`);
    await result.waitFor();
    assert.equal(await result.count(), 1);
    await result.click();
    await page.waitForURL(site + lessonPath);
    assert.match(await page.locator('main h1').innerText(), /Reversal Model/i);
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    assert.equal(new URL(canonical).pathname, lessonPath);
    assert.equal(await page.locator('meta[property="og:url"]').getAttribute('content'), canonical);
  }

  await page.goto(site + '/search/?q=qa17-nonexistent-lesson-zxq');
  await page.getByText('No results. Try a symbol, a lesson ID or a different category.').waitFor();
  const emptyResults = page.locator('[data-results]');
  assert.equal(await emptyResults.locator('section a').count(), 0);
  await emptyResults.getByRole('heading', {name:'Quick navigation', exact:true}).waitFor();
  assert.ok(await emptyResults.getByRole('link', {name:'ICT Academy', exact:true}).isVisible());

  const reportPath = '/research/reports/#report-fomc';
  for (const method of ['mouse', 'keyboard']) {
    await page.goto(site + '/search/?category=report&q=FOMC');
    const result = page.locator(`[data-results] a[href="${reportPath}"]`);
    if (method === 'mouse') await result.click();
    else await result.press('Enter');
    await page.waitForURL(site + reportPath);
    await page.reload();
    assert.equal(page.url(), site + reportPath);
    const target = page.locator('#report-fomc');
    await target.waitFor();
    assert.match(await target.innerText(), /FOMC statements and minutes/i);
  }
  console.log('Verified equivalent lesson queries, empty search recovery, and mouse and keyboard navigation to a report fragment.');

  const palettePage = await fixturePage({viewport:{width:320,height:844}});
  let paletteRequests = 0;
  let releasePalette;
  let paletteIntercepted;
  const firstPaletteRequest = new Promise(resolve => { paletteIntercepted = resolve; });
  const delayedPalette = new Promise(resolve => { releasePalette = resolve; });
  await palettePage.route('**/data/public-search.json', async route => {
    paletteRequests++;
    if (paletteRequests === 1) { paletteIntercepted(); await delayedPalette; await route.abort().catch(()=>{}); return; }
    if (paletteRequests === 2) { await route.fulfill({status:503}); return; }
    await route.continue();
  });
  const paletteOrigin = '/academy/learn/c01/';
  await palettePage.goto(site + paletteOrigin);
  assert.equal(paletteRequests,0);
  const shellSearch = palettePage.locator('.os-global-search');
  await shellSearch.focus();
  await palettePage.keyboard.press('Control+k');
  const palette = palettePage.getByRole('dialog',{name:'Search the site'});
  await palette.getByText('Loading public search…').waitFor();
  await firstPaletteRequest;
  await palettePage.waitForFunction(() => document.activeElement.name === 'q');
  await palettePage.keyboard.press('Escape');
  await palette.waitFor({state:'detached'});
  assert.ok(await shellSearch.evaluate(node=>node===document.activeElement));
  const nextPaletteControl = palettePage.locator('#osThemeToggle');
  const previousPaletteTheme = await nextPaletteControl.getAttribute('aria-pressed');
  await palettePage.keyboard.press('Tab');
  assert.ok(await nextPaletteControl.evaluate(node => node === document.activeElement));
  await palettePage.keyboard.press('Enter');
  assert.notEqual(await nextPaletteControl.getAttribute('aria-pressed'), previousPaletteTheme);
  await shellSearch.focus();
  releasePalette();
  await palettePage.keyboard.press('Meta+k');
  await palette.getByText(/Search is unavailable/).waitFor();
  const retrySearch = palette.getByRole('button',{name:'Retry search'});
  const paletteInput = palette.getByRole('searchbox',{name:'Search public content'});
  await retrySearch.press('Enter');
  assert.ok(await paletteInput.evaluate(node => node === document.activeElement));
  await palette.getByRole('heading',{name:'Quick navigation'}).waitFor();
  assert.ok(await paletteInput.evaluate(node => node === document.activeElement));
  const paletteClose = palette.getByRole('button', {name:'Close', exact:true});
  const fullSearch = palette.getByRole('link', {name:'Open full search'});
  await fullSearch.focus();
  await palettePage.keyboard.press('Tab');
  assert.ok(await paletteClose.evaluate(node=>node===document.activeElement));
  await palettePage.keyboard.press('Shift+Tab');
  assert.ok(await fullSearch.evaluate(node=>node===document.activeElement));
  await palettePage.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  assert.ok(await palette.evaluate(node=>node.scrollWidth<=node.clientWidth+1));
  assert.ok(await paletteInput.evaluate(node => node.getBoundingClientRect().right <= node.closest("label").getBoundingClientRect().right + 1), "Zoomed search stays inside its label");
  await palettePage.evaluate(() => { document.documentElement.style.removeProperty('font-size'); });
  const paletteCategory = palette.getByLabel('Category');
  await paletteCategory.selectOption('concept');
  await paletteInput.fill('Inversion');
  await palette.locator('mark').first().waitFor();
  await paletteInput.press('ArrowDown');
  const paletteDestination = await palettePage.evaluate(() => document.activeElement.getAttribute('href'));
  assert.match(paletteDestination,/^\/academy\/learn\//);
  assert.notEqual(paletteDestination, paletteOrigin);
  assert.ok(await palettePage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
    document.querySelector('.os-command-palette').scrollWidth<=document.querySelector('.os-command-palette').clientWidth+1));
  await palettePage.keyboard.press('Enter');
  await palettePage.waitForURL(site+paletteDestination);
  await palettePage.goBack();
  await palettePage.waitForURL(site + paletteOrigin);
  await palettePage.setViewportSize({width:1440,height:900});
  await palettePage.evaluate(() => {
    localStorage.setItem('ictfos.journal.v1',JSON.stringify([{title:'Private fixture title'}]));
    localStorage.removeItem('finance-os-supabase-session-v1');
  });
  await palettePage.keyboard.press('Control+k');
  await paletteInput.fill('Private fixture title');
  await palette.getByText(/No results/).waitFor();
  assert.equal(await palette.getByRole('link',{name:'Private fixture title'}).count(),0);
  await palettePage.keyboard.press('Escape');
  await palettePage.keyboard.press('Control+k');
  assert.equal(await palette.getByRole('searchbox',{name:'Search public content'}).inputValue(),'');
  await palettePage.close();

  await page.goto(site + '/search/');
  await page.locator('#public-search summary').click();
  const directory = page.getByRole('navigation', { name: 'Browse public pages' });
  const directoryLinks = await directory.getByRole('link').evaluateAll(links => links.map(link => link.href));
  assert.equal(new Set(directoryLinks).size, directoryLinks.length);
  assert.equal(await directory.getByRole('link', { name: 'Futures Desk', exact: true }).getAttribute('href'), '/futures-intelligence/');
  assert.equal(await directory.getByRole('link', { name: 'Markets', exact: true }).getAttribute('href'), '/markets/');

  await page.goto(site + '/academy/');
  assert.ok(await page.locator('main a[href="/academy/learn/c17/"]').first().isVisible());
  assert.equal(await page.locator('main .academy-progress-summary, main .academy-tutorial-card').count(), 0);
  assert.equal(await page.locator('.ict-academy a[href^="/ict-futures/academy/"]').count(), 0);
  for (const section of ['playbooks', 'practice', 'podcasts', 'mentors', 'videos']) {
    const path = '/academy/' + section + '/';
    const entry = page.getByRole('navigation', { name: 'ICT Academy sections' }).locator('a[href="' + path + '"]');
    assert.equal(await entry.count(), 1);
    await entry.click();
    assert.equal(new URL(page.url()).pathname, path);
    await page.locator('main .page-hero h1').waitFor({state:'visible', timeout:10000});
    assert.equal(await page.getByRole('navigation', { name: 'ICT Academy sections' })
      .locator('[aria-current="page"]').getAttribute('href'), path);
    await page.goBack();
  }
  await page.goto(site + '/academy/learn/');
  await page.locator('main a[href="/academy/learn/c17/"]').first().click();
  await page.getByRole('button', { name: 'Save decision and reveal chart' }).waitFor();
  assert.equal(await page.locator('[data-ifvg-worked]').isVisible(), false);
  assert.equal(await page.getByRole('navigation', { name: 'ICT Academy sections' })
    .locator('[aria-current="location"]').getAttribute('href'), '/academy/learn/');

  await page.goto(site + '/ict-lab/');
  const labViews = ['learn', 'playbooks', 'practice', 'podcasts', 'mentors'];
  for (const view of labViews) {
    const destination = '/ict-lab/' + view + '/';
    const entry = page.locator('main a[href="' + destination + '"]');
    assert.equal(await entry.count(), 1);
    await entry.click();
    assert.equal(new URL(page.url()).pathname, destination);
    assert.equal(await page.getByRole('navigation', { name: 'ICT Lab sections' })
      .locator('[aria-current="page"]').getAttribute('href'), destination);
    await page.goBack();
  }

  await page.goto(site + '/ict-lab/?view=learn&id=C34&q=weekly+open');
  await page.waitForURL(url => url.pathname === '/ict-lab/learn/c34/');
  assert.equal(new URL(page.url()).searchParams.get('q'), 'weekly open');

  await page.goto(site + '/ict-lab/learn/');
  const firstPath = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'First ICT workflow' }) });
  await firstPath.getByRole('link', { name: 'Liquidity', exact: true }).focus();
  await page.keyboard.press('Enter');
  await page.waitForURL(site + '/ict-lab/learn/c01/');
  assert.equal(await page.getByRole('link', { name: 'Practice next' }).count(), 1);
  await page.goBack();
  await page.getByRole('link', { name: 'Browse the complete resource index' }).click();
  await page.waitForURL(site + '/academy/videos/');
  assert.ok(await page.getByRole('heading', { name: 'Predecessor tutorial placements' }).isVisible());
  await page.goBack();
  const labSearch = page.locator('[data-ict-search]');
  const labQuery = labSearch.getByRole('searchbox');
  for (const alias of ['FVG', 'IFVG', 'MSS', 'BSL', 'CBDR']) {
    await labQuery.fill(alias);
    await labQuery.press('Enter');
    assert.equal(new URL(page.url()).searchParams.get('q'), alias);
    assert.match(await page.locator('[data-ict-search-status]').innerText(), /matching items/);
  }
  await page.goBack();
  assert.equal(await labQuery.inputValue(), 'BSL');
  await page.goForward();
  assert.equal(await labQuery.inputValue(), 'CBDR');

  const staticPage = await fixturePage({ javaScriptEnabled: false });
  for (const path of ['/ict-lab/learn/c34/', '/ict-lab/playbooks/p10/', '/ict-lab/practice/16/']) {
    const response = await staticPage.goto(site + path);
    assert.equal(response.status(), 200, path);
    assert.ok(await staticPage.getByRole('heading', { level: 1 }).isVisible(), path);
    assert.ok(await staticPage.locator('[data-ict-view] p').count(), path);
  }
  await page.goto(site + '/ict-lab/learn/');
  const category = page.getByLabel('Learning resources');
  await category.selectOption('extension');
  assert.ok(await page.getByRole('heading', { name: 'Academy extensions' }).isVisible());
  await category.selectOption('original');
  assert.ok(await page.getByRole('heading', { name: 'Original ICT lectures' }).isVisible());
  await page.goBack();
  assert.equal(await category.inputValue(), 'extension');
  await page.goForward();
  assert.equal(await category.inputValue(), 'original');
  await page.goto(site + '/ict-lab/playbooks/?format=academy');
  assert.ok(await page.getByRole('heading', { name: 'Academy model variants' }).isVisible());
  assert.equal(await page.locator('#charter-lectures').isVisible(), false);
  await page.goto(site + '/ict-lab/video-evidence/#academy-video-gaps');
  assert.equal(await page.locator('#academy-video-gaps article').count(), 31);
  await page.goto(site + '/ict-lab/mentors/m06/');
  const channel = page.getByRole('link', { name: 'Visit YouTube channel' });
  await channel.focus();
  assert.equal(await channel.getAttribute('href'), 'https://www.youtube.com/@Zeussy');
  assert.ok(await page.getByRole('heading', { name: 'Best for this topic' }).isVisible());
  await page.goto(site + '/ict-lab/playbooks/#charter-lectures');
  assert.equal(await page.locator('#charter-lectures article').count(), 13);
  const perf = await fixturePage({ viewport: { width: 390, height: 844 }, isMobile: true, deviceScaleFactor: 2 });
  const cdp = await perf.context().newCDPSession(perf);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 93750,
  });
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await perf.addInitScript(() => {
    window.labVitals = { lcpMs: null, cls: 0, firstShift: null, lastShift: null, sessionShift: 0 };
    new PerformanceObserver(list => {
      const entries = list.getEntries();
      if (entries.length) window.labVitals.lcpMs = entries.at(-1).startTime;
    }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver(list => {
      const vitals = window.labVitals;
      for (const entry of list.getEntries()) {
        if (entry.hadRecentInput) continue;
        if (vitals.lastShift === null || entry.startTime - vitals.lastShift >= 1000 ||
            entry.startTime - vitals.firstShift >= 5000) {
          vitals.firstShift = entry.startTime;
          vitals.sessionShift = 0;
        }
        vitals.lastShift = entry.startTime;
        vitals.sessionShift += entry.value;
        vitals.cls = Math.max(vitals.cls, vitals.sessionShift);
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });
  const labResults = [];
  const repeated = new Set(['/', '/charts/', '/account/', '/ict-futures/academy/ifvg.html']);
  for (const [name, path] of [...cases, ['account', '/account/'], ['ifvg-lesson', '/ict-futures/academy/ifvg.html']]) {
    const samples = repeated.has(path) ? ['cold', 'repeat-1', 'repeat-2'] : ['cold'];
    for (const sample of samples) {
      await cdp.send('Network.setCacheDisabled', {cacheDisabled:sample === 'cold'});
      if (sample === 'cold') await perf.goto(site + path, {waitUntil:'load'});
      else await perf.reload({waitUntil:'load'});
      await perf.waitForFunction(() => window.labVitals.lcpMs !== null);
      await perf.waitForLoadState('networkidle');
      const {lcpMs, cls, requests} = await perf.evaluate(() => ({
        ...window.labVitals, requests:performance.getEntriesByType('resource').length,
      }));
      labResults.push({name, path, sample, lcpMs:Math.round(lcpMs), cls, requests,
        lcpTargetMet:lcpMs <= 2500, clsTargetMet:cls <= 0.1});
    }
  }
  await writeFile(join(output, 'mobile-performance.json'), JSON.stringify({
    setup: 'Chromium local static build, 390px, 4x CPU slowdown, 150ms latency, 1.6Mbps down, third-party requests blocked',
    field: {sampleWindow:null, p75LcpMs:null, p75InpMs:null, p75Cls:null},
    results: labResults,
  }, null, 2) + '\n');
  console.log('Mobile lab metrics:', JSON.stringify(labResults));
  await perf.close();
  await page.setViewportSize({ width: 360, height: 900 });
  await page.goto(site + '/academy/');
  const lessonLink = page.locator('.ict-group .ict-card > ol > li > a').first();
  await lessonLink.waitFor();
  assert.ok(await lessonLink.evaluate(el => el.getBoundingClientRect().height >= 44 &&
    el.scrollWidth <= el.clientWidth + 1), 'Mobile lesson links should be full, tappable rows');
  await page.goto(site + '/academy/learn/c17/');
  const resource = page.locator('.ict-resource-card').first();
  await resource.waitFor({ state: 'visible' });
  assert.ok((await resource.locator('.ict-resource-title').innerText()).trim());
  assert.ok((await resource.locator('.ict-resource-meta').innerText()).trim());
  const externalWatch = resource.locator('a[href^="https://www.youtube.com/watch"]');
  const watchUrl = new URL(await externalWatch.getAttribute('href'));
  const localDetails = resource.getByRole('link', { name: /^View Academy details/ });
  const detailsPath = '/academy/videos/' + watchUrl.searchParams.get('v') + '/';
  assert.equal(await localDetails.getAttribute('href'), detailsPath);
  await resource.getByText('Source details', { exact: true }).press('Enter');
  assert.equal(await resource.locator('details').evaluate(node => node.open), true);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <=
    document.documentElement.clientWidth + 1));
  await localDetails.press('Enter');
  await page.waitForURL(site + detailsPath);
  assert.ok(await page.getByRole('link', { name: 'Watch on YouTube', exact: true }).isVisible());
  await page.goto(site + '/academy/videos/#watch-library');
  const resourceClass = page.getByLabel('Source class');
  const evidenceStatus = page.getByLabel('Evidence status');
  await resourceClass.selectOption('original');
  await evidenceStatus.selectOption('metadata-observed');
  const visibleResources = page.locator('[data-ict-item]:visible');
  assert.ok(await visibleResources.count());
  assert.equal(await page.locator('[data-ict-item]:visible:not([data-category="original"])').count(), 0);
  await page.reload();
  assert.equal(await resourceClass.inputValue(), 'original');
  assert.equal(await evidenceStatus.inputValue(), 'metadata-observed');
  await page.goBack();
  assert.equal(await evidenceStatus.inputValue(), '');
  await staticPage.goto(site + '/academy/videos/');
  assert.ok(await staticPage.getByRole('navigation', { name: 'Resource sections' }).isVisible());
  assert.ok(await staticPage.locator('[data-ict-item]').count() >= 127);
  await page.goto(site + '/ict-lab/resources/?q=opening#watch-library');
  await page.waitForURL(site + '/academy/videos/?q=opening#watch-library');
  await page.goto(site + '/ict-lab/practice/');
  assert.match(await page.locator('[data-ict-practice-progress]').innerText(), /this browser/);
  for (const path of ['/ict-lab/learn/c17/', '/ict-lab/learn/c45/', '/ict-lab/playbooks/p01/']) {
    await page.goto(site + path);
    assert.ok(await page.getByRole('navigation', { name: 'Breadcrumb' }).isVisible());
    assert.equal(await page.getByRole('link', { name: 'Practice next', exact: true }).count(), 1);
  }
  const research = await fixturePage();
  let newsResponseStatus = 200;
  await research.route('**/assets/runtime-config.js', route => route.fulfill({
    contentType: 'application/javascript',
    body: 'window.FINANCE_OS_CONFIG = {apiBase: location.origin};',
  }));
  const secAccession = '0000320193-26-000001';
  const secUrl = 'https://www.sec.gov/Archives/edgar/data/320193/000032019326000001/report.htm';
  const secFilingDate = '2026-10-30';
  const snapshotTime = Date.now();
  let secRecord;
  const secEnv = {
    ALLOWED_ORIGINS: site,
    SEC_EDGAR_ENABLED: '1',
    SEC_EDGAR_CONTACT: 'ops@fixture.test',
    SNAPSHOTS: {
      get: async () => secRecord,
      put: async (_key, value) => { secRecord = JSON.parse(value); },
    },
  };
  const refreshSecFixture = (recent) => {
    secRecord = undefined;
    return refreshSecFilings(secEnv, snapshotTime, async () => recent
      ? Response.json({ cik: '320193', filings: { recent } })
      : new Response(null, { status: 503 }));
  };
  await research.route('**/api/v1/sec/filings?cik=0000320193', async route => {
    const response = await worker.fetch(new Request(route.request().url(), {
      headers: { Origin: site },
    }), secEnv, {});
    await route.fulfill({
      status: response.status,
      headers: Object.fromEntries(response.headers),
      body: await response.text(),
    });
  });
  await research.goto(site + '/research/reports/');
  const publisher = research.locator('#reportPublisher');
  const publisherViewport = research.viewportSize();
  for (const width of [320, 360, 390]) {
    await research.setViewportSize({ width, height: 900 });
    await publisher.selectOption('Commodity Futures Trading Commission');
    const bounds = await publisher.evaluate(element => {
      const select = element.getBoundingClientRect();
      const section = element.closest('section').getBoundingClientRect();
      return { selectRight: select.right, sectionRight: section.right, viewport: innerWidth };
    });
    assert.ok(bounds.selectRight <= Math.min(bounds.sectionRight, bounds.viewport),
      'Reports Publisher filter is clipped at ' + width + 'px');
    assert.deepEqual(await research.locator('[data-report-publisher]:visible').evaluateAll(cards =>
      cards.map(card => card.dataset.reportPublisher)), ['Commodity Futures Trading Commission']);
  }
  await publisher.selectOption('');
  await research.setViewportSize(publisherViewport);

  const publisherCard = research.locator('#report-fomc');
  const publisherHeading = publisherCard.getByRole('heading');
  const originalPublisherHeading = await publisherHeading.textContent();
  const sourceLink = publisherCard.getByRole('link', { name: 'Open official source' });
  const originalResearchViewport = research.viewportSize();
  await publisherHeading.evaluate((heading, name) => { heading.textContent = name; },
    'International Futures Clearing and Settlement Authority ' + 'SyntheticExchangeDivision'.repeat(5));
  for (const width of [390, 1440]) {
    await research.setViewportSize({ width, height: 900 });
    await sourceLink.press('Tab');
    await research.keyboard.press('Shift+Tab');
    assert.ok(await sourceLink.evaluate(element => element.matches(':focus-visible')));
    assert.ok(await publisherCard.evaluate(card => card.scrollWidth <= card.clientWidth + 1),
      'Reports publisher card overflows at ' + width + 'px');
  }
  await publisherHeading.evaluate((heading, name) => { heading.textContent = name; }, originalPublisherHeading);
  await research.setViewportSize(originalResearchViewport);

  const secPanel = research.getByRole('region', { name: 'Apple Inc. filings' });
  assert.ok(await research.getByText(/approved Apple pilot covers filing metadata only/).isVisible());
  const secButton = secPanel.getByRole('button', { name: 'Load Apple filings' });
  const filing = secPanel.getByRole('link', { name: '10-K · ' + secAccession, exact: true });
  const fallback = secPanel.getByRole('link', { name: 'Apple filings on SEC EDGAR' });
  const secRecent = {
    accessionNumber: [secAccession, secAccession], form: ['10-K', '10-K'],
    filingDate: [secFilingDate, secFilingDate], primaryDocument: ['report.htm', 'report.htm'],
  };
  for (const reportDate of ['2026-09-26', undefined]) {
    const recent = reportDate ? { ...secRecent, reportDate: [reportDate, reportDate] } : secRecent;
    await refreshSecFixture(recent);
    await secButton.click();
    const expectedRow = '10-K · ' + secAccession + ' · Filed ' + secFilingDate
      + ' · Report date ' + (reportDate ?? 'not supplied');
    await secPanel.getByText(expectedRow, { exact: true }).waitFor();
    assert.equal(await filing.count(), 1);
    assert.equal(await filing.getAttribute('href'), secUrl);
    if (!reportDate) await secPanel.screenshot({ path: join(output, 'reports-edgar-no-report-date.png') });
  }
  const afterUnavailable = async message => {
    await secButton.click();
    await secPanel.getByText(message).waitFor();
    assert.equal(await filing.count(), 0);
    assert.ok(await secButton.isEnabled());
    assert.ok(await fallback.isVisible());
    assert.equal(await fallback.getAttribute('href'), 'https://www.sec.gov/edgar/browse/?CIK=320193');
  };
  await refreshSecFixture(null);
  await afterUnavailable(/snapshot is unavailable/);
  await secPanel.screenshot({ path: join(output, 'reports-edgar-fallback.png') });
  await refreshSecFixture(secRecent);
  await secButton.click();
  await filing.waitFor();
  assert.equal(await filing.getAttribute('href'), secUrl);
  secEnv.SEC_EDGAR_ENABLED = '0';
  await afterUnavailable(/pilot is disabled/);
  secEnv.SEC_EDGAR_ENABLED = '1';
  await refreshSecFixture({ accessionNumber: [] });
  await afterUnavailable(/No filings are available/);
  await research.route('**/api/v1/news?*', route => route.fulfill({
    status: newsResponseStatus,
    headers: { 'access-control-allow-origin': '*' },
    json: newsResponseStatus === 200 ? {
      status: 'fresh', retrieved_at: '2026-11-22T08:00:00Z',
      articles: [{ title: 'Fixture news', canonical_url: 'https://example.com/news' }],
    } : { error: { message: 'Fixture provider unavailable' } },
  }));
  await research.goto(site + '/news/');
  await research.getByRole('link', { name: 'Fixture news' }).waitFor();
  for (const [code, state] of [[403, 'denied'], [429, 'limited'], [503, 'unavailable']]) {
    newsResponseStatus = code;
    await research.locator('#newsInstrument').dispatchEvent('change');
    await research.locator('#newsState[data-provider-state="' + state + '"]').waitFor();
    assert.ok(await research.getByRole('link', { name: 'Fixture news' }).isVisible());
    assert.match(await research.locator('#newsState').innerText(), /last successful snapshot/);
  }
  const context = await (await research.request.get(site + '/data/market-context.json')).json();
  assert.equal(context.schemaVersion, 1);
  assert.equal(context.families.nq.series, 'continuous');
  assert.equal(context.families.nq.delaySeconds, null);
  for (const route of ['/futures-intelligence/', '/markets/', '/contract-specs/']) {
    await research.goto(site + route);
    await research.getByText(context.families.nq.summary, { exact: true }).first().waitFor();
  }
  await research.route(site + '/health', route => route.fulfill({ json: {
    ok: true, version: '2.2.0', storageConfigured: true, databaseConfigured: false,
  } }));
  const registry = providerRegistry([]);
  const candidateIds = ['binance-usdm', 'bybit-linear', 'okx-swap'];
  for (const id of candidateIds) {
    const candidate = registry.sources.find(source => source.id === id);
    assert.equal(candidate.decision, 'reference-only');
    assert.ok(Object.values(candidate.grants).every(grant => grant === null));
    assert.ok(!registry.interfaces.some(network => network.providerId === id));
  }
  await research.route(site + '/api/v1/providers', route => route.fulfill({json:{providers:[], registry}}));
  const deploymentSha = 'a'.repeat(40);
  await research.route(site + '/route-manifest.json', route => route.fulfill({json:{sourceCommit:deploymentSha}}));
  await research.goto(site + '/ict-futures/academy/fvg.html');
  const shortcut = research.locator('#appSidebar .os-automation-link');
  if (!await shortcut.isVisible()) await research.locator('#sidebarToggle').click();
  await shortcut.click();
  await research.waitForURL(site + '/data-health/#researchAutomation');
  await research.locator('#researchAutomation').getByText('2 · Optional AI draft', {exact:true}).waitFor();
  await research.getByText('Frontend revision: ' + deploymentSha, {exact:true}).waitFor();
  for (const id of candidateIds) {
    const card = research.locator('#provider-' + id);
    await card.getByText(/Hold · public display/).waitFor();
    await card.getByText(/Endpoint quota, reset and history unverified/).waitFor();
  }
  await research.getByRole('heading', { name: 'Gateway responding' }).waitFor();
  await research.waitForFunction(() => document.getElementById('automationGateway')?.textContent === 'Responding');
  assert.equal(await research.locator('#automationExport').isEnabled(), true);
  assert.ok(await research.locator('#automationCoverage').innerText());
  await research.locator('.os-run-history summary').click();
  const runs = research.locator('#automationRuns li');
  assert.equal(await runs.count(), 1);
  assert.match(await runs.first().innerText(), /Check 1 .*IST/);
  await research.locator('#automationRun').click();
  await research.waitForFunction(() => document.querySelectorAll('#automationRuns li').length === 2);
  assert.match(await runs.first().innerText(), /Check 2 .*IST/);
  await research.emulateMedia({media:'print', reducedMotion:'reduce'});
  assert.equal(await research.locator('#appSidebar').isVisible(), false);
  assert.equal(await research.locator('#automationRun').isVisible(), false);
  assert.equal(await runs.first().isVisible(), true);
  await research.emulateMedia({media:'screen', reducedMotion:'reduce'});
  assert.equal(await research.locator('#automationRun').evaluate(el => getComputedStyle(el).transitionDuration), '0s');

  await research.locator('#automationAutoCheck').check();
  assert.match(await research.locator('#automationMonitorState').innerText(), /each 15 minutes/);
  await research.locator('#automationAutoCheck').uncheck();
  assert.match(await research.locator('#automationMonitorState').innerText(), /^Off/);
  const n8nTemplate = await (await research.request.get(site + '/assets/finance-health-n8n.json')).json();
  assert.equal(n8nTemplate.active, false);
  assert.equal(n8nTemplate.nodes.find(node => node.name.startsWith('Optional AI draft')).disabled, true);
  for (const theme of ['light','dark']) {
    await research.evaluate(theme => localStorage.setItem('fios.theme.preference.v1', theme), theme);
    await research.reload({waitUntil:'domcontentloaded'});
    await research.waitForFunction(theme => document.body.classList.contains('os-' + theme), theme);
    for (const width of [390, 1440]) {
      await research.setViewportSize({width,height:900});
      const colors = await research.evaluate(() => ({
        background: getComputedStyle(document.body).backgroundColor,
        sidebar: getComputedStyle(document.querySelector('#appSidebar')).backgroundColor,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
      }));
      assert.equal(colors.background, theme === 'dark' ? 'rgb(16, 34, 27)' : 'rgb(244, 246, 243)');
      assert.equal(colors.sidebar, 'rgb(23, 45, 38)');
      assert.ok(colors.overflow <= 1, 'Research automation page fits viewport');
    }
  }
  await research.waitForFunction(() => document.getElementById('automationGateway')?.textContent === 'Responding');

  const providerFact = research.locator('#healthGrid .health-meta').first();
  await providerFact.waitFor();
  assert.equal(await providerFact.evaluate(row => getComputedStyle(row).display), 'grid');
  assert.ok(await providerFact.evaluate(row => row.scrollWidth <= row.clientWidth + 1),
    'A provider fact must fit inside the dataset card');
  assert.match(await research.locator('#healthLatency').innerText(),
    /Worker version: 2\.2\.0\. Snapshot KV: configured\. Database ingestion: not configured/);
  await research.route('**/api/v1/providers?view=setup', route => route.fulfill({json:{schemaVersion:1,providers:[
    {id:'bls',status:'anonymous'}, {id:'bea',status:'missing'},
    {id:'eia',status:'rejected'}, {id:'fred',status:'reference-only'}
  ]}}));
  await research.goto(site + '/data-health/integrations/');
  await research.locator('[data-setup-provider="bea"]').getByText('Key missing from this Worker.').waitFor();
  await research.locator('[data-setup-provider="eia"]').getByText(/rejected the credential/).waitFor();
  await research.locator('[data-setup-provider="fred"]').getByText(/Reference only/).waitFor();
  await research.getByText(/no payment card requirement and no automatic billing/).waitFor();
  await research.route('**/api/v1/providers?view=setup', route => route.fulfill({
    json: { providers: [{ id: 'bea', status: 'configured' }] },
  }));
  await research.reload();
  await research.locator('[data-setup-provider="bea"]')
    .getByText('Gateway credential status unavailable.').waitFor();
  await research.close();

  const disabled = await fixturePage({viewport:{width:320,height:844}});
  await disabled.route('**/assets/runtime-config.js', route => route.fulfill({
    contentType: 'application/javascript',
    body: 'window.FINANCE_OS_CONFIG = {};',
  }));
  await disabled.route(site + '/route-manifest.json', route => route.fulfill({json:{sourceCommit:null}}));
  await disabled.goto(site + '/data-health/');
  await disabled.getByText('Frontend revision: not reported.', {exact:true}).waitFor();
  await disabled.getByRole('heading', {name:'Gateway not configured'}).waitFor();
  await disabled.goto(site + '/data-health/integrations/');
  await disabled.locator('[data-setup-provider="bls"]').getByText(/gateway is not configured/).waitFor();
  await disabled.getByRole('link', {name:/Cloudflare secret setup/}).waitFor();
  await disabled.getByRole('link', {name:'Review platform status and verification'}).press('Enter');
  await disabled.waitForURL(site + '/status/');
  for (const width of [320, 1440]) {
    await disabled.setViewportSize({width,height:844});
    assert.ok(await disabled.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await disabled.getByRole('region',{name:'Platform service status'}).waitFor();
  }
  await disabled.reload();
  await disabled.getByText(/A stale snapshot is retained data/).waitFor();
  await disabled.goBack();
  await disabled.locator('[data-setup-provider="bls"]').getByText(/gateway is not configured/).waitFor();
  await disabled.close();
  const offlineContext = await browser.newContext();
  await offlineContext.route('**/*', blockExternal);
  const offline = await offlineContext.newPage();
  const indexAlias = await offlineContext.request.get(site + '/index.html', { maxRedirects: 0 });
  assert.equal(indexAlias.status(), 308);
  assert.equal(indexAlias.headers().location, '/');
  await offline.goto(site + '/');
  const onlineHomeTitle = await offline.title();
  await offline.evaluate(() => navigator.serviceWorker.register('/sw.js'));
  await offline.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await offlineContext.route('**/rest/v1/lesson_progress', route => route.fulfill({
    headers:{'cache-control':'private, no-store'}, json:[{lesson_slug:'private-fixture'}],
  }));
  const privateResponse = await offline.evaluate(async () => {
    const response = await fetch('/rest/v1/lesson_progress', {
      cache:'no-store', headers:{authorization:'Bearer disposable-fixture'},
    });
    return response.json();
  });
  assert.equal(privateResponse[0].lesson_slug, 'private-fixture');
  const cachedPaths = await offline.evaluate(async () => {
    const keys = await caches.keys();
    const cache = await caches.open(keys.find(key => key.startsWith('fios-shell-')));
    return (await cache.keys()).map(request => new URL(request.url).pathname).sort();
  });
  assert.deepEqual(cachedPaths, [
    '/', '/academy/notes/', '/academy/settings/', '/assets/academy-dashboard.mjs',
    '/assets/academy-notebook-markdown.mjs', '/assets/academy-notebook.css', '/assets/academy-notebook.mjs',
    '/assets/academy-study-timer.mjs', '/assets/learning-backup-format.mjs', '/assets/learning-backup.css',
    '/assets/learning-backup.mjs', '/assets/learning-cloud.css', '/assets/learning-cloud.mjs',
    '/assets/learning-records.mjs', '/assets/site-shell.css', '/assets/site-shell.js',
    '/icon.svg', '/manifest.webmanifest', '/resources.json',
  ]);
  await offlineContext.setOffline(true);
  const offlineHome = await offline.reload();
  assert.equal(offlineHome.status(), 200);
  assert.equal(offlineHome.fromServiceWorker(), true);
  assert.equal(await offline.title(), onlineHomeTitle);
  assert.ok(await offline.locator('main h1').first().isVisible());
  await offlineContext.close();

  const contextForAccount = await browser.newContext({
    serviceWorkers: 'block', timezoneId: 'Asia/Kolkata', locale: 'en-US', reducedMotion: 'reduce',
  });
  await contextForAccount.route('**/*', blockExternal);
  const workspace = await contextForAccount.newPage();
  evidence.track(workspace, 'disposable-account');
  workspace.setDefaultTimeout(30000);
  await workspace.addInitScript(() => {
    const labels = [];
    window.accountChartLabels = labels;
    const original = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
      if (this.canvas.id === 'accountPnlChart') labels.push(text);
      return original.call(this, text, ...args);
    };
  });
  await workspace.route('**/assets/runtime-config.js', route => route.fulfill({
    contentType: 'application/javascript',
    body: `window.FINANCE_OS_CONFIG = { supabaseUrl: '${site}/__workspace-fixture', supabaseAnonKey: 'public-fixture' };`,
  }));
  await workspace.goto(site + '/account/');
  await workspace.getByRole('heading', { name: 'Sign in to your private workspace' }).waitFor();
  await assertNamedIcons(workspace, '#authForm');
  assert.equal(await workspace.locator('#authSubmit svg').getAttribute('width'), '18');
  const password = workspace.locator('#authPassword');
  assert.ok(await password.isVisible());
  await workspace.getByRole('button', { name: 'Reset password', exact: true }).focus();
  await workspace.keyboard.press('Enter');
  await workspace.getByRole('button', { name: 'Send reset email' }).waitFor();
  await assertNamedIcons(workspace, '#authForm');
  assert.match(await workspace.locator('#authSubmit use').getAttribute('href'), /#key-round$/);
  await password.waitFor({ state: 'hidden' });
  await workspace.getByRole('button', { name: 'Sign in', exact: true }).click();
  await password.waitFor({ state: 'visible' });
  for (const theme of ['dark', 'light']) {
    await workspace.evaluate(value => localStorage.setItem('fios.theme.preference.v1', value), theme);
    await workspace.reload();
    await workspace.waitForFunction(value => document.body.classList.contains('os-' + value), theme);
    await workspace.waitForFunction(expected => {
      const active = document.querySelector('.account-auth-tabs button.active');
      return active && getComputedStyle(active).backgroundColor===expected;
    }, theme === 'dark' ? 'rgb(36, 69, 54)' : 'rgb(230, 241, 233)');
  }
  const fixtureTradeId = 'a1dde6b6-1265-4111-9109-b6672f6a1fb3';
  const fixtureRevision = '2026-11-27T05:00:00.000Z';
  const importedTrades = new Map();
  const writes = [];
  let editedTrade;
  let chartWindowFixture = false;
  const windowedTrades = Array.from({ length: 91 }, (_, index) => ({
    id: 'chart-day-' + index,
    market_id: 'ESH6',
    side: 'long',
    fees: 0,
    net_pnl: index === 0 ? 10000 : 10,
    closed_at: new Date(Date.UTC(2026, 0, index + 1, 12)).toISOString(),
  }));
  await contextForAccount.route(url => url.pathname.startsWith('/__workspace-fixture/'), route => {
    const request = route.request();
    const pathname = new URL(request.url()).pathname;
    const headers = {
      'access-control-allow-origin': '*',
      'access-control-allow-headers': '*',
      'access-control-allow-methods': 'GET, POST, PATCH, OPTIONS',
    };
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (pathname.endsWith('/rest/v1/journal_trades')) {
      if (request.method() === 'PATCH') {
        const payload=request.postDataJSON();
        writes.push([new URL(request.url()).searchParams, payload]);
        if(writes.length===1)return route.fulfill({ headers, json: [] });
        editedTrade={id:fixtureTradeId,...payload};
        return route.fulfill({ headers, json: [editedTrade] });
      }
      if (request.method() === 'POST') {
        assert.equal(request.headers().prefer, 'resolution=ignore-duplicates,return=representation');
        const added = [];
        for (const trade of request.postDataJSON()) {
          if (importedTrades.has(trade.legacy_id)) continue;
          importedTrades.set(trade.legacy_id, trade);
          added.push(trade);
        }
        return route.fulfill({ headers, json: added });
      }
      if (chartWindowFixture) return route.fulfill({ headers, json: windowedTrades });
      return route.fulfill({ headers, json: [
        editedTrade || { id:fixtureTradeId, market_id:'ESH6', side:'short', expiry_date:'2027-03-19', quantity:1, fees:0, updated_at:fixtureRevision, closed_at:'2026-11-27T04:30:00Z', net_pnl:-40 },
        { id:'5d1eddc2-3320-42fd-a3be-ae4c23518972', market_id:'ESH6', side:'long', fees:0, closed_at:'2026-11-27T02:00:00+05:30', net_pnl:100 },
      ] });
    }
    return route.fulfill({ headers, json: pathname.endsWith('/auth/v1/user')
      ? { id: 'ef3cedd4-3377-4539-af29-2d39a716c759', email: 'fixture@example.invalid' } : [] });
  });
  const sessionKey = 'finance-os-supabase-session-v1';
  await workspace.evaluate(key => localStorage.setItem(key, JSON.stringify({
    access_token: 'workspace-fixture', refresh_token: 'workspace-fixture',
    expires_at: Math.floor(Date.now() / 1000) + 3600,
  })), sessionKey);
  await workspace.reload();
  await workspace.waitForFunction(() => document.querySelector('#tab-overview h3') || document.querySelector('#accountMessage.error'));
  assert.equal(await workspace.locator('#accountMessage.error').count(), 0,
    await workspace.locator('#accountMessage').first().textContent());
  await workspace.getByRole('heading', { name: 'Performance overview' }).waitFor();
  assert.equal(await workspace.locator('#identity').innerText(), 'Signed in');
  await assertNamedIcons(workspace, '.workspace-tabs');
  const accountTabState = async (tabId, action) => {
    const label = `${tabId} after ${action}`;
    const selected = workspace.locator(`[data-tab="${tabId}"][aria-current="true"]`);
    const panel = workspace.locator(`#tab-${tabId}`);
    await selected.waitFor();
    await panel.waitFor();
    assert.equal(await workspace.locator('.workspace-tab-panel:visible').count(), 1, label);
    assert.ok((await panel.innerText()).trim(), label + ' has no panel content');
    return {
      title: await workspace.title(),
      headings: await panel.getByRole('heading').allTextContents(),
    };
  };
  for (const tabId of ['journal','watchlists','research','alerts','account','overview']) {
    const destination = site + '/account/' + (tabId === 'overview' ? '' : '#' + tabId);
    await workspace.locator(`[data-tab="${tabId}"]`).click();
    assert.equal(workspace.url(), destination, tabId + ' click destination');
    const clicked = await accountTabState(tabId, 'click');
    await workspace.goto('about:blank');
    await workspace.goto(destination);
    assert.deepEqual(await accountTabState(tabId, 'direct entry'), clicked, destination);
    await workspace.reload();
    assert.equal(workspace.url(), destination, tabId + ' reload destination');
    assert.deepEqual(await accountTabState(tabId, 'reload'), clicked, destination);
  }
  console.log('Verified click, direct entry and reload for all six Account tabs.');
  await workspace.getByRole('heading', { name: 'Daily realised P&L (UTC)', exact: true }).waitFor();
  assert.ok(await workspace.getByRole('img', { name: 'Daily realised P and L grouped by UTC date' }).isVisible());
  assert.ok(await workspace.getByText(/Recent trade timestamps use your device timezone/).isVisible());
  const chartLabels = await workspace.evaluate(() => window.accountChartLabels);
  assert.deepEqual(chartLabels.slice(-7), ['100', '65', '30', '-5', '-40', '2026-11-26', '2026-11-27']);
  const recentCloses = await workspace.locator('#tab-overview .compact-row small').allTextContents();
  assert.equal(recentCloses.length, 2);
  assert.ok(recentCloses.every(value => value.includes('Nov 27, 2026')));
  const total = workspace.getByText('Net realised P&L', { exact: true }).locator('..').locator('strong');
  assert.equal(await total.innerText(), '$60.00');
  chartWindowFixture = true;
  await workspace.evaluate(() => { window.accountChartLabels.length = 0; });
  await workspace.locator('#syncNow').click();
  await workspace.waitForFunction(() => window.accountChartLabels.length >= 7);
  assert.deepEqual(await workspace.evaluate(() => window.accountChartLabels.slice(-7)),
    ['10', '8', '5', '3', '0', '2026-01-02', '2026-04-01']);
  assert.equal(await total.innerText(), '$10,900.00');
  chartWindowFixture = false;
  await workspace.locator('#syncNow').click();
  await workspace.waitForFunction(() => {
    const label = [...document.querySelectorAll('#tab-overview .workspace-metric span')]
      .find(node => node.textContent === 'Net realised P&L');
    return label?.nextElementSibling?.textContent === '$60.00';
  });
  await workspace.evaluate(async () => {
    const { openLearningRecords } = await import('/assets/learning-records.mjs');
    const { RESUME } = await import('/assets/academy-dashboard.mjs');
    const owner = await openLearningRecords('ef3cedd4-3377-4539-af29-2d39a716c759');
    const guest = await openLearningRecords('guest');
    try {
      await owner.save({id:RESUME,kind:'resume',revision:0,opId:crypto.randomUUID(),value:{id:'ifvg'}});
      await owner.save({id:crypto.randomUUID(),kind:'learning-note',revision:0,opId:crypto.randomUUID(),
        value:{title:'Private dashboard fixture note',body:'Owner-scoped'}});
      await guest.save({id:crypto.randomUUID(),kind:'learning-note',revision:0,opId:crypto.randomUUID(),
        value:{title:'Guest note must stay on the guest device view',body:'Guest-scoped'}});
    } finally { owner.close(); guest.close(); }
  });
  await workspace.reload();
  await workspace.getByText('Private dashboard fixture note',{exact:true}).waitFor();
  assert.equal(await workspace.getByText('Guest note must stay on the guest device view',{exact:true}).count(),0);
  const workspaceHome = workspace.locator('#tab-overview .account-home');
  const workspaceResume = workspaceHome.getByRole('link',{name:'Resume lesson',exact:true});
  assert.equal(await workspaceResume.getAttribute('href'),'/ict-futures/academy/ifvg.html');
  await workspace.setViewportSize({width:320,height:900});
  assert.ok(await workspace.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await workspaceHome.getByText('Choose and reorder dashboard sections').press('Enter');
  await workspaceHome.getByRole('button',{name:'Move up Recent lessons',exact:true}).press('Enter');
  await workspaceHome.getByText('Saved on this device.',{exact:true}).waitFor();
  assert.equal(await workspaceHome.locator('.account-home-widgets h3').first().textContent(),'Recent lessons');
  await workspaceHome.getByRole('link',{name:'Review bookmarks',exact:true}).press('Enter');
  await workspace.waitForURL(site+'/account/#watchlists/bookmarks');
  const privatePins = workspace.locator('#account-private-bookmarks');
  await privatePins.getByLabel('Destination type',{exact:true}).selectOption('trade');
  await privatePins.getByLabel('Destination',{exact:true}).selectOption('trade:'+fixtureTradeId);
  await privatePins.getByRole('button',{name:'Pin destination',exact:true}).press('Enter');
  await privatePins.getByRole('button',{name:'Remove pin ESH6',exact:true}).waitFor();
  await privatePins.getByText('Saved on this device.',{exact:true}).waitFor();
  await privatePins.getByRole('button',{name:'Pin destination',exact:true}).press('Enter');
  await privatePins.getByText('This destination is already pinned.',{exact:true}).waitFor();
  assert.equal(await privatePins.getByRole('button',{name:'Remove pin ESH6',exact:true}).count(),1);
  await privatePins.getByLabel('Destination type',{exact:true}).selectOption('concept');
  await privatePins.getByLabel('Destination',{exact:true}).selectOption('concept:c01');
  await privatePins.getByRole('button',{name:'Pin destination',exact:true}).press('Enter');
  await privatePins.locator('ol li').nth(1).getByRole('button',{name:/^Move up/}).press('Enter');
  await privatePins.getByText('Saved on this device.',{exact:true}).waitFor();
  assert.equal(await privatePins.locator('ol li a').first().getAttribute('href'),'/academy/learn/c01/');
  await workspace.reload();
  assert.equal(await privatePins.locator('ol li a').first().getAttribute('href'),'/academy/learn/c01/');
  await privatePins.getByRole('link',{name:'ESH6',exact:true}).press('Enter');
  await workspace.waitForURL(site+'/account/#journal/trade/'+fixtureTradeId);
  await workspace.getByRole('heading',{name:'Edit trade',exact:true}).waitFor();
  await workspace.goBack();
  await workspace.waitForURL(site+'/account/#watchlists/bookmarks');
  await privatePins.getByRole('button',{name:'Remove pin ESH6',exact:true}).press('Enter');
  await privatePins.getByRole('button',{name:'Remove pin ESH6',exact:true}).waitFor({state:'detached'});
  await privatePins.getByRole('button',{name:/^Remove pin /}).press('Enter');
  await privatePins.getByText('No private pins yet.',{exact:true}).waitFor();
  assert.equal(writes.length,0);
  await workspace.goto(site+'/account/');
  await workspace.getByRole('heading',{name:'Performance overview',exact:true}).waitFor();
  assert.equal(await workspaceHome.locator('.account-home-widgets h3').first().textContent(),'Recent lessons');
  await workspace.setViewportSize({width:1440,height:900});
  const tradeTable = workspace.getByRole('region', { name: 'Trade journal table' });
  await workspace.getByRole('button', { name: /Open journal/ }).click();
  await workspace.waitForURL(site + '/account/#journal');
  await tradeTable.waitFor();
  await workspace.goBack();
  await workspace.waitForURL(site + '/account/');
  await workspace.getByRole('heading', { name: 'Performance overview', exact: true }).waitFor();
  await workspace.goForward();
  await workspace.waitForURL(site + '/account/#journal');
  await tradeTable.waitFor();
  await workspace.getByRole('button', { name: 'Alerts', exact: true }).click();
  await workspace.waitForURL(site + '/account/#alerts');
  assert.ok(await workspace.locator('#tab-alerts').isVisible());
  await workspace.getByRole('button', { name: 'Trade journal', exact: true }).click();
  await workspace.waitForURL(site + '/account/#journal');
  await workspace.goBack();
  await workspace.waitForURL(site + '/account/#alerts');
  assert.ok(await workspace.locator('#tab-alerts').isVisible());
  await workspace.goForward();
  await tradeTable.waitFor();
  const journalCalendarSummary = workspace.getByText('Trade calendar (UTC)', { exact: true });
  await journalCalendarSummary.click();
  await workspace.locator('#journalCalendarMonth').waitFor();
  const originalJournalTheme = await workspace.locator('body').getAttribute('class');
  try {
    for (const theme of ['dark', 'light']) {
      await workspace.evaluate(async value => {
        document.body.classList.toggle('os-dark', value === 'dark');
        document.body.classList.toggle('os-light', value === 'light');
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      }, theme);
      const samples = await workspace.locator(
        '#tab-journal .workspace-card :is(label,.small-muted)').evaluateAll(sampleTextContrast);
      assert.ok(samples.some(sample => sample.label.startsWith('Realized P&L')));
      const headers = tradeTable.locator('thead th');
      await headers.first().waitFor({ state: 'visible' });
      const ledgerHeaders = await headers.evaluateAll(sampleTextContrast);
      assert.equal(ledgerHeaders.length, 9, 'Measure all visible journal ledger column headers');
      for (const sample of [...samples, ...ledgerHeaders]) {
        assert.ok(sample.ratio >= 4.5, `Journal ${theme} text "${sample.label}" contrast ${sample.ratio.toFixed(2)}`);
      }
    }
  } finally {
    await workspace.locator('body').evaluate((body, classes) => body.className = classes, originalJournalTheme);
    await journalCalendarSummary.click();
  }
  assert.equal(await tradeTable.getByRole('button', { name: 'Edit', exact: true }).first().locator('svg').getAttribute('width'), '16');
  assert.equal(await tradeTable.locator('td').first().evaluate(node => getComputedStyle(node).fontVariantNumeric), 'tabular-nums');
  await assertNamedIcons(workspace, '.workspace-table-wrap');
  const reflections = await contextForAccount.newPage();
  await reflections.route('**/assets/runtime-config.js', route => route.fulfill({
    contentType: 'application/javascript',
    body: `window.FINANCE_OS_CONFIG = { supabaseUrl: '${site}/__workspace-fixture', supabaseAnonKey: 'public-fixture' };`,
  }));
  const tradeRequests = [];
  reflections.on('request', request => {
    if (request.url().includes('/rest/v1/journal_trades')) tradeRequests.push(request.method());
  });
  await reflections.setViewportSize({ width: 320, height: 900 });
  await reflections.goto(site + '/academy/');
  await reflections.getByRole('link', { name: 'Learning journal', exact: true }).press('Enter');
  await reflections.waitForURL(site + '/academy/journal/');
  const newReflection = reflections.getByRole('button', { name: 'New reflection', exact: true });
  const reflectionText = reflections.getByLabel('What I learned', { exact: true });
  for (const [name, detail] of [['First session', 'Study note A'], ['Second session', 'Study note B']]) {
    await newReflection.press('Enter');
    await reflections.getByLabel('Study date', { exact: true }).fill('2026-11-27');
    await reflections.getByLabel('Learning session', { exact: true }).fill(name);
    await reflectionText.fill(detail);
    await reflections.getByRole('button', { name: 'Save reflection', exact: true }).press('Enter');
    await reflections.waitForFunction(() =>
      document.querySelector('[data-journal-save]').textContent === 'Saved on this device.');
    await reflections.getByRole('button', { name: 'Save reflection', exact: true }).press('Enter');
    assert.equal(await reflections.locator('[data-journal-save]').textContent(), 'Saved on this device.');
  }
  assert.ok(await reflections.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await reflections.setViewportSize({ width: 1440, height: 900 });
  await reflections.reload();
  await reflectionText.waitFor();
  assert.equal(await reflectionText.inputValue(), 'Study note B');
  await reflections.getByRole('button', { name: /First session/ }).press('Enter');
  assert.equal(await reflectionText.inputValue(), 'Study note A');
  await reflections.getByLabel('From date', { exact: true }).fill('2026-11-27');
  await reflections.getByLabel('To date', { exact: true }).fill('2026-11-27');
  assert.equal(await reflections.locator('[data-journal-list] li').count(), 2);
  assert.deepEqual(tradeRequests, []);
  await reflections.goBack();
  await reflections.waitForURL(site + '/academy/');
  await reflections.close();
  await workspace.reload();
  await workspace.waitForURL(site + '/account/#journal');
  await tradeTable.waitFor();
  await workspace.getByRole('button', { name: 'Overview', exact: true }).click();
  await workspace.waitForURL(site + '/account/');
  await workspace.getByRole('heading', { name: 'Performance overview' }).waitFor();
  assert.equal(await total.innerText(), '$60.00');
  await workspace.getByRole('button', { name: 'Trade journal', exact: true }).click();
  assert.equal(await tradeTable.getByRole('button', { name: 'Edit', exact: true }).count(), 2);
  for (const width of [320, 375, 390, 480, 768, 1024, 1280, 1440, 1920]) {
    await workspace.setViewportSize({ width, height: 900 });
    assert.ok(await workspace.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Account overflow at ' + width);
  }
  await workspace.setViewportSize({ width: 320, height: 900 });
  assert.ok(await tradeTable.evaluate(node => node.scrollWidth > node.clientWidth));
  const actions = workspace.locator('.workspace-top-actions');
  assert.ok(await actions.evaluate(node => new Set([...node.children].map(child => child.offsetTop)).size > 1));
  assert.ok(await workspace.locator('.workspace-tabs').evaluate(node => node.scrollWidth <= node.clientWidth));
  await tradeTable.getByRole('button', { name:'Edit', exact:true }).first().press('Enter');
  await workspace.waitForURL(site+'/account/#journal/trade/'+fixtureTradeId);
  const detail = workspace.getByRole('heading', { name:'Edit trade', exact:true });
  assert.ok(await detail.evaluate(node => node===document.activeElement));
  await workspace.locator('#tradeInvalidation').fill('Review input survives a stale revision');
  await workspace.getByText('Draft saved on this device.', { exact:true }).waitFor();
  await workspace.reload();
  await workspace.getByRole('button', {name:'Restore device draft for review'}).click();
  assert.equal(await workspace.locator('#tradeInvalidation').inputValue(), 'Review input survives a stale revision');
  await workspace.getByRole('button', {name:'Save changes',exact:true}).press('Enter');
  await workspace.getByText('This trade changed in another session.', {exact:false}).waitFor();
  assert.equal(await workspace.locator('#tradeInvalidation').inputValue(), 'Review input survives a stale revision');
  assert.equal(writes.length,1);
  assert.equal(writes[0][0].get('updated_at'),'eq.'+fixtureRevision);
  assert.equal(writes[0][0].get('user_id'),'eq.ef3cedd4-3377-4539-af29-2d39a716c759');
  assert.equal(writes[0][1].evidence.journalReview.invalidation,'Review input survives a stale revision');
  workspace.once('dialog', dialog => dialog.accept());
  await workspace.getByRole('button',{name:'Back to trade ledger'}).press('Enter');
  await workspace.waitForURL(site+'/account/#journal');
  await tradeTable.getByRole('button',{name:'Edit',exact:true}).first().press('Enter');
  await workspace.locator('#tradeClassification').selectOption('simulated');
  await workspace.locator('#tradeInstrument').fill('ES');
  await workspace.locator('#tradeEntry').fill('102');
  await workspace.locator('#tradeExit').fill('100');
  await workspace.locator('#tradeTickSize').fill('0.25');
  await workspace.locator('#tradeTickValue').fill('12.5');
  await workspace.locator('#tradePlannedRisk').fill('50');
  await workspace.locator('#tradeMistake').fill('Early entry');
  await workspace.locator('#tradeMonth').fill('2027-03');
  await workspace.getByRole('button',{name:'Save changes',exact:true}).press('Enter');
  await workspace.getByText('Trade saved to your private account.',{exact:true}).waitFor();
  assert.equal(editedTrade.net_pnl,100);
  assert.equal(editedTrade.r_multiple,2);
  assert.equal(editedTrade.evidence.journalReview.contractMonth,'2027-03');
  await workspace.locator('[data-journal-filter=classification]').selectOption('simulated');
  await workspace.locator('[data-journal-filter=instrument]').selectOption('ES');
  assert.equal(await tradeTable.getByRole('button',{name:'Edit',exact:true}).count(),1);
  assert.equal(await workspace.locator('#journalReview h4').count(),1);
  assert.match(await workspace.locator('#journalReview h4').innerText(),/simulated.*USD/);
  await workspace.getByText('Trade calendar (UTC)',{exact:true}).click();
  await workspace.getByRole('button',{name:'2026-11-27, 1 trade'}).press('Enter');
  assert.equal(await workspace.locator('[data-journal-filter=from]').inputValue(),'2026-11-27');
  assert.ok(await workspace.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await workspace.locator('[data-journal-filter=classification]').selectOption('');
  await workspace.locator('#journalPeriod').selectOption('');
  await workspace.getByRole('button',{name:'Account & sync'}).click();
  const importMarker = 'fios.p5.imported.ef3cedd4-3377-4539-af29-2d39a716c759';
  await workspace.evaluate(() => localStorage.setItem('ictfos.journal.v1', JSON.stringify([
    {id:'import-fixture', direction:'long', market:'MNQ', date:'2026-11-23'},
  ])));
  await workspace.locator('#importLocal').click();
  await workspace.locator('#importStatus').filter({hasText:/1 ICT journal trade/}).waitFor();
  await workspace.evaluate(marker => localStorage.removeItem(marker), importMarker);
  await workspace.locator('#importLocal').click();
  await workspace.locator('#importStatus').filter({hasText:/0 ICT journal trade/}).waitFor();
  assert.equal(importedTrades.size,1);
  await workspace.getByRole('button',{name:'Trade journal',exact:true}).click();
  const del = tradeTable.getByRole('button', { name: 'Delete', exact: true }).first();
  await del.press('Enter');
  const dialog = workspace.getByRole('dialog', { name: 'Delete trade' });
  await dialog.waitFor();
  const cancelDelete = dialog.getByRole('button', {name:'Cancel'});
  const confirmDelete = dialog.getByRole('button', {name:'Delete trade'});
  assert.ok(await cancelDelete.evaluate(node=>node===document.activeElement));
  await workspace.keyboard.press('Shift+Tab');
  assert.ok(await confirmDelete.evaluate(node=>node===document.activeElement));
  await workspace.keyboard.press('Tab');
  assert.ok(await cancelDelete.evaluate(node=>node===document.activeElement));
  await workspace.keyboard.press('Control+k');
  assert.equal(await workspace.getByRole('dialog',{name:'Search the site'}).count(),0);
  await workspace.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached' });
  assert.ok(await del.evaluate(node => document.activeElement === node));
  await workspace.locator('#tradeMarket').fill('NQH27');
  await workspace.locator('#tradeExpiry').fill('2027-03-19');
  const quantity = workspace.locator('#tradeQty');
  await workspace.locator('#tradeClassification').selectOption('simulated');
  for (const [id, value, message] of [
    ['tradeQty', '1.5', /whole number/],
    ['tradeQty', '9007199254740992', /whole number/],
    ['tradeTickSize', '0', /Tick size must be positive/],
    ['tradeTickValue', '-1', /Tick value must be positive/],
  ]) {
    const input = workspace.locator('#' + id);
    await input.fill(value);
    await workspace.getByRole('button', { name: 'Save cloud trade' }).press('Enter');
    assert.equal(await input.inputValue(), value);
    assert.equal(await input.getAttribute('aria-invalid'), 'true');
    assert.ok(await input.evaluate(node => document.activeElement === node));
    assert.match(await workspace.locator('#tradeFormError').innerText(), message);
    await input.fill('1');
  }
  await quantity.fill('-1');
  await workspace.getByRole('button', { name: 'Save cloud trade' }).press('Enter');
  assert.equal(await quantity.inputValue(), '-1');
  assert.equal(await quantity.getAttribute('aria-invalid'), 'true');
  assert.ok(await quantity.evaluate(node => document.activeElement === node));
  assert.match(await workspace.locator('#tradeFormError').innerText(), /Quantity must be positive/);
  await workspace.getByRole('button', { name: 'Sync now' }).click();
  assert.match(await workspace.locator('#syncStatus').innerText(), /Save or cancel your edits/);
  assert.equal(await workspace.locator('#tradeMarket').inputValue(), 'NQH27');
  const secondTab = await contextForAccount.newPage();
  await secondTab.goto(site + '/');
  await secondTab.evaluate(key => localStorage.removeItem(key), sessionKey);
  await workspace.getByText('Signed out in another tab.').waitFor();
  assert.equal(await workspace.locator('#tradeMarket').count(), 0);
  assert.equal(await workspace.getByText('Private dashboard fixture note',{exact:true}).count(),0);
  assert.equal(await workspace.locator('#account-private-bookmarks').count(),0);
  await contextForAccount.close();

  const strategy = await fixturePage();
  const strategyStatuses = [];
  await strategy.route('**/assets/runtime-config.js', route => route.fulfill({
    contentType: 'application/javascript',
    body: `window.FINANCE_OS_CONFIG = { supabaseUrl: '${site}/__strategy-fixture', supabaseAnonKey: 'fixture' };`,
  }));
  await strategy.addInitScript(() => {
    sessionStorage.setItem('finance-os-supabase-session-v1', JSON.stringify({
      access_token: 'strategy-fixture',
      user: { id: '11111111-1111-4111-8111-111111111111' },
    }));
  });
  await strategy.route(url => url.pathname.startsWith('/__strategy-fixture/'), async route => {
    const request = route.request();
    const table = new URL(request.url()).pathname.split('/').pop();
    if (table === 'strategy_backtests' && request.method() === 'POST') {
      return route.fulfill({ json: [{ id: 'fixture-run' }] });
    }
    if (table === 'strategy_backtests' && request.method() === 'PATCH') {
      const status = request.postDataJSON().cloud_sync_status;
      strategyStatuses.push(status);
      return route.fulfill({ status: status === 'complete' ? 500 : 204 });
    }
    return route.fulfill({ json: [] });
  });
  await strategy.goto(site + '/strategy-lab/');
  assert.equal(await strategy.locator('ul.strategy-help').evaluate(el => getComputedStyle(el).display), 'grid');
  assert.ok(await strategy.locator('p.strategy-help:has(a), p.strategy-help:has(code)').evaluateAll(rows =>
    rows.length > 0 && rows.every(el => getComputedStyle(el).display !== 'grid')),
  'Inline strategy references should stay in paragraph flow');
  const resultsShortcut = strategy.getByRole('link', { name: '3. Results', exact: true });
  const resultSection = strategy.getByRole('region', { name: 'Strategy results', exact: true });
  await resultsShortcut.press('Enter');
  await strategy.waitForURL(site + '/strategy-lab/#strategyResults');
  assert.ok(await resultSection.getByRole('heading', { name: 'Strategy results', level: 2 }).isVisible());
  assert.ok(await resultSection.getByRole('link', { name: /upload a valid signal CSV/ }).isVisible());
  assert.equal(await strategy.locator('#strategyResultsContent').isVisible(), false);
  assert.ok(await resultSection.evaluate(element => element === document.activeElement));

  const csv = ['timestamp,open,high,low,close,signal,contract,expiry'];
  for (let index = 0; index < 30; index++) {
    const time = new Date(Date.UTC(2026, 0, 1, 0, index)).toISOString();
    csv.push([time, 100, 101, 99, 100, index === 0 ? 'LONG' : 'FLAT', 'ESH6', '2026-03-20'].join(','));
  }
  const overLimitCsv = csv.map((row, index) => row + (index === 0 ? ',stop_ticks' : index === 1 ? ',100001' : ','));
  await strategy.locator('#strategyCsv').setInputFiles({
    name: 'over-limit-stop-override.csv', mimeType: 'text/csv', buffer: Buffer.from(overLimitCsv.join('\n')),
  });
  await strategy.getByText('Invalid stop_ticks at CSV row 2.', { exact: true }).waitFor();
  assert.ok(await strategy.locator('#runStrategy').isDisabled());
  await strategy.screenshot({ path: join(output, 'strategy-over-limit-stop-override.png') });
  await strategy.locator('#strategyCsv').setInputFiles({
    name: 'results-shortcut.csv', mimeType: 'text/csv', buffer: Buffer.from(csv.join('\n')),
  });
  for (const [id, value] of Object.entries({
    strategyName: 'Results fixture', marketSymbol: 'ESH6', timeframe: '1m',
    dataSource: 'Synthetic UI fixture', strategyCalendar: 'Synthetic UTC grid',
    datasetId: 'results-shortcut', downloadDate: '2026-01-01',
    signalSourceNotes: 'Synthetic signal known at bar close', strategyRightsReference: 'fixture',
    costSource: 'Synthetic costs', costAsOf: '2026-01-01', tickSize: '0.25',
    tickValue: '12.50', commissionPerSide: '0',
  })) {
    await strategy.locator('#' + id).fill(value);
  }
  await strategy.locator('#strategyResearchRights').check();
  await strategy.getByRole('button', { name: 'Run reproducible backtest' }).click();
  await resultSection.getByRole('heading', { name: 'Results fixture · ESH6' }).waitFor();
  assert.equal(await strategy.locator('#strategyResultsEmpty').isVisible(), false);
  await strategy.getByRole('link', { name: '4. History', exact: true }).click();
  await resultsShortcut.press('Enter');
  await strategy.waitForURL(site + '/strategy-lab/#strategyResults');
  assert.ok(await resultSection.getByRole('heading', { name: 'Out-of-sample holdout metrics' }).isVisible());
  assert.ok(await resultSection.evaluate(element => element === document.activeElement));
  await strategy.locator('#strategyPersistRights').check();
  await strategy.getByRole('button', { name: 'Run reproducible backtest' }).click();
  await strategy.getByText('Cloud sync failed: Backtest finalization HTTP 500.', { exact: true }).waitFor();
  assert.deepEqual(strategyStatuses, ['complete', 'partial']);
  const malformedCsv = csv.join('\n').replace(',100,101,99,100,', ',"10"0,101,99,100,');
  await strategy.locator('#strategyCsv').setInputFiles({
    name: 'malformed-price.csv', mimeType: 'text/csv', buffer: Buffer.from(malformedCsv),
  });
  await strategy.getByText('CSV row 2 has an invalid quoted field.', { exact: true }).waitFor();
  assert.ok(await strategy.locator('#runStrategy').isDisabled());
  assert.ok(await resultSection.getByRole('heading', { name: /Results fixture/ }).isVisible());
  await strategy.screenshot({ path: join(output, 'strategy-malformed-price-quoted-field.png') });
  await strategy.close();

  await page.goto(site + '/strategy-lab/');
  const advanced = page.getByText('Advanced settings and chronological holdout', { exact: true });
  await advanced.click();
  assert.ok(await page.getByLabel('In-sample allocation (%)').isVisible());
  await page.goto(site + '/risk/');
  assert.equal(await page.locator('.calc-grid > fieldset > legend').count(), 4);
  for (const [index, field] of ['contract', 'balance', 'stopTicks', 'commission'].entries()) {
    const group = page.locator('.calc-grid > fieldset').nth(index);
    assert.ok(await group.locator('#' + field).isVisible(), field + ' must stay in its sizing group');
  }
  assert.equal(await page.locator('#riskResult').getAttribute('aria-live'), 'polite');
  await page.locator('#contract').selectOption('nq');
  for (const [id, value] of Object.entries({
    balance: '10000', riskPct: '1', maxContracts: '20', dailyLossRemaining: '75',
    drawdownRemaining: '40', commission: '0', spreadTicks: '0', slippageTicks: '0',
    expiryDate: '2026-12-18', costSource: 'Synthetic UI fixture', costAsOf: '2026-11-27',
  })) {
    await page.locator('#' + id).fill(value);
  }
  const risk = page.locator('#riskResult');
  for (const [mode, contract, stop, target, tick] of [
    ['micro', 'MNQZ26', '20', '40', '$0.50'],
    ['standard', 'NQZ26', '2', '4', '$5.00'],
  ]) {
    await page.locator('#contractMode').selectOption(mode);
    await page.locator('#exactContract').fill(contract);
    await page.locator('#stopTicks').fill(stop);
    await page.locator('#targetTicks').fill(target);
    await page.locator('#calculateRisk').click();
    assert.equal(await risk.locator('.risk-error').count(), 0, mode);
    for (const [label, expected] of [
      ['Tick size / tick value', '0.25 / ' + tick],
      ['Gross stop risk / contract', '$10.00'],
      ['Contracts', '4'],
      ['Total modeled stop risk', '$40.00'],
      ['Estimated net target', '$80.00'],
    ]) {
      const metric = risk.getByText(label, { exact: true }).locator('..').locator('b');
      assert.equal(await metric.innerText(), expected, mode + ' ' + label);
    }
  }
  for (const [daily, drawdown, max, allowance, quantity, reason] of [
    ['75', '40', '20', '$40.00', '4', 'Binding limit: Maximum drawdown remaining.'],
    ['40', '75', '20', '$40.00', '4', 'Binding limit: Daily loss allowance.'],
    ['75', '40', '2', '$40.00', '2', 'Binding limit: Maximum contract cap.'],
    ['40', '40', '4', '$40.00', '4', 'Tied binding limits: Daily loss allowance, Maximum drawdown remaining.'],
    ['100', '100', '20', '$100.00', '10', 'Tied binding limits: Per-trade risk percentage, Daily loss allowance, Maximum drawdown remaining.'],
  ]) {
    await page.locator('#dailyLossRemaining').fill(daily);
    await page.locator('#drawdownRemaining').fill(drawdown);
    await page.locator('#maxContracts').fill(max);
    await page.locator('#calculateRisk').click();
    assert.ok(await risk.getByText(reason, { exact: false }).isVisible(), reason);
    for (const [label, expected] of [['Effective remaining allowance', allowance], ['Contracts', quantity]]) {
      assert.equal(await risk.getByText(label, { exact: true }).locator('..').locator('b').innerText(), expected);
    }
  }
  for (const missingField of ['tickSize', 'tickValue']) {
    const riskPage = await fixturePage();
    try {
      await riskPage.route('**/ict-futures/data/market-universe.json', async route => {
        const response = await route.fetch();
        const universe = await response.json();
        const market = universe.markets.find(item => item.id === 'nq');
        assert.ok(market, 'NQ standard profile fixture');
        delete market[missingField];
        await route.fulfill({ response, json: universe });
      });
      await riskPage.goto(site + '/risk/');
      await riskPage.locator('#contract').selectOption('nq');
      for (const [id, value] of Object.entries({
        exactContract: 'NQZ26', expiryDate: '2026-12-18', balance: '10000',
        riskPct: '1', maxContracts: '2', stopTicks: '4', targetTicks: '8',
        commission: '0', spreadTicks: '0', slippageTicks: '0',
        costSource: 'Synthetic UI fixture', costAsOf: '2026-11-27',
      })) {
        await riskPage.locator('#' + id).fill(value);
      }
      await riskPage.locator('#calculateRisk').click();
      const result = riskPage.locator('#riskResult');
      assert.equal(await result.locator('.result-grid').count(), 0, missingField);
      assert.match(await result.locator('.risk-error').innerText(), /tick (size|value)/i);
    } finally {
      await riskPage.close();
    }
  }
  await staticPage.close();
  console.log('Public UI passed at six widths in both themes, including keyboard drawer and homepage search.');
} finally {
  await browser.close();
}
