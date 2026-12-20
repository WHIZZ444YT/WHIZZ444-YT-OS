import { ownerFor, SESSION, sessionToken } from './academy-dashboard.mjs';
import { isLearningUser, openLearningRecords } from './learning-records.mjs';

const KIND = 'model-study';
const PAGE = 5;
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const empty = () => ({ purpose: 'education', checks: [], notes: '', bookmark: false });

function validSnapshot(value, count) {
  return value && ['education', 'research'].includes(value.purpose) &&
    Array.isArray(value.checks) && value.checks.length <= count &&
    value.checks.every((n, i) => Number.isInteger(n) && n > (value.checks[i - 1] || 0) && n <= count) &&
    typeof value.bookmark === 'boolean' && typeof value.notes === 'string' && value.notes.length <= 4000;
}

async function modelUuid(key) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ict-model-study:' + key)));
  const hex = [...bytes.slice(0, 16)].map(value => value.toString(16).padStart(2, '0')).join('');
  return hex.replace(/^(........)(....)(....)(....)/, '$1-$2-$3-$4-');
}

function recordPanel(root) {
  const key = root.dataset.modelRecord;
  const form = root.querySelector('form');
  const control = selector => root.querySelector('[data-model-' + selector + ']');
  const fields = form.elements;
  const boxes = [...form.querySelectorAll('[name^="check-"]')];
  const conflict = control('conflict');
  const list = control('revisions').querySelector('ol');
  const submit = form.querySelector('[type="submit"]');
  let active, timer;

  const tell = value => { control('status').textContent = value; };
  const current = session => active === session && session.token === sessionToken();
  const take = () => ({
    purpose: fields.purpose.value, checks: boxes.flatMap((box, i) => box.checked ? [i + 1] : []),
    notes: fields.notes.value, bookmark: fields.bookmark.checked,
  });
  function updateProgress() {
    const progress = control('progress');
    if (!progress) return;
    const selected = boxes.filter(box => box.checked).length;
    progress.value = selected;
    control('count').textContent = selected + ' of ' + boxes.length + ' checklist items selected';
  }
  function paint(value) {
    fields.purpose.value = value.purpose;
    fields.notes.value = value.notes;
    fields.bookmark.checked = value.bookmark;
    boxes.forEach((box, i) => { box.checked = value.checks.includes(i + 1); });
    updateProgress();
  }
  function validRow(row) {
    return row?.kind === KIND && !row.tombstone && row.value?.key === key &&
      Array.isArray(row.value.revisions) && row.value.revisions.length === row.revision &&
      row.value.revisions.every(item => Number.isFinite(Date.parse(item?.at)) && validSnapshot(item?.snapshot, boxes.length));
  }
  const latest = session => session.row?.value.revisions.at(-1).snapshot ?? empty();
  const tabKey = session => 'fios.academy.model-draft.v1.' + session.owner + '.' + key;

  function draft(session) {
    try { return JSON.parse(sessionStorage.getItem(tabKey(session))); }
    catch { return undefined; }
  }
  function flush() {
    clearTimeout(timer);
    const session = active;
    if (!session?.db || !current(session) || form.hidden || !session.dirty) return;
    try {
      sessionStorage.setItem(tabKey(session), JSON.stringify({
        snapshot: take(), revision: session.base, pending: session.pending,
      }));
    } catch { tell('The tab could not keep this draft. Save the record before leaving.'); }
  }
  function forget(session) {
    try { sessionStorage.removeItem(tabKey(session)); } catch { /* A committed save remains valid. */ }
  }

  function summary(value) {
    const text = document.createElement('p');
    const checked = value.checks.map(n => boxes[n - 1].nextElementSibling.textContent);
    text.textContent = (value.purpose === 'research' ? 'Research' : 'Education') +
      (value.bookmark ? ' · Bookmarked' : ' · No bookmark') +
      ' · Confirmed checks: ' + (checked.join(' / ') || 'none') +
      (value.notes ? ' · Notes: ' + value.notes : ' · No notes');
    return text;
  }
  function history(session) {
    const revisions = session.row?.value.revisions ?? [];
    const rows = revisions.slice(-session.limit).reverse().map((item, i) => {
      const li = document.createElement('li');
      const heading = document.createElement('b');
      heading.textContent = 'Revision ' + (revisions.length - i) + ' · ' + new Date(item.at).toLocaleString();
      li.append(heading, summary(item.snapshot));
      return li;
    });
    list.replaceChildren(...rows);
    control('empty').hidden = Boolean(rows.length);
    control('more').hidden = revisions.length <= session.limit;
    control('revisions').hidden = false;
  }
  function showConflict(session) {
    control('saved').replaceChildren(summary(latest(session)));
    conflict.hidden = false;
    submit.disabled = true;
    tell('A newer saved revision is available. Choose which draft to use.');
  }
  function clear() {
    const session = active;
    active = undefined;
    clearTimeout(timer);
    session?.request.abort();
    session?.db?.close();
    paint(empty());
    list.replaceChildren();
    control('saved').replaceChildren();
    conflict.hidden = form.hidden = control('revisions').hidden = control('retry').hidden = true;
    submit.disabled = false;
    tell('Open to load your device record.');
  }

  async function open() {
    if (active && current(active) && active.db) return;
    clear();
    const session = active = { token: sessionToken(), request: new AbortController(), limit: PAGE };
    tell('Checking the learning session.');
    try {
      session.owner = await ownerFor(session.token, session.request.signal);
      if (!current(session)) return;
      session.id = await modelUuid(key);
      const db = await openLearningRecords(session.owner);
      if (!current(session)) { db.close(); return; }
      session.db = db;
      const row = await db.get(session.id);
      if (!current(session)) return;
      if (row && !validRow(row)) throw new Error('Invalid existing model record');
      session.row = row;
      session.base = row?.revision ?? 0;
      paint(latest(session));
      const savedDraft = draft(session);
      if (validSnapshot(savedDraft?.snapshot, boxes.length) && Number.isInteger(savedDraft.revision) && savedDraft.revision >= 0) {
        if (!equal(savedDraft.snapshot, latest(session)) || savedDraft.revision === session.base) {
          session.dirty = true;
          session.base = savedDraft.revision;
          paint(savedDraft.snapshot);
          const pending = savedDraft.pending;
          if (pending && isLearningUser(pending.opId) && validSnapshot(pending.snapshot, boxes.length) &&
              Number.isFinite(Date.parse(pending.at)) && pending.revision === session.base &&
              row?.opId !== pending.opId) session.pending = pending;
        } else forget(session);
      }
      form.hidden = false;
      history(session);
      if (session.dirty && session.base !== (row?.revision ?? 0)) {
        if (savedDraft.pending?.opId === row?.opId) {
          session.base = row.revision;
          flush();
        } else showConflict(session);
      }
      if (conflict.hidden) tell(session.dirty ? 'Device draft restored.' :
        row ? 'Saved on this device.' : 'Start a checklist or add notes for this model.');
    } catch {
      if (!current(session)) return;
      session.db?.close();
      session.db = undefined;
      tell('Study records are unavailable. Check your session or device storage and retry.');
      control('retry').hidden = false;
    }
  }

  async function save() {
    const session = active;
    if (!session?.db || !current(session) || !conflict.hidden || session.saving) return;
    const snapshot = take();
    if (!validSnapshot(snapshot, boxes.length)) return;
    if (!session.pending && equal(snapshot, latest(session))) {
      session.dirty = false;
      forget(session);
      tell(session.row ? 'Saved on this device.' : 'Add a checklist selection, bookmark or note before saving.');
      return;
    }
    const operation = session.pending ??= {
      opId: crypto.randomUUID(), snapshot, revision: session.base, at: new Date().toISOString(),
    };
    session.dirty = true;
    flush();
    session.saving = submit.disabled = true;
    tell('Saving study record.');
    try {
      const result = await session.db.save({
        kind: KIND, id: session.id, revision: operation.revision, opId: operation.opId,
        value: { key, revisions: [...(session.row?.value.revisions ?? []), { at: operation.at, snapshot: operation.snapshot }] },
      });
      if (!current(session)) return;
      session.pending = undefined;
      if (result.status === 'conflict') {
        if (!validRow(result.current)) throw new Error('Invalid saved revision');
        session.row = result.current;
        history(session);
        flush();
        showConflict(session);
        return;
      }
      session.row = result.record;
      session.base = result.record.revision;
      session.dirty = !equal(take(), latest(session));
      if (session.dirty) flush();
      else forget(session);
      history(session);
      tell(session.dirty ? 'Previous edit saved on this device. Save your newer draft when ready.' : 'Saved on this device.');
    } catch {
      if (current(session)) tell('Could not save. Your draft is still open. Use Save study record to retry.');
    } finally {
      if (current(session)) {
        session.saving = false;
        submit.disabled = !conflict.hidden;
      }
    }
  }
  function resolve(useSaved) {
    const session = active;
    if (!session?.db || !current(session)) return;
    session.base = session.row?.revision ?? 0;
    session.pending = undefined;
    if (useSaved) paint(latest(session));
    session.dirty = !useSaved;
    if (useSaved) forget(session);
    else flush();
    conflict.hidden = true;
    submit.disabled = false;
    tell(useSaved ? 'Saved on this device.' : 'Draft kept. Save it as a new revision when ready.');
    submit.focus();
  }

  root.addEventListener('toggle', () => { if (root.open) open(); else flush(); });
  form.addEventListener('input', event => {
    if (boxes.includes(event.target)) updateProgress();
    if (!active || !current(active)) return;
    active.dirty = true;
    clearTimeout(timer);
    timer = setTimeout(flush, 300);
    if (conflict.hidden) tell('Draft edited. Save to add a revision.');
  });
  form.addEventListener('submit', event => { event.preventDefault(); save(); });
  control('retry').addEventListener('click', open);
  control('use-saved').addEventListener('click', () => resolve(true));
  control('keep').addEventListener('click', () => resolve(false));
  control('more').addEventListener('click', () => {
    if (!active || !current(active)) return;
    active.limit += PAGE;
    history(active);
    if (control('more').hidden) {
      list.tabIndex = -1;
      list.focus();
    }
  });
  return { open, clear, flush, root };
}

const panels = [...document.querySelectorAll('[data-model-record]')].map(recordPanel);
function revealSelected() {
  const fragment = location.hash.slice(1);
  if (!/^model-[a-z0-9-]+$/.test(fragment)) return;
  const section = document.getElementById(fragment);
  if (section?.matches('details[data-model-detail]')) section.open = true;
}
function reset() {
  panels.forEach(panel => { panel.clear(); if (panel.root.open) panel.open(); });
}
window.addEventListener('hashchange', revealSelected);
window.addEventListener('storage', event => { if (!event.key || event.key === SESSION) reset(); });
window.addEventListener('pagehide', () => panels.forEach(panel => { panel.flush(); panel.clear(); }));
window.addEventListener('pageshow', event => { if (event.persisted) reset(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) panels.forEach(panel => panel.flush());
});
revealSelected();
