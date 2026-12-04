import assert from 'node:assert/strict';
import test from 'node:test';
import { runFrontendSmoke } from '../scripts/smoke_frontend.mjs';

const expectedSha = 'a'.repeat(40);
const auditRoutes = [
  '/', '/futures-intelligence/', '/charts/', '/macro/', '/sessions/', '/research/positioning/',
  '/research/reports/', '/news/', '/academy/', '/account/', '/data-health/',
  '/data-health/integrations/', '/status/', '/strategy-lab/',
];

function check({ canonicalMismatch, canonicalOrigin, missing, broken, expectedManifest, sourceCommit = expectedSha } = {}) {
  return runFrontendSmoke({
    baseUrl: 'https://frontend.example',
    expectedSha,
    canonicalOrigin,
    expectedManifest,
    fetchImpl: async url => {
      const path = url.pathname;
      if (path === '/route-manifest.json') {
        return Response.json({
          sourceCommit,
          routes: Object.fromEntries(auditRoutes.filter(route => route !== missing).map(route => [route, {}])),
        });
      }
      const canonical = path === '/account/' ? '<meta name="robots" content="noindex,nofollow">'
        : `<link rel="canonical" href="${canonicalOrigin || url.origin}${path === canonicalMismatch ? '/wrong/' : path}">`;
      return new Response('<aside id="appSidebar"></aside>' + canonical, {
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
  assert.deepEqual(report.results.slice(1).map(result => result.path), auditRoutes);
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
