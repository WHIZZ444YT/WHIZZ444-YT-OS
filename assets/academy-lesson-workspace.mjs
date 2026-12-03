import { ownerFor, SESSION, sessionToken } from './academy-dashboard.mjs';
import { openLearningRecords } from './learning-records.mjs';

const KIND = 'lesson-draft';
const MAX_DRAFT_LENGTH = 12000;

export async function draftId(lesson) {
  const data = new TextEncoder().encode('fios:academy:lesson-draft:' + lesson);
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  return Array.from(hash.slice(0, 16), (byte, i) =>
    ([4, 6, 8, 10].includes(i) ? '-' : '') + byte.toString(16).padStart(2, '0')).join('');
}

function mount(root) {
  const outline = root.querySelector('[data-lesson-outline]');
  const links = [...outline.querySelectorAll('a')];
  const selected = () => {
    for (const link of links) {
      if (link.getAttribute('href') === location.hash) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  };
  selected();

  const drafts = root.querySelector('[data-lesson-drafts]');
  const get = name => drafts.querySelector('[data-draft-' + name + ']');
  const editor = get('editor');
  const note = get('note');
  const assignment = get('assignment');
  const status = get('status');
  const retry = get('retry');
  const conflict = get('conflict');
  const lesson = root.dataset.academyLesson;
  const version = Number(root.dataset.contentVersion);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(lesson) || !Number.isSafeInteger(version) || version < 1) return;
  let loading, active, timer;
  const values = () => ({ lesson, version, note: note.value, assignment: assignment.value });
  const sameText = (a, b) => a.note === b.note && a.assignment === b.assignment;
  const current = state => active === state && state.token === sessionToken();
  const dirty = state => state && !sameText(values(), state.saved);
  const empty = () => ({ lesson, version, note: '', assignment: '' });

  function decode(record) {
    if (!record) return empty();
    if (record.kind === KIND && record.tombstone === true) return empty();
    const data = record.value;
    if (record.kind !== KIND || data?.lesson !== lesson ||
        !Number.isSafeInteger(data.version) || data.version < 1 ||
        ![data.note, data.assignment].every(text => typeof text === 'string' && text.length <= MAX_DRAFT_LENGTH)) {
      throw new Error('Invalid draft record');
    }
    return data;
  }

  function show(data) {
    note.value = data.note;
    assignment.value = data.assignment;
  }

  function hideConflict() {
    conflict.hidden = true;
    get('other-note').textContent = '';
    get('other-assignment').textContent = '';
  }

  function clear() {
    clearTimeout(timer);
    loading?.abort();
    if (active) active.db.close();
    active = null;
    show(empty());
    hideConflict();
    editor.hidden = retry.hidden = true;
    status.textContent = 'Checking drafts.';
  }

  async function load() {
    clear();
    const request = new AbortController();
    loading = request;
    const token = sessionToken();
    const timeout = setTimeout(() => request.abort(), 8000);
    let db;
    try {
      const owner = await ownerFor(token, request.signal);
      if (request.signal.aborted) throw new Error('Draft request timed out');
      if (loading !== request || token !== sessionToken()) return;
      const id = await draftId(lesson);
      db = await openLearningRecords(owner);
      const record = await db.get(id);
      if (request.signal.aborted) throw new Error('Draft request timed out');
      if (loading !== request || token !== sessionToken()) return;
      const saved = decode(record);
      active = { token, id, db, saved, revision: record?.revision ?? 0 };
      db = undefined;
      show(saved);
      editor.hidden = false;
      status.textContent = !record ? 'Start a draft when you are ready.' : saved.version !== version
        ? 'Loaded a draft from an earlier lesson version. Review it against the current assignment.'
        : 'Saved on this device.';
    } catch {
      if (loading !== request || token !== sessionToken()) return;
      status.textContent = 'Drafts unavailable. Retry loading them or continue studying.';
      retry.hidden = false;
    } finally {
      clearTimeout(timeout);
      db?.close();
    }
  }

  async function save(state) {
    clearTimeout(timer);
    if (!state || !current(state) || state.busy || state.other || !dirty(state)) return;
    const value = values();
    if (!state.pending || !sameText(state.pending.value, value)) {
      state.pending = { id: state.id, kind: KIND, revision: state.revision, opId: crypto.randomUUID(), value };
    }
    state.busy = true;
    status.textContent = 'Saving drafts.';
    let committed = false;
    try {
      const result = await state.db.save(state.pending);
      if (!current(state)) return;
      state.pending = null;
      if (result.status === 'conflict') {
        const saved = decode(result.current);
        state.other = { saved, revision: result.current?.revision ?? 0 };
        get('other-note').textContent = saved.note;
        get('other-assignment').textContent = saved.assignment;
        conflict.hidden = false;
        status.textContent = 'Review the two drafts before saving.';
        return;
      }
      state.revision = result.record.revision;
      state.saved = value;
      status.textContent = 'Saved on this device.';
      committed = true;
    } catch {
      if (current(state)) status.textContent = 'Could not save drafts. Your edits are still here. Try Save drafts again.';
    } finally {
      state.busy = false;
      if (committed && current(state) && dirty(state)) save(state);
    }
  }

  editor.addEventListener('input', () => {
    const state = active;
    if (!state || state.other) return;
    status.textContent = dirty(state) ? 'Draft edits pending.' : 'Saved on this device.';
    clearTimeout(timer);
    timer = setTimeout(() => save(state), 450);
  });
  retry.addEventListener('click', load);
  get('save').addEventListener('click', () => save(active));
  function resolveConflict(useSaved) {
    const state = active;
    if (!state?.other || !current(state)) return;
    const { saved, revision } = state.other;
    state.other = null;
    state.saved = saved;
    state.revision = revision;
    hideConflict();
    if (useSaved) show(saved);
    status.textContent = 'Saved on this device.';
    if (!useSaved) save(state);
  }
  get('use-saved').addEventListener('click', () => resolveConflict(true));
  get('use-mine').addEventListener('click', () => resolveConflict(false));
  window.addEventListener('hashchange', () => { selected(); save(active); });
  window.addEventListener('storage', event => { if (!event.key || event.key === SESSION) load(); });
  window.addEventListener('pageshow', event => { if (event.persisted) load(); });
  window.addEventListener('pagehide', () => { save(active); clear(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(active); });
  window.addEventListener('beforeunload', event => {
    if (active && current(active) && (dirty(active) || active.busy)) {
      save(active);
      event.preventDefault();
      event.returnValue = '';
    }
  });
  load();
}

const root = document.querySelector('main.academy-workspace[data-academy-lesson]');
if (root) mount(root);
