import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { runFrontendSmoke } from '../scripts/smoke_frontend.mjs';

const expectedSha = 'a'.repeat(40);
const auditRoutes = [
  '/', '/futures-intelligence/', '/charts/', '/macro/', '/sessions/', '/research/positioning/',
  '/research/reports/', '/news/', '/academy/', '/account/', '/data-health/',
  '/data-health/integrations/', '/status/', '/strategy-lab/',
];

const shellAssets = '<link rel="stylesheet" href="/assets/site-shell.css">' +
  '<script src="/assets/site-shell.js"></script><script src="/assets/runtime-config.js"></script>';
function shell(path) {
  const controller = path === '/' ? 'overview-dashboard' : path === '/futures-intelligence/' ? 'futures-intelligence' : null;
  return '<aside id="appSidebar"></aside>' + shellAssets +
    (controller ? '<script src="/assets/' + controller + '.js"></script>' : '');
}

function routingFixture(url) {
  if (url.pathname === '/__finance-os-smoke-missing__/') return new Response(null, { status: 404 });
  if (url.pathname === '/charts') {
    return new Response(null, { status: 308, headers: { location: '/charts/' + url.search } });
  }
}

function check({ canonicalMismatch, canonicalOrigin, missing, broken, expectedManifest, terminalCutover = false,
  missingAsset, wrongAssetType, emptyAsset, detachDeskScript, sourceCommit = expectedSha, manifestOverrides = {} } = {}) {
  return runFrontendSmoke({
    baseUrl: 'https://frontend.example',
    expectedSha,
    canonicalOrigin,
    expectedManifest,
    fetchImpl: async url => {
      const routing = routingFixture(url);
      if (routing) return routing;
      const path = url.pathname;
      if (path === '/route-manifest.json') {
        return Response.json({
          sourceCommit, terminalCutover,
          routes: Object.fromEntries(auditRoutes.filter(route => route !== missing).map(route => [route, {}])),
          ...manifestOverrides,
        });
      }
      if (path.startsWith('/assets/')) {
        const css = path.endsWith('.css');
        const type = path === wrongAssetType ? 'text/html' : css ? 'text/css' : 'text/javascript';
        return new Response(path === emptyAsset ? '' : css ? 'body {}' : '/* synthetic asset */', {
          status: path === missingAsset ? 404 : 200, headers: { 'content-type': type },
        });
      }
      const canonical = path === '/account/' ? '<meta name="robots" content="noindex,nofollow">'
        : `<link rel="canonical" href="${canonicalOrigin || url.origin}${path === canonicalMismatch ? '/wrong/' : path}">`;
      const html = detachDeskScript && path === '/futures-intelligence/'
        ? shell(path).replace('<script src="/assets/futures-intelligence.js"></script>',
          '<!-- <script src="/assets/futures-intelligence.js"></script> -->') : shell(path);
      return new Response(html + canonical, {
        status: path === broken ? 404 : 200,
        headers: { 'content-type': 'text/html', 'content-security-policy': "frame-src 'self'" },
      });
    },
  });
}

test('verifies all repository audit routes and records manifest coverage', async () => {
  const report = await check();
  assert.equal(report.ok, true);
  assert.equal(report.manifestRouteCount, auditRoutes.length);
  assert.deepEqual(report.missingRequiredRoutes, []);
  assert.deepEqual(report.results.slice(1, 1 + auditRoutes.length).map(result => result.path), auditRoutes);
});

test('reports broken required assets and the routes dependent on them', async () => {
  const deskScript = '/assets/futures-intelligence.js';
  for (const [fixture, status] of [['missingAsset', 404], ['wrongAssetType', 200], ['emptyAsset', 200]]) {
    const report = await check({ [fixture]: deskScript });
    assert.equal(report.ok, false, fixture);
    assert.deepEqual(report.results.find(result => result.path === deskScript),
      { path: deskScript, status, ok: false, requiredBy: ['/futures-intelligence/'] });
    assert.equal(report.results.find(result => result.path === '/futures-intelligence/').ok, true);
  }
  const report = await check({ missingAsset: '/assets/site-shell.js' });
  assert.deepEqual(report.results.find(result => result.path === '/assets/site-shell.js').requiredBy, auditRoutes);
});

test('fails when Desk HTML omits its controller even if the file still serves', async () => {
  assert.equal((await check()).ok, true);
  const report = await check({ detachDeskScript: true });
  assert.equal(report.ok, false);
  assert.deepEqual(report.results.find(result => result.path === '/futures-intelligence/'), {
    path: '/futures-intelligence/', status: 200, ok: false,
    missingAssetReferences: ['/assets/futures-intelligence.js'],
  });
  assert.equal(report.results.find(result => result.path === '/assets/futures-intelligence.js').ok, true);
});

test('identifies both cutover modes and rejects a mismatched reviewed manifest', async () => {
  const routes = Object.fromEntries(auditRoutes.map(path => [path, {}]));
  for (const terminalCutover of [false, true]) {
    const expectedManifest = { sourceCommit: expectedSha, routes, terminalCutover };
    const match = await check({ terminalCutover, expectedManifest });
    assert.equal(match.terminalCutover, terminalCutover);
    assert.equal(match.ok, true);
    const mismatch = await check({ terminalCutover: !terminalCutover, expectedManifest });
    assert.equal(mismatch.terminalCutover, !terminalCutover);
    assert.equal(mismatch.expectedTerminalCutover, terminalCutover);
    assert.equal(mismatch.ok, false);
    assert.equal(mismatch.results[0].ok, false);
  }
});

