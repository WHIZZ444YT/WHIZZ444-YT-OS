import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const requiredRoutes = [
  '/', '/futures-intelligence/', '/charts/', '/macro/', '/sessions/', '/research/positioning/',
  '/research/reports/', '/news/', '/academy/', '/account/', '/data-health/',
  '/data-health/integrations/', '/status/', '/strategy-lab/'
];

const scriptType = /^(?:application|text)\/(?:x-)?(?:javascript|ecmascript)(?:\s*;|$)/i;
const requiredAssets = [
  { path: '/assets/site-shell.css', type: /^text\/css(?:\s*;|$)/i, requiredBy: requiredRoutes },
  { path: '/assets/site-shell.js', type: scriptType, requiredBy: requiredRoutes },
  { path: '/assets/runtime-config.js', type: scriptType, requiredBy: requiredRoutes },
  { path: '/assets/overview-dashboard.js', type: scriptType, requiredBy: ['/'] },
  { path: '/assets/futures-intelligence.js', type: scriptType, requiredBy: ['/futures-intelligence/'] },
];

function referencedAssets(html) {
  const assets = new Set();
  const markup = html.replace(/<!--[^]*?-->|<template\b[^>]*>[^]*?<\/template\s*>/gi, '');
  for (const [, script, link] of markup.matchAll(/(<script\b[^>]*>)[^]*?<\/script\s*>|(<link\b[^>]*>)/gi)) {
    const attributes = new Map();
    for (const [, name, doubleQuoted, singleQuoted, bare] of (script || link)
      .matchAll(/\s+([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
      if (!attributes.has(name.toLowerCase())) {
        attributes.set(name.toLowerCase(), doubleQuoted ?? singleQuoted ?? bare);
      }
    }
    if (script) assets.add(attributes.get('src'));
    if (link && attributes.get('rel')?.toLowerCase().split(/\s+/).includes('stylesheet')) {
      assets.add(attributes.get('href'));
    }
  }
  return assets;
}

// The generated preview config is one JSON assignment and one public alias.
function safePreviewRuntimeConfig(source) {
  const assignment = source.trim().match(/^window\.FINANCE_OS_CONFIG = Object\.freeze\((\{[^\n]*\})\);\s*window\.FINANCE_OS_API_BASE = window\.FINANCE_OS_CONFIG\.apiBase;$/);
  if (!assignment) return false;
  const config = JSON.parse(assignment[1]);
  const origin = value => value === '' || (typeof value === 'string' && /^https:\/\/[A-Za-z0-9.-]+(?::[0-9]+)?$/.test(value));
  const checks = {
    supabaseUrl: origin, apiBase: origin,
    supabaseAnonKey: value => value === '' || (typeof value === 'string' && /^sb_publishable_[A-Za-z0-9_-]+$/.test(value)),
    builderConfigured: value => value === false,
    accountDeletionEnabled: value => value === false,
    learningCloudSync: value => value === true,
  };
  const required = ['supabaseUrl', 'apiBase', 'supabaseAnonKey', 'builderConfigured', 'accountDeletionEnabled'];
  return required.every(key => Object.hasOwn(config, key)) &&
    Object.entries(config).every(([key, value]) => Object.hasOwn(checks, key) && checks[key](value));
}

export async function runFrontendSmoke({ baseUrl, expectedSha, expectedManifest, canonicalOrigin, preview = false, fetchImpl = fetch }) {
  const base = new URL(baseUrl);
  if (base.protocol !== 'https:' || base.username || base.password || base.port ||
      base.pathname !== '/' || base.search || base.hash || !/^[a-f0-9]{40}$/.test(expectedSha)) {
    throw new Error('Use an HTTPS frontend origin and a full lowercase Git SHA.');
  }
  if (expectedManifest !== undefined &&
      (expectedManifest?.sourceCommit !== expectedSha || !expectedManifest.routes ||
       typeof expectedManifest.routes !== 'object' || Array.isArray(expectedManifest.routes))) {
    throw new Error('The expected manifest must include routes and match the requested Git SHA.');
  }
  const canonical = new URL(canonicalOrigin ?? base.origin);
  if (canonical.protocol !== 'https:' || canonical.href !== canonical.origin + '/' ||
      canonical.port) throw new Error('Use an HTTPS canonical origin.');
  let routeParity = null;
  let manifestMetadataDifferences = null;
  async function check(path, classify, redirect = 'error') {
    try {
      const response = await fetchImpl(new URL(path, base), {
        redirect, signal: AbortSignal.timeout(12000)
      });
      return { path, status: response.status, ok: await classify(response) === true };
    } catch {
      return { path, status: null, ok: false };
    }
  }
  const get = (path, classify) => check(path, response => response.status === 200 && classify(response));
  const expectedTerminalCutover = typeof expectedManifest?.terminalCutover === 'boolean'
    ? expectedManifest.terminalCutover : null;
  let terminalCutover = null;
  let observedSha = null;
  let manifestRouteCount = null;
  let missingRequiredRoutes = null;
  let observedRoutes;
  const manifest = await get('/route-manifest.json', async response => {
    if (!response.headers.get('content-type')?.includes('application/json')) return false;
    const data = await response.json();
    observedSha = /^[a-f0-9]{40}$/.test(data?.sourceCommit) ? data.sourceCommit : null;
    terminalCutover = typeof data?.terminalCutover === 'boolean' ? data.terminalCutover : null;
    const routes = data?.routes;
    if (!routes || typeof routes !== 'object' || Array.isArray(routes)) return false;
    observedRoutes = routes;
    manifestRouteCount = Object.keys(routes).length;
    missingRequiredRoutes = requiredRoutes.filter(path => !Object.hasOwn(routes, path));
    if (expectedManifest) {
      routeParity = {
        missing: Object.keys(expectedManifest.routes).filter(path => !Object.hasOwn(routes, path)).sort(),
        unexpected: Object.keys(routes).filter(path => !Object.hasOwn(expectedManifest.routes, path)).sort()
      };
      manifestMetadataDifferences = {
        fields: Object.keys(expectedManifest)
          .filter(field => !['sourceCommit', 'terminalCutover', 'routes'].includes(field) &&
            (!Object.hasOwn(data, field) || !isDeepStrictEqual(expectedManifest[field], data[field]))).sort(),
        routes: Object.keys(expectedManifest.routes)
          .filter(path => Object.hasOwn(routes, path) &&
            !isDeepStrictEqual(expectedManifest.routes[path], routes[path])).sort(),
      };
    }
    return observedSha === expectedSha && missingRequiredRoutes.length === 0 &&
      (expectedTerminalCutover === null || terminalCutover === expectedTerminalCutover) &&
      (!routeParity || (!routeParity.missing.length && !routeParity.unexpected.length &&
        !manifestMetadataDifferences.fields.length && !manifestMetadataDifferences.routes.length));
  });
  const missingAssetReferences = new Map();
  const shells = await Promise.all(requiredRoutes.map(path => get(path, async response => {
    if (!response.headers.get('content-type')?.includes('text/html')) return false;
    if (path === '/charts/' && !response.headers.get('content-security-policy')?.includes('frame-src')) return false;
    const html = await response.text();
    if (!html.includes('id="appSidebar"')) return false;
    const references = referencedAssets(html);
    const missingAssets = requiredAssets.filter(asset => asset.requiredBy.includes(path) && !references.has(asset.path));
    if (missingAssets.length) {
      missingAssetReferences.set(path, missingAssets.map(asset => asset.path));
      return false;
    }
    const canonicalLinks = [...html.matchAll(/<link rel="canonical" href="([^"]+)">/gi)];
    if (path === '/account/') return !canonicalLinks.length && html.includes('noindex,nofollow');
    if (preview && observedRoutes?.[path]?.indexable === false && !canonicalLinks.length) {
      return html.includes('<meta name="robots" content="noindex,follow">');
    }
    return canonicalLinks.length === 1 && canonicalLinks[0][1] === new URL(path, canonical).href;
  })));
  const assets = await Promise.all(requiredAssets.map(async ({ path, type, requiredBy }) => {
    const result = await get(path, async response => {
      if (!type.test(response.headers.get('content-type') || '')) return false;
      const source = await response.text();
      return preview && path === '/assets/runtime-config.js'
        ? safePreviewRuntimeConfig(source) : source.trim().length > 0;
    });
    return { ...result, requiredBy };
  }));
  const routing = await Promise.all([
    check('/__finance-os-smoke-missing__/', response => response.status === 404, 'manual'),
    check('/charts?market=es', response => {
      const location = response.headers.get('location');
      return response.status === 308 && Boolean(location) &&
        URL.canParse(location, base) && new URL(location, base).href === new URL('/charts/?market=es', base).href;
    }, 'manual'),
  ]);
  const results = [manifest, ...shells.map(shell => missingAssetReferences.has(shell.path)
    ? { ...shell, missingAssetReferences: missingAssetReferences.get(shell.path) } : shell), ...assets, ...routing];
  return {
    schemaVersion: 1, origin: base.origin, expectedSha, observedSha, terminalCutover, expectedTerminalCutover,
    manifestRouteCount, missingRequiredRoutes, routeParity, manifestMetadataDifferences,
    ok: results.every(result => result.ok), results,
  };
}

async function main() {
  try {
    const expectedManifest = process.argv[4] === undefined
      ? undefined : JSON.parse(await readFile(process.argv[4], 'utf8'));
    const report = await runFrontendSmoke({baseUrl:process.argv[2],expectedSha:process.argv[3],expectedManifest,canonicalOrigin:process.env.FINANCE_OS_CANONICAL_ORIGIN,preview:process.env.FINANCE_OS_PREVIEW_SMOKE === '1'});
    const output = JSON.stringify(report, null, 2) + '\n';
    if (process.env.FINANCE_OS_FRONTEND_REPORT) await writeFile(process.env.FINANCE_OS_FRONTEND_REPORT, output);
    console.log(output);
    if (!report.ok) process.exitCode = 1;
  } catch {
    console.error('Usage: npm run smoke:frontend -- <https-origin> <full-git-sha> [expected-route-manifest.json]');
    process.exitCode = 2;
  }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
