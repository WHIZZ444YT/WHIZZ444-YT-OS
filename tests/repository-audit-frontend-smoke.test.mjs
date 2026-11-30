import assert from 'node:assert/strict';
import test from 'node:test';
import { runFrontendSmoke } from '../scripts/smoke_frontend.mjs';

const expectedSha = 'a'.repeat(40);
const auditRoutes = [
  '/', '/futures-intelligence/', '/charts/', '/macro/', '/sessions/', '/research/positioning/',
  '/research/reports/', '/news/', '/academy/', '/account/', '/data-health/',
  '/data-health/integrations/', '/strategy-lab/',
];

function check({ missing, broken, sourceCommit = expectedSha } = {}) {
  return runFrontendSmoke({
    baseUrl: 'https://frontend.example',
    expectedSha,
    fetchImpl: async url => {
      const path = url.pathname;
      if (path === '/route-manifest.json') {
        return Response.json({
          sourceCommit,
          routes: Object.fromEntries(auditRoutes.filter(route => route !== missing).map(route => [route, {}])),
        });
      }
      return new Response('<aside id="appSidebar"></aside><meta name="robots" content="noindex,nofollow">', {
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