test('fails on missing manifest routes and failed HTTP shells independently', async () => {
  const report = await check({ missing: '/academy/', broken: '/futures-intelligence/' });
  assert.equal(report.ok, false);
  assert.deepEqual(report.missingRequiredRoutes, ['/academy/']);
  assert.deepEqual(report.results.find(result => result.path === '/futures-intelligence/'),
    { path: '/futures-intelligence/', status: 404, ok: false });
});

test('rejects a different deployed SHA even when every route serves', async () => {
  const report = await check({ sourceCommit: 'b'.repeat(40) });
  assert.equal(report.ok, false);
  assert.equal(report.observedSha, 'b'.repeat(40));
  assert.deepEqual(report.missingRequiredRoutes, []);
});

test('rejects metadata drift with an unchanged revision and route inventory', async () => {
  const routes = Object.fromEntries(auditRoutes.map(path => [path, {}]));
  routes['/charts/'] = { indexable: true, anchors: ['market-controls'] };
  const expectedManifest = { sourceCommit: expectedSha, terminalCutover: false, routes, sourceSha256: { charts: 'reviewed' } };
  const reorderedRoutes = { ...routes, '/charts/': { anchors: ['market-controls'], indexable: true } };
  const matching = await check({ expectedManifest, manifestOverrides: {
    routes: reorderedRoutes, sourceSha256: { charts: 'reviewed' },
  } });
  assert.equal(matching.ok, true);
  for (const [manifestOverrides, differences] of [
    [{ routes: { ...routes, '/charts/': { indexable: true, anchors: [] } },
      sourceSha256: { charts: 'reviewed' } }, { fields: [], routes: ['/charts/'] }],
    [{ routes, sourceSha256: { charts: 'different' } }, { fields: ['sourceSha256'], routes: [] }],
  ]) {
    const report = await check({ expectedManifest, manifestOverrides });
    assert.equal(report.ok, false);
    assert.equal(report.observedSha, expectedSha);
    assert.deepEqual(report.routeParity, { missing: [], unexpected: [] });
    assert.deepEqual(report.manifestMetadataDifferences, differences);
    assert.equal(report.results[0].ok, false);
  }
});

test('reports both missing and unexpected routes compared with the reviewed build', async () => {
  const routes = Object.fromEntries(auditRoutes.filter(path => path !== '/news/').map(path => [path, {}]));
  routes['/reviewed-only/'] = {};
  const report = await check({ expectedManifest: { sourceCommit: expectedSha, routes } });
  assert.equal(report.ok, false);
  assert.deepEqual(report.routeParity, { missing: ['/reviewed-only/'], unexpected: ['/news/'] });
  const matching = await check({ expectedManifest: { sourceCommit: expectedSha,
    routes: Object.fromEntries(auditRoutes.map(path => [path, {}])) } });
  assert.equal(matching.ok, true);
  assert.deepEqual(matching.routeParity, { missing: [], unexpected: [] });
  await assert.rejects(check({ expectedManifest: { sourceCommit: 'b'.repeat(40), routes } }), /match the requested Git SHA/);
});

test('fails a healthy HTTP shell with a mismatched canonical path', async () => {
  const report = await check({ canonicalMismatch: '/charts/' });
  assert.equal(report.ok, false);
  assert.deepEqual(report.results.find(result => result.path === '/charts/'),
    { path: '/charts/', status: 200, ok: false });
  assert.equal((await check({ canonicalOrigin: 'https://canonical.example' })).ok, true);
});

test('checks the generated build before and after a required Desk asset fault', {
  skip: process.env.CI !== 'true' || !process.env.SITE_URL,
}, async () => {
  const artifact = new URL('../dist/', import.meta.url);
  const reviewed = JSON.parse(await readFile(new URL('route-manifest.json', artifact), 'utf8'));
  assert.equal(typeof reviewed.terminalCutover, 'boolean');
  assert.equal(reviewed.terminalCutover, process.env.ICT_TERMINAL_CUTOVER === '1');
  const deskScript = '/assets/futures-intelligence.js';
  for (const fault of [null, 'missing-file', 'missing-reference']) {
    const report = await runFrontendSmoke({
      baseUrl: process.env.SITE_URL,
      expectedSha: process.env.GITHUB_SHA,
      expectedManifest: reviewed,
      fetchImpl: async url => {
        const routing = routingFixture(url);
        if (routing) return routing;
        if (fault === 'missing-file' && url.pathname === deskScript) return new Response(null, { status: 404 });
        const path = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname;
        const type = { html: 'text/html', json: 'application/json', js: 'text/javascript', css: 'text/css' };
        let body = await readFile(new URL('.' + path, artifact), 'utf8');
        if (fault === 'missing-reference' && url.pathname === '/futures-intelligence/') {
          const original = body;
          body = body.replace(/<script\b[^>]*\bsrc="\/assets\/futures-intelligence\.js"[^>]*><\/script>/i, '');
          assert.notEqual(body, original, 'fixture must remove the emitted Desk script tag');
        }
        return new Response(body, {
          headers: { 'content-type': type[path.split('.').at(-1)], 'content-security-policy': "frame-src 'self'" },
        });
      },
    });
    const failures = report.results.filter(result => !result.ok);
    assert.equal(report.terminalCutover, reviewed.terminalCutover);
    assert.equal(report.ok, fault === null, JSON.stringify(failures));
    if (fault === 'missing-reference') {
      assert.deepEqual(failures, [{
        path: '/futures-intelligence/', status: 200, ok: false, missingAssetReferences: [deskScript],
      }]);
    } else {
      assert.deepEqual(failures, fault === 'missing-file'
        ? [{ path: deskScript, status: 404, ok: false, requiredBy: ['/futures-intelligence/'] }] : []);
    }
  }
});
