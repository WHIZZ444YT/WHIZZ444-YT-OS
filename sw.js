/* Finance Intelligence OS - public offline application shell. */
const CACHE_PREFIX = 'fios-shell-';
const CACHE_NAME = CACHE_PREFIX + 'v1.1.0-public-shell-__SHELL_DIGEST__';
const BASE_PATH = new URL('./', self.registration.scope).pathname;
const HOME = BASE_PATH;
const NOTEBOOK = BASE_PATH + 'academy/notes/';
const VIDEOS = BASE_PATH + 'academy/videos/';
const VIDEO_FILTERS = ['resource', 'resource-term', 'resource-creator', 'resource-format', 'resource-kind', 'resource-collection'];
// These are publicly generated HTML shells. Account and all API paths are excluded.
const OFFLINE_PAGES = [HOME, BASE_PATH + 'academy/settings/', NOTEBOOK, VIDEOS];
const NAVIGATION_PATHS = [...OFFLINE_PAGES, BASE_PATH + 'index.html'];
const ASSET_PATHS = ['manifest.webmanifest', 'icon.svg', 'resources.json',
  'assets/academy-resource-library.css', 'assets/academy-resource-library.mjs',
  'assets/ict-public.css', 'assets/ict-public.js', 'assets/vendor/lucide-0.468.0.svg',
  'assets/site-shell.css', 'assets/site-shell.js', 'assets/learning-backup.css', 'assets/learning-backup.mjs',
  'assets/learning-backup-format.mjs', 'assets/learning-records.mjs', 'assets/academy-dashboard.mjs',
  'assets/academy-study-timer.mjs', 'assets/academy-notebook.css', 'assets/academy-notebook.mjs',
  'assets/academy-notebook-markdown.mjs', 'assets/learning-cloud.css', 'assets/learning-cloud.mjs'].map(name => BASE_PATH + name);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all([...OFFLINE_PAGES, ...ASSET_PATHS].map(async path => {
      try {
        const response = await fetch(path, { cache: 'reload', credentials: 'omit', redirect: 'error' });
        if (response.ok) await cache.put(path, response);
      } catch (_) { /* Offline support is best effort at install time. */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  // Notebook query parameters select local editor state within the same public shell.
  const notebookView = url.pathname === NOTEBOOK &&
    [...url.searchParams.keys()].every(key => key === 'note' || key === 'lesson' || key === 'new');
  // Filter values stay in the browser. Only the public, unfiltered page is cached.
  const videoView = url.pathname === VIDEOS &&
    [...url.searchParams.keys()].every(key => VIDEO_FILTERS.includes(key));
  if (request.mode === 'navigate' && NAVIGATION_PATHS.includes(url.pathname) && (!url.search || notebookView || videoView)) {
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(CACHE_NAME);
      return await cache.match(url.pathname === BASE_PATH + 'index.html' ? HOME : url.pathname) || Response.error();
    }));
  } else if (!url.search && ASSET_PATHS.includes(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      return await cache.match(url.pathname) || fetch(request);
    })());
  }
});

