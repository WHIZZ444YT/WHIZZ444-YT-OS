import test from 'node:test';
import assert from 'node:assert/strict';
import { runFrontendSmoke } from '../scripts/smoke_frontend.mjs';

const sha = 'a'.repeat(40);
const routes = Object.fromEntries([
  '/', '/futures-intelligence/', '/charts/', '/macro/', '/sessions/', '/research/positioning/',
  '/research/reports/', '/news/', '/academy/', '/data-health/',
  '/data-health/integrations/', '/status/', '/strategy-lab/', '/account/'
].map(path => [path, {}]));

const shellAssets = '<link rel="stylesheet" href="/assets/site-shell.css">' +
  '<script src="/assets/site-shell.js"></script><script src="/assets/runtime-config.js"></script>';
function shell(path) {
  const controller = path === '/' ? 'overview-dashboard' : path === '/futures-intelligence/' ? 'futures-intelligence' : null;
  return '<aside id="appSidebar"></aside>' + shellAssets +
    (controller ? '<script src="/assets/' + controller + '.js"></script>' : '');
}

function sharedAsset(path) {
  return new Response(path.endsWith('.css') ? 'body {}' : '/* synthetic asset */', {
    headers: { 'content-type': path.endsWith('.css') ? 'text/css' : 'text/javascript' },
  });
}

function routeBoundary(url, options, { missing = 404, status = 308, location = '/charts/?market=es' } = {}) {
  if (url.pathname === '/__finance-os-smoke-missing__/') {
    assert.equal(options.redirect, 'manual');
    return new Response(missing === 200 ? shell('/') : 'Not found', { status: missing });
  }
  if (url.pathname === '/charts') {
    assert.equal(options.redirect, 'manual');
    assert.equal(url.search, '?market=es');
    return new Response(null, { status, headers: { location } });
  }
}

test('frontend evidence checks deployed SHA, shell and enforcing chart policy', async () => {
  for (const [sourceCommit, policy, expected] of [[sha, true, true], ['b'.repeat(40), true, false], [sha, false, false]]) {
    const report = await runFrontendSmoke({
      baseUrl:'https://preview.example', expectedSha:sha,
      fetchImpl:async (url, options) => {
        const boundary = routeBoundary(url, options);
        if (boundary) return boundary;
        assert.equal(options.redirect, 'error');
        if (url.pathname === '/route-manifest.json') return Response.json({sourceCommit, routes});
        if (url.pathname.startsWith('/assets/')) return sharedAsset(url.pathname);
        const metadata = url.pathname === '/account/'
          ? '<meta name="robots" content="noindex,nofollow">'
          : `<link rel="canonical" href="${url.href}">`;
        return new Response(shell(url.pathname) + metadata, {
          headers:{'content-type':'text/html', ...(policy && {'content-security-policy': "frame-src 'self'"})}
        });
      }
    });
    assert.equal(report.ok, expected);
    assert.equal(report.observedSha, sourceCommit);
  }
});

test('explicit preview mode accepts noindex shells and rejects any private runtime configuration', async () => {
  const manifest = { sourceCommit: sha, routes: Object.fromEntries(
    Object.keys(routes).map(path => [path, { indexable: false }])) };
  const publicConfig = {
    supabaseUrl: '', supabaseAnonKey: '', apiBase: '',
    builderConfigured: false, accountDeletionEnabled: false,
  };
  for (const [preview, extras, expected] of [
    [true, {}, true],
    [false, {}, false],
    [true, { supabaseAnonKey: 'sb_secret_disposable_fixture' }, false],
    [true, { providerKey: 'disposable-fixture' }, false],
  ]) {
    const report = await runFrontendSmoke({
      baseUrl: 'https://preview.example', preview, expectedSha: sha, expectedManifest: manifest,
      fetchImpl: async (url, options) => {
        const boundary = routeBoundary(url, options);
        if (boundary) return boundary;
        if (url.pathname === '/route-manifest.json') return Response.json(manifest);
        if (url.pathname === '/assets/runtime-config.js') return new Response(
          'window.FINANCE_OS_CONFIG = Object.freeze(' + JSON.stringify({ ...publicConfig, ...extras }) +
          ');\nwindow.FINANCE_OS_API_BASE = window.FINANCE_OS_CONFIG.apiBase;',
          { headers: { 'content-type': 'text/javascript' } });
        if (url.pathname.startsWith('/assets/')) return sharedAsset(url.pathname);
        const robots = url.pathname === '/account/' ? 'noindex,nofollow' : 'noindex,follow';
        return new Response(shell(url.pathname) + '<meta name="robots" content="' + robots + '">', {
          headers: { 'content-type': 'text/html', 'content-security-policy': "frame-src 'self'" },
        });
      },
    });
    assert.equal(report.ok, expected);
    assert.ok(!JSON.stringify(report).includes('fixture'));
  }
});

test('frontend smoke rejects soft 404s and broken trailing-slash redirects', async () => {
  for (const [fault, failingPath] of [
    [{missing: 200}, '/__finance-os-smoke-missing__/'],
    [{status: 302}, '/charts?market=es'],
    [{location: '/charts/'}, '/charts?market=es'],
    [{location: 'https://other.example/charts/?market=es'}, '/charts?market=es'],
  ]) {
    const report = await runFrontendSmoke({ baseUrl:'https://preview.example', expectedSha:sha,
      fetchImpl: async (url, options) => {
        const boundary = routeBoundary(url, options, fault);
        if (boundary) return boundary;
        if (url.pathname === '/route-manifest.json') return Response.json({sourceCommit: sha, routes});
        if (url.pathname.startsWith('/assets/')) return sharedAsset(url.pathname);
        const metadata = url.pathname === '/account/'
          ? '<meta name="robots" content="noindex,nofollow">'
          : `<link rel="canonical" href="${url.href}">`;
        return new Response(shell(url.pathname) + metadata, {
          headers: {'content-type':'text/html', 'content-security-policy': "frame-src 'self'"},
        });
      },
    });
    assert.equal(report.ok, false, JSON.stringify(fault));
    assert.deepEqual(report.results.filter(row => !row.ok).map(row => row.path), [failingPath]);
  }
});
