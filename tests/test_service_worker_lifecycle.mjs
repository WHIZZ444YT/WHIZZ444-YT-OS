import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

test('public shell activation promotes the new cache and deletes only obsolete shell versions', async () => {
  const handlers = new Map();
  const shell = new Map([
    ['fios-shell-obsolete-fixture', new Map([['/', 'stale fixture']])],
    ['unrelated-cache-fixture', new Map([['/', 'unrelated fixture']])],
  ]);
  let claimed = false;
  let waiting = false;
  const fetched = [];
  const source = await readFile(new URL('../sw.js', import.meta.url), 'utf8');
  vm.runInNewContext(source, {
    URL,
    self: {
      registration: { scope: 'https://example.invalid/' },
      addEventListener: (name, handler) => handlers.set(name, handler),
      skipWaiting: () => { waiting = true; },
      clients: { claim: () => { claimed = true; } },
    },
    caches: {
      async open(key) {
        if (!shell.has(key)) shell.set(key, new Map());
        return { put: async (path, response) => { shell.get(key).set(path, response.body); } };
      },
      keys: async () => [...shell.keys()],
      delete: async key => shell.delete(key),
    },
    async fetch(path, options) {
      fetched.push([path, options]);
      return { ok: true, body: 'fresh ' + path };
    },
  });
  function dispatch(name) {
    let work;
    handlers.get(name)({ waitUntil(promise) { work = promise; } });
    return work;
  }

  await dispatch('install');
  assert.equal(waiting, true);
  assert.equal(shell.get('fios-shell-obsolete-fixture').get('/'), 'stale fixture');
  await dispatch('activate');
  assert.equal(claimed, true);
  assert.equal(shell.has('fios-shell-obsolete-fixture'), false);
  assert.equal(shell.get('unrelated-cache-fixture').get('/'), 'unrelated fixture');
  const [active] = [...shell.keys()].filter(key => key.startsWith('fios-shell-'));
  assert.equal(shell.get(active).get('/'), 'fresh /');
  assert.ok(shell.get(active).has('/academy/settings/'));
  assert.ok(shell.get(active).has('/academy/notes/'));
  assert.ok(shell.get(active).has('/academy/videos/'));
  assert.ok(shell.get(active).has('/assets/academy-resource-library.mjs'));
  assert.ok(!shell.get(active).has('/assets/runtime-config.js'));
  assert.ok(!shell.get(active).has('/account/'));
  assert.ok(fetched.every(([, options]) => options.credentials === 'omit' && options.cache === 'reload'));
});

test('offline notes and videos accept only known local parameters', async () => {
  const handlers = new Map();
  const opened = [];
  const source = await readFile(new URL('../sw.js', import.meta.url), 'utf8');
  vm.runInNewContext(source, {
    URL,
    self: {
      registration: { scope: 'https://example.invalid/' },
      location: { origin: 'https://example.invalid' },
      addEventListener: (name, handler) => handlers.set(name, handler),
    },
    fetch: async () => { throw new TypeError('Fixture is offline'); },
    caches: { open: async () => ({ async match(path) { opened.push(path); return path; } }) },
  });
  function navigate(path, mode = 'navigate') {
    let response;
    handlers.get('fetch')({
      request: { url: 'https://example.invalid' + path, method: 'GET', mode },
      respondWith(work) { response = work; },
    });
    return response;
  }

  assert.equal(await navigate('/academy/notes/?note=79000000-0000-4000-8000-000000000001'), '/academy/notes/');
  assert.equal(await navigate('/academy/notes/?lesson=fixture&new=1'), '/academy/notes/');
  assert.equal(navigate('/academy/notes/?other=fixture'), undefined);
  assert.equal(navigate('/academy/notes/?note=fixture', 'cors'), undefined);
  assert.equal(navigate('/account/?note=fixture'), undefined);
  assert.equal(await navigate('/academy/videos/?resource-term=gap&resource-collection=saved'), '/academy/videos/');
  assert.equal(navigate('/academy/videos/?resource-term=gap&token=fixture'), undefined);
  assert.equal(navigate('/academy/videos/?resource-term=gap', 'cors'), undefined);
  assert.deepEqual(opened, ['/academy/notes/', '/academy/notes/', '/academy/videos/']);
});
