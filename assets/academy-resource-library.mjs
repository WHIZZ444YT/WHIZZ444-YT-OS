import { ownerFor, SESSION, sessionToken } from './academy-dashboard.mjs';
import { isLearningUser, openLearningRecords } from './learning-records.mjs';

const root = document.querySelector('[data-resource-library]');
const KIND = 'library-resource';
const LIMIT = 12;
const idFor = key => key.replace(/^(........)(....)(....)(....)/, '$1-$2-$3-$4-');
const textKey = value => value.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').trim();

if (root) {
  const form = root.querySelector('form');
  const controls = [...form.querySelectorAll('input, select')];
  const cards = [...root.querySelectorAll('[data-resource-card]')].map(element => ({
    element, key: element.dataset.resourceCard, kind: element.dataset.resourceKind,
    creator: element.dataset.resourceCreator, format: element.dataset.resourceFormat,
    text: textKey(element.textContent),
  }));
  const catalog = new Map(cards.map(card => [card.key, card]));
  const direct = root.querySelector('[data-resource-direct]');
  const discovery = root.querySelector('[data-resource-discovery]');
  const status = root.querySelector('[data-resource-status]');
  const results = root.querySelector('[data-resource-results]');
  const more = root.querySelector('[data-resource-more]');
  const retry = root.querySelector('[data-resource-retry]');
  const conflict = root.querySelector('[data-resource-conflict]');
  const rows = new Map();
  const pending = new Map();
  let session, selectedConflict, selectedResource, limit = LIMIT, orderedByRecent = false;

  const current = state => session === state && state.token === sessionToken();
  const value = name => form.elements.namedItem(name)?.value || '';
  const validValue = value => catalog.has(value?.key) && typeof value.saved === 'boolean' &&
    (value.openedAt === null || typeof value.openedAt === 'string' && /^\d{4}-\d\d-\d\dT/.test(value.openedAt) &&
      Number.isFinite(Date.parse(value.openedAt)));
  const validRow = row => row?.kind === KIND && !row.tombstone && validValue(row.value) && row.id === idFor(row.value.key);
  const pendingKey = state => 'fios.academy.resource-library.pending.v1.' + state.owner;
  function preserve(state) {
    try {
      if (!pending.size) { sessionStorage.removeItem(pendingKey(state)); return; }
      sessionStorage.setItem(pendingKey(state), JSON.stringify([...pending.values()].map(op => ({
        id: op.id, field: op.field, revision: op.revision, value: op.value,
      }))));
    } catch { /* Existing database writes can still complete. */ }
  }
  function restore(state) {
    try {
      const operations = JSON.parse(sessionStorage.getItem(pendingKey(state)));
      if (!Array.isArray(operations)) return;
      for (const op of operations) {
        if (!validValue(op?.value) || !isLearningUser(op.id) || !Number.isInteger(op.revision) || op.revision < 0) continue;
        if (rows.get(op.value.key)?.opId !== op.id) pending.set(op.value.key, op);
      }
    } catch { /* Ignore an unreadable tab recovery record. */ }
    preserve(state);
    for (const op of pending.values()) write(state, op);
  }

  function readUrl() {
    const params = new URLSearchParams(location.search);
    selectedResource = catalog.has(params.get('resource')) ? params.get('resource') : null;
    for (const control of controls) {
      const requested = params.get('resource-' + control.name) || '';
      control.value = control.tagName !== 'SELECT' || [...control.options].some(option => option.value === requested)
        ? requested : '';
    }
  }
  function writeUrl() {
    const next = new URL(location.href);
    selectedResource = null;
    next.searchParams.delete('resource');
    for (const control of controls) {
      const key = 'resource-' + control.name;
      if (control.value) next.searchParams.set(key, control.value);
      else next.searchParams.delete(key);
    }
    history.replaceState(history.state, '', next);
  }
  function render() {
    const tokens = textKey(value('term')).split(/\s+/).filter(Boolean);
    const collection = value('collection');
    const ready = session?.loaded && current(session);
    const filtered = cards.filter(card => {
      const record = rows.get(card.key)?.value;
      return (!selectedResource || card.key === selectedResource) &&
        (!value('kind') || card.kind === value('kind')) &&
        (!value('creator') || card.creator === value('creator')) &&
        (!value('format') || card.format === value('format')) &&
        tokens.every(token => card.text.includes(token)) &&
        (!collection || ready && (collection === 'saved' ? record?.saved : record?.openedAt));
    });
    if (collection === 'recent') {
      filtered.sort((a, b) => rows.get(b.key).value.openedAt.localeCompare(rows.get(a.key).value.openedAt));
    }
    const visible = new Set(filtered.slice(0, limit));
    const focused = document.activeElement;
    for (const card of cards) {
      card.element.hidden = !visible.has(card);
      const button = card.element.querySelector('[data-resource-bookmark]');
      if (button) {
        const saved = Boolean(ready && rows.get(card.key)?.value.saved);
        button.hidden = !ready;
        button.setAttribute('aria-pressed', String(saved));
        button.textContent = saved ? 'Remove bookmark' : 'Bookmark';
        button.setAttribute('aria-label', button.textContent + ' · ' + card.element.querySelector('h3').textContent);
      }
    }
    if (collection === 'recent' || orderedByRecent) {
      const order = collection === 'recent' ? filtered.slice(0, limit) : cards;
      for (const card of order) {
        if (card.kind !== 'discovery') direct.append(card.element);
      }
      orderedByRecent = collection === 'recent';
      if (focused?.closest('[data-resource-card]:not([hidden])') && document.activeElement !== focused) focused.focus();
    }
    if (discovery) discovery.hidden = ![...visible].some(card => card.kind === 'discovery');
    more.hidden = filtered.length <= limit;
    results.textContent = collection && !ready ? (session?.failed ? 'Device collection unavailable.' : 'Loading device collection.')
      : filtered.length ? 'Showing ' + visible.size + ' of ' + filtered.length + ' resources.'
        : collection === 'saved' ? 'No matching bookmarks.' : collection === 'recent'
          ? 'No matching recently opened resources.' : 'No resources match the selected filters.';
  }
  function clear() {
    const previous = session;
    session = undefined;
    previous?.controller.abort();
    previous?.db?.close();
    rows.clear();
    pending.clear();
    selectedConflict = undefined;
    comparison.textContent = '';
    conflict.hidden = retry.hidden = true;
    status.textContent = '';
    render();
  }
  async function load() {
    clear();
    const state = session = { token: sessionToken(), controller: new AbortController() };
    status.textContent = 'Checking device storage.';
    try {
      state.owner = await ownerFor(state.token, state.controller.signal);
      if (!current(state)) return;
      const db = await openLearningRecords(state.owner);
      if (!current(state)) { db.close(); return; }
      state.db = db;
      const stored = await db.list(KIND);
      if (!current(state)) return;
      for (const row of stored) if (validRow(row)) rows.set(row.value.key, row);
      state.loaded = true;
      status.textContent = '';
      restore(state);
    } catch {
      if (!current(state)) return;
      state.db?.close();
      state.db = undefined;
      state.failed = true;
      retry.hidden = false;
      status.textContent = 'Device collections unavailable. Check your session or storage and retry.';
    }
    if (current(state)) render();
  }
  const comparison = root.querySelector('[data-resource-comparison]');
  const openedDate = new Intl.DateTimeFormat(undefined, {
    day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit', timeZoneName: 'short',
  });
  function describeVersion(value) {
    const opened = value.openedAt ? openedDate.format(new Date(value.openedAt)) : 'never';
    return (value.saved ? 'Bookmarked' : 'No bookmark') + ' · Last opened ' + opened;
  }
  function showConflict() {
    const conflicts = [...pending.values()].filter(op => op.conflict);
    selectedConflict = conflicts[0];
    conflict.hidden = !selectedConflict;
    comparison.replaceChildren();
    if (!selectedConflict) return;
    comparison.tabIndex = -1;
    const mine = selectedConflict.value;
    const title = document.createElement('strong');
    title.textContent = catalog.get(mine.key).element.querySelector('h3').textContent;
    comparison.append(title);
    comparison.append(conflicts.length === 1 ? '1 change needs review' : conflicts.length + ' changes need review');
    for (const [label, version] of [['On device', selectedConflict.conflict.value], ['If you keep your change', mine]]) {
      const line = document.createElement('span');
      const heading = document.createElement('strong');
      heading.textContent = label;
      line.append(heading, describeVersion(version));
      comparison.append(line);
    }
  }
  async function write(state, op) {
    if (!current(state) || op.busy || op.conflict) return;
    op.busy = true;
    op.failed = false;
    try {
      const outcome = await state.db.save({
        id: idFor(op.value.key), kind: KIND, revision: op.revision, opId: op.id, value: op.value,
      });
      if (!current(state)) return;
      if (outcome.status === 'conflict') {
        if (!validRow(outcome.current)) throw Error('Invalid device revision');
        const latest = outcome.current.value;
        // Explicitly resolving one action must not roll back an independent edit in another tab.
        if (op.field === 'saved') {
          op.value = { ...op.value, openedAt: latest.openedAt };
        } else if (op.field === 'openedAt') {
          const newer = latest.openedAt && Date.parse(latest.openedAt) > Date.parse(op.value.openedAt);
          op.value = { ...op.value, saved: latest.saved, openedAt: newer ? latest.openedAt : op.value.openedAt };
        }
        op.conflict = outcome.current;
        rows.set(op.value.key, op.conflict);
        showConflict();
        status.textContent = 'A newer device revision is available. Review both versions.';
      } else {
        pending.delete(op.value.key);
        rows.set(op.value.key, outcome.record);
        status.textContent = 'Saved on this device.';
      }
    } catch {
      if (!current(state)) return;
      op.failed = true;
      status.textContent = 'Could not write the device record. Retry to keep the same change.';
    } finally {
      if (current(state)) {
        op.busy = false;
        preserve(state);
        retry.hidden = ![...pending.values()].some(operation => operation.failed);
        render();
      }
    }
  }
  function record(card, bookmark) {
    const state = session;
    if (!state?.db || !current(state) || pending.has(card.key)) return;
    const row = rows.get(card.key);
    const previous = row?.value || { key: card.key, saved: false, openedAt: null };
    const next = { ...previous, ...(bookmark ? { saved: !previous.saved } : { openedAt: new Date().toISOString() }) };
    const op = { id: crypto.randomUUID(), field: bookmark ? 'saved' : 'openedAt', revision: row?.revision || 0, value: next };
    pending.set(card.key, op);
    preserve(state);
    write(state, op);
  }
  function resolve(useSaved) {
    const state = session, op = selectedConflict;
    if (!state?.db || !current(state) || !op) return;
    if (useSaved) {
      pending.delete(op.value.key);
      status.textContent = 'Using the saved device revision.';
    } else {
      op.revision = op.conflict.revision;
      op.conflict = undefined;
      op.id = crypto.randomUUID();
      write(state, op);
    }
    const restoreFocus = conflict.contains(document.activeElement);
    preserve(state);
    showConflict();
    if (!restoreFocus) return;
    if (selectedConflict) {
      // A held Enter key must not resolve another resource before it is reviewed.
      comparison.focus();
      return;
    }
    const card = catalog.get(op.value.key).element;
    if (card.hidden) {
      results.tabIndex = -1;
      results.focus();
    } else {
      card.querySelector('[data-resource-bookmark]').focus();
    }
  }

  form.hidden = false;
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', () => { limit = LIMIT; writeUrl(); render(); });
  form.addEventListener('reset', () => queueMicrotask(() => { limit = LIMIT; writeUrl(); render(); }));
  root.addEventListener('click', event => {
    const button = event.target.closest('[data-resource-bookmark], [data-resource-open]');
    if (!button) return;
    const card = catalog.get(button.closest('[data-resource-card]').dataset.resourceCard);
    if (card.kind !== 'discovery') record(card, button.hasAttribute('data-resource-bookmark'));
  });
  more.addEventListener('click', () => {
    const firstHidden = cards.filter(card => !card.element.hidden).length;
    limit += LIMIT;
    render();
    if (more.hidden) results.tabIndex = -1;
    if (more.hidden && firstHidden) results.focus();
  });
  retry.addEventListener('click', () => {
    if (!session?.db) load();
    else for (const op of pending.values()) if (op.failed) write(session, op);
  });
  root.querySelector('[data-resource-current]').addEventListener('click', () => resolve(true));
  root.querySelector('[data-resource-mine]').addEventListener('click', () => resolve(false));
  window.addEventListener('popstate', () => { limit = LIMIT; readUrl(); render(); });
  window.addEventListener('storage', event => { if (!event.key || event.key === SESSION) load(); });
  window.addEventListener('pagehide', clear);
  window.addEventListener('pageshow', event => {
    if (event.persisted) { readUrl(); load(); }
  });
  readUrl();
  load();
}
