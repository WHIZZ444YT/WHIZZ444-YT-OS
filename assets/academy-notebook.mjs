import { ownerFor, SESSION, sessionToken } from './academy-dashboard.mjs';
import { isLearningUser, openLearningRecords } from './learning-records.mjs';
import { noteLink, renderNoteMarkdown } from './academy-notebook-markdown.mjs';

const KIND = 'learning-note';
const PAGE_SIZE = 25;
const MAX_IMAGE = 384 * 1024;
const mimeTypes = ['image/png', 'image/jpeg', 'image/webp'];
const imageData = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
const template = ['Concept', 'Lesson', 'Key Understanding', 'Important Rules', 'Bullish Example',
  'Bearish Example', 'Invalidation', 'Common Mistakes', 'Chart Observations', 'Questions',
  'Personal Interpretation', 'Next Review'].map(heading => '## ' + heading).join('\n\n');

const root = document.querySelector('[data-notebook]');
if (root) mountNotebook(root);

function mountNotebook(root) {
  const get = key => root.querySelector('[data-' + key + ']');
  const form = get('note-form');
  const fields = form.elements;
  const catalog = JSON.parse(get('notebook-catalog').textContent);
  const byId = new Map(catalog.map(item => [item.id, item]));
  const scope = new URL(location.href).searchParams.get('lesson');
  const lesson = catalog.find(item => item.lessonId === scope && ['Concepts', 'Entry models'].includes(item.kind));
  const ui = get('notebook-ui');
  const status = get('notebook-status');
  const saveStatus = get('note-save-status');
  const retry = get('notebook-retry');
  const list = get('note-list');
  const filter = get('note-filter');
  const blank = () => ({
    lessonId: lesson?.lessonId || null, context: lesson?.id || '', related: '', video: '', seconds: null,
    title: '', body: '', tags: [], screenshot: null, pinned: false, favorite: false, archived: false, deletedAt: null,
  });
  let session, selected, request, debounce, visible = PAGE_SIZE;

  function option(select, label, value) {
    select.append(new Option(label, value));
  }
  for (const kind of new Set(catalog.map(item => item.kind))) option(filter, kind, kind);
  for (const item of catalog) {
    option(fields.context, item.kind + ' — ' + item.title, item.id);
    if (['Concepts', 'Entry models'].includes(item.kind)) option(fields.related, item.title, item.id);
    if (item.kind === 'Videos') option(fields.video, item.title, item.id);
  }
  get('note-scope-label').hidden = !lesson;
  get('note-scope').checked = !!lesson;

  const current = (owner = session) => !!owner && owner === session && owner.token === sessionToken();
  const keyPrefix = owner => 'fios.academy.notebook-draft.v1.' + owner.owner + '.';
  const recordKey = (owner, id) => keyPrefix(owner) + id;
  const hasContent = value => value.title.trim() || value.body.trim() || value.tags.length ||
    value.screenshot || value.related || value.video || value.favorite || value.pinned || value.archived;
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  function validScreenshot(image) {
    return image === null || typeof image?.name === 'string' && image.name.length <= 180 &&
      typeof image.data === 'string' && image.data.length <= MAX_IMAGE * 4 / 3 + 100 && imageData.test(image.data);
  }
  function validate(value) {
    return value && typeof value.title === 'string' && value.title.length <= 120 &&
      typeof value.body === 'string' && value.body.length <= 24000 &&
      Array.isArray(value.tags) && value.tags.length <= 12 &&
      value.tags.every(tag => typeof tag === 'string' && tag.length <= 32) &&
      typeof value.context === 'string' && (!value.context || byId.has(value.context)) &&
      typeof value.related === 'string' && (!value.related || ['Concepts', 'Entry models'].includes(byId.get(value.related)?.kind)) &&
      typeof value.video === 'string' && (!value.video || byId.get(value.video)?.kind === 'Videos') &&
      (value.seconds === null || value.video && Number.isSafeInteger(value.seconds) && value.seconds >= 0) &&
      value.lessonId === (byId.get(value.context)?.lessonId || null) &&
      validScreenshot(value.screenshot) &&
      ['pinned', 'favorite', 'archived'].every(key => typeof value[key] === 'boolean') && value.deletedAt === null;
  }
  function rowEntry(row) {
    return { id: row.id, value: row.value, revision: row.revision, updatedAt: row.updatedAt };
  }

  function readDrafts(owner) {
    try {
      const prefix = keyPrefix(owner);
      for (const key of Object.keys(sessionStorage).filter(key => key.startsWith(prefix))) {
        try {
          const id = key.slice(prefix.length);
          const entry = JSON.parse(sessionStorage.getItem(key));
          if (!isLearningUser(id) || !Number.isSafeInteger(entry?.revision) || entry.revision < 0 ||
              !validate(entry.value) || !hasContent(entry.value) && !entry.revision) continue;
          const pending = entry.pending;
          entry.pending = pending?.id === id && pending.kind === KIND && isLearningUser(pending.opId) &&
            pending.revision === entry.revision && validate(pending.value) ? pending : null;
          owner.drafts.set(id, { ...entry, id, dirty: true, recoverable: true });
        } catch { /* Keep malformed stored drafts untouched. */ }
      }
    } catch { /* The editor can remain available when session storage is denied. */ }
  }
  function stage(owner, entry) {
    if (!current(owner)) return;
    owner.drafts.set(entry.id, entry);
    entry.recoverable = false;
    try {
      sessionStorage.setItem(recordKey(owner, entry.id), JSON.stringify({
        value: entry.value, revision: entry.revision, pending: entry.pending,
      }));
      entry.recoverable = true;
    } catch { /* Retain the unsaved input in memory. */ }
  }
  function unstage(owner, id) {
    owner.drafts.delete(id);
    try { sessionStorage.removeItem(recordKey(owner, id)); } catch { /* An acknowledged save is still durable. */ }
  }

  function announce(message, recovery = false) {
    saveStatus.textContent = message;
    get('note-recovery').hidden = !recovery;
  }
  function displayDate(date) {
    get('note-updated').textContent = date && Number.isFinite(Date.parse(date))
      ? 'Last edited ' + new Date(date).toLocaleString() : 'No saved edit yet.';
  }
  function renderList() {
    if (!current()) return;
    const all = new Map(session.rows);
    for (const [id, entry] of session.drafts) if (hasContent(entry.value) || entry.revision) all.set(id, entry);
    const term = get('note-search').value.trim().toLocaleLowerCase();
    const archive = get('note-archive').value;
    const rows = [...all.values()].filter(({ value }) =>
      (!filter.value || byId.get(value.context)?.kind === filter.value) &&
      (!get('note-scope').checked || value.lessonId === lesson?.lessonId) &&
      (!get('note-favorites').checked || value.favorite) &&
      (archive === 'all' || value.archived === (archive === 'archived')) &&
      (!term || [value.title, value.body, ...value.tags].some(text => text.toLocaleLowerCase().includes(term))));
    rows.sort((a, b) => Number(b.value.pinned) - Number(a.value.pinned) || (b.updatedAt || '').localeCompare(a.updatedAt || ''));
    const items = rows.slice(0, visible).map(entry => {
      const li = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.noteId = entry.id;
      button.textContent = entry.value.title.trim() || 'Untitled note';
      if (selected?.id === entry.id) button.setAttribute('aria-current', 'true');
      const tags = [entry.value.pinned ? 'Pinned' : '', entry.value.favorite ? 'Favorite' : '',
        entry.value.archived ? 'Archived' : '', ...entry.value.tags].filter(Boolean);
      li.append(button);
      if (tags.length) {
        const summary = document.createElement('small');
        summary.textContent = tags.join(' · ');
        li.append(summary);
      }
      return li;
    });
    const focus = list.contains(document.activeElement) ? document.activeElement.dataset.noteId : null;
    list.replaceChildren(...items);
    if (focus) list.querySelector('[data-note-id="' + focus + '"]')?.focus();
    get('note-count').textContent = rows.length ? 'Showing ' + items.length + ' of ' + rows.length + ' notes.' : 'No matching notes.';
    get('note-more').hidden = rows.length <= visible;
  }

  function reference(text, raw) {
    const href = noteLink(raw);
    if (!href) return null;
    const li = document.createElement('li'), a = document.createElement('a');
    a.href = href;
    a.textContent = text;
    li.append(a);
    return li;
  }
  function renderDetail(value) {
    renderNoteMarkdown(get('note-preview'), value.body);
    const context = byId.get(value.context);
    const related = byId.get(value.related);
    const video = byId.get(value.video);
    const back = get('note-back');
    back.href = value.lessonId ? '/ict-futures/academy/' + value.lessonId + '.html' : context?.href || '/academy/';
    back.textContent = value.lessonId ? 'Back to lesson' : context ? 'Open linked topic' : 'Back to Academy';
    get('note-legacy').hidden = !value.lessonId;
    const links = [];
    if (context) links.push(reference(context.title, context.href));
    if (related) links.push(reference('Related concept · ' + related.title, related.href));
    if (video) {
      links.push(reference('Video context · ' + video.title, video.href));
      const url = new URL(video.watch);
      if (value.seconds !== null) {
        url.hash = '';
        url.searchParams.delete('start');
        url.searchParams.set('t', String(value.seconds) + 's');
      }
      links.push(reference(value.seconds === null ? 'Open video source' : 'Open saved timestamp · ' + value.seconds + ' seconds', url.href));
    }
    get('note-references').replaceChildren(...links.filter(Boolean));
    const image = get('note-image');
    const img = image.querySelector('img');
    image.hidden = !value.screenshot;
    if (value.screenshot) img.src = value.screenshot.data;
    else img.removeAttribute('src');
    get('note-image-name').textContent = value.screenshot?.name || '';
  }
  function fill(entry) {
    const value = entry.value;
    for (const key of ['title', 'body', 'context', 'related', 'video']) fields[key].value = value[key];
    fields.tags.value = value.tags.join(', ');
    fields.seconds.value = value.seconds ?? '';
    fields.screenshot.value = '';
    for (const key of ['pinned', 'favorite', 'archived']) fields[key].checked = value[key];
    renderDetail(value);
    displayDate(entry.updatedAt);
  }
  function showConflict(entry, row) {
    entry.conflict = { row };
    if (selected !== entry) return;
    get('note-other').textContent = row?.tombstone ? 'This note was deleted.' : row?.value
      ? row.value.title + '\n\n' + row.value.body : 'There is no saved version.';
    get('note-conflict').hidden = false;
    announce('Your draft was recovered. Review the saved version before choosing which to keep.');
  }

  function renderSelection(id, fresh = false) {
    if (!current()) return;
    flush();
    const stored = session.rows.get(id);
    selected = session.drafts.get(id) || (stored ? rowEntry(stored) :
      fresh ? { id: crypto.randomUUID(), value: blank(), revision: 0 } : null);
    const url = new URL(location.href);
    if (selected) url.searchParams.set('note', selected.id);
    else url.searchParams.delete('note');
    history.replaceState(history.state, '', url);
    get('note-empty').hidden = !!selected;
    get('note-editor').hidden = !selected;
    get('note-conflict').hidden = true;
    get('note-other').textContent = '';
    if (selected) {
      fill(selected);
      if (selected.conflict) showConflict(selected, selected.conflict.row);
      else if (selected.dirty) announce('Recovered a local draft. Save to keep your edits.', true);
      else announce(selected.revision ? 'Saved on this device.' : 'New draft.');
    }
    renderList();
  }

  function capture() {
    if (!selected || !current()) return;
    const entry = selected;
    const context = fields.context.value;
    const video = fields.video.value;
    const invalidTime = fields.seconds.validity.badInput || fields.seconds.value !== '' &&
      (!Number.isSafeInteger(fields.seconds.valueAsNumber) || fields.seconds.valueAsNumber < 0);
    const value = {
      ...entry.value,
      lessonId: byId.get(context)?.lessonId || null, context, video, related: fields.related.value,
      seconds: video ? invalidTime ? entry.value.seconds : fields.seconds.value === '' ? null : fields.seconds.valueAsNumber : null,
      title: fields.title.value, body: fields.body.value,
      tags: [...new Set(fields.tags.value.split(',').map(tag => tag.trim().slice(0, 32)).filter(Boolean))].slice(0, 12),
      pinned: fields.pinned.checked, favorite: fields.favorite.checked, archived: fields.archived.checked,
    };
    if (!validate(value)) return;
    entry.value = value;
    entry.invalidTime = !!video && invalidTime;
    const original = session.rows.get(entry.id)?.value || blank();
    entry.dirty = !!entry.pending || !same(original, value);
    if (entry.dirty && (entry.revision || hasContent(value))) stage(session, entry);
    if (!entry.dirty) unstage(session, entry.id);
    announce(entry.invalidTime ? 'Enter a whole nonnegative timestamp or clear the field.'
      : entry.conflict ? 'Review the saved version before saving.'
        : entry.dirty ? 'Draft edits pending.' : entry.revision ? 'Saved on this device.' : 'New draft.');
    clearTimeout(debounce);
    debounce = setTimeout(flush, 500);
  }

  async function getDatabase(owner) {
    if (!owner.opening && !owner.db) owner.opening = openLearningRecords(owner.owner).then(db => {
      if (!current(owner)) { db.close(); throw new Error('Session changed'); }
      owner.db = db;
      return db;
    }).finally(() => { owner.opening = null; });
    return owner.db || owner.opening;
  }

  async function save(entry, owner) {
    if (!current(owner) || !entry?.dirty || entry.invalidTime || entry.busy || entry.conflict ||
        (!entry.revision && !hasContent(entry.value))) return;
    entry.busy = true;
    const mutation = entry.pending || {
      id: entry.id, kind: KIND, revision: entry.revision, opId: crypto.randomUUID(), value: entry.value,
    };
    entry.pending = mutation;
    stage(owner, entry);
    if (selected === entry) announce('Saving on this device.');
    let again = false;
    try {
      const db = await getDatabase(owner);
      if (!current(owner)) return;
      const result = await db.save(mutation);
      if (!current(owner)) return;
      entry.pending = null;
      if (result.status === 'conflict') {
        stage(owner, entry);
        showConflict(entry, result.current);
        return;
      }
      owner.rows.set(entry.id, result.record);
      entry.revision = result.record.revision;
      entry.updatedAt = result.record.updatedAt;
      entry.dirty = !same(entry.value, mutation.value);
      if (entry.dirty) stage(owner, entry);
      else unstage(owner, entry.id);
      if (selected === entry) {
        displayDate(entry.updatedAt);
        announce(entry.dirty ? 'Draft edits pending.' : 'Saved on this device.');
      }
      renderList();
      again = entry.dirty;
    } catch {
      if (current(owner) && selected === entry) announce('Could not save. Your draft is still here. Retry Save note.', true);
    } finally {
      entry.busy = false;
      if (again) save(entry, owner);
    }
  }

  function flush() {
    clearTimeout(debounce);
    if (!current() || !selected) return;
    renderDetail(selected.value);
    save(selected, session);
  }

  async function loadNotebook() {
    clear();
    const token = sessionToken();
    const controller = new AbortController();
    request = controller;
    const timer = setTimeout(() => controller.abort(), 8000);
    status.textContent = 'Checking your learning notebook.';
    let ownerId;
    try {
      ownerId = await ownerFor(token, controller.signal);
    } catch {
      if (request === controller && token === sessionToken()) {
        status.textContent = 'Notebook unavailable. Retry after checking your account session.';
        retry.hidden = false;
      }
      return;
    } finally { clearTimeout(timer); }
    if (request !== controller || token !== sessionToken()) return;
    const owner = session = { owner: ownerId, token, rows: new Map(), drafts: new Map() };
    readDrafts(owner);
    try {
      const db = await getDatabase(owner);
      const records = await db.list(KIND);
      if (!current(owner)) return;
      for (const row of records) if (validate(row.value)) owner.rows.set(row.id, row);
      for (const entry of owner.drafts.values()) {
        const row = owner.rows.get(entry.id) || (entry.revision ? await db.get(entry.id) : null);
        if (!current(owner)) return;
        if (row?.opId === entry.pending?.opId && entry.pending) {
          entry.revision = row.revision;
          entry.updatedAt = row.updatedAt;
          entry.pending = null;
          if (same(row.value, entry.value)) unstage(owner, entry.id);
          else stage(owner, entry);
        } else if ((row?.revision ?? 0) !== entry.revision) showConflict(entry, row);
      }
      status.textContent = ownerId === 'guest' ? 'Device notebook for this browser.' : 'Device notebook for your verified account.';
    } catch {
      if (!current(owner)) return;
      status.textContent = 'Saved notes are unavailable. You can write a draft and retry saving it.';
      retry.hidden = false;
    }
    if (!current(owner)) return;
    ui.hidden = false;
    const url = new URL(location.href);
    const fresh = url.searchParams.get('new') === '1';
    const id = url.searchParams.get('note');
    if (fresh) {
      url.searchParams.delete('new');
      history.replaceState(history.state, '', url);
    }
    renderSelection(fresh ? null : id || owner.drafts.keys().next().value, fresh || !!lesson);
    if (fresh) fields.title.focus();
  }

  function clear() {
    clearTimeout(debounce);
    request?.abort();
    request = null;
    session?.db?.close();
    session = selected = null;
    ui.hidden = retry.hidden = true;
    form.reset();
    list.replaceChildren();
    get('note-search').value = '';
    get('note-other').textContent = '';
    get('note-save-status').textContent = '';
    get('note-image-name').textContent = '';
    get('note-updated').textContent = '';
    get('note-count').textContent = '';
    get('note-back').removeAttribute('href');
    get('note-image').querySelector('img').removeAttribute('src');
    for (const key of ['note-preview', 'note-references']) get(key).replaceChildren();
  }

  function resolveConflict(useSaved) {
    const entry = selected;
    if (!current() || !entry?.conflict || entry.busy) return;
    const { row } = entry.conflict;
    entry.conflict = null;
    entry.pending = null;
    entry.revision = row?.revision ?? 0;
    if (row && !row.tombstone && validate(row.value)) session.rows.set(entry.id, row);
    else session.rows.delete(entry.id);
    get('note-other').textContent = '';
    get('note-conflict').hidden = true;
    if (useSaved) {
      unstage(session, entry.id);
      selected = null;
      renderSelection(entry.id);
    } else {
      entry.dirty = true;
      stage(session, entry);
      flush();
    }
  }

  async function remove() {
    const owner = session, entry = selected;
    if (!current(owner) || !entry || entry.busy || !window.confirm('Delete this note and its draft?')) return;
    try {
      if (entry.revision) {
        entry.busy = true;
        entry.deleteOp ||= crypto.randomUUID();
        const db = await getDatabase(owner);
        const result = await db.remove({ id: entry.id, kind: KIND, revision: entry.revision, opId: entry.deleteOp });
        if (!current(owner)) return;
        entry.deleteOp = null;
        if (result.status === 'conflict') { showConflict(entry, result.current); return; }
      }
      unstage(owner, entry.id);
      owner.rows.delete(entry.id);
      if (selected === entry) {
        // The editor disappears. Respect focus moved elsewhere during the database write.
        const restoreFocus = document.activeElement === document.body ||
          get('note-editor').contains(document.activeElement);
        selected = null;
        renderSelection(null);
        status.textContent = 'Note deleted from this notebook.';
        if (restoreFocus) get('note-new').focus();
      } else renderList();
    } catch { if (current(owner) && selected === entry) announce('Could not delete. The note is still here.', true); }
    finally { entry.busy = false; }
  }

  function exportNotes(all) {
    if (!current()) return;
    const merged = new Map(session.rows);
    for (const [id, entry] of session.drafts) merged.set(id, entry);
    const entries = all ? [...merged.values()] : selected ? [selected] : [];
    const records = entries.filter(entry => validate(entry.value) && (entry.revision || hasContent(entry.value)))
      .map(entry => ({ id: entry.id, revision: entry.revision, updatedAt: entry.updatedAt || null, ...entry.value }));
    if (!records.length) { status.textContent = 'There are no notes to export.'; return; }
    const url = URL.createObjectURL(new Blob([JSON.stringify({ schemaVersion: 1, notes: records }, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = all ? 'academy-notebook.json' : 'academy-note.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  fields.screenshot.addEventListener('change', () => {
    const owner = session, entry = selected, file = fields.screenshot.files[0];
    if (!current(owner) || !entry || !file) return;
    if (!mimeTypes.includes(file.type) || file.size > MAX_IMAGE) {
      announce('Choose a PNG, JPEG or WebP chart screenshot of up to 384 KB.');
      fields.screenshot.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (!current(owner) || selected !== entry) return;
      const screenshot = { name: file.name.slice(0, 180), data: reader.result };
      if (!validScreenshot(screenshot)) return;
      entry.value = { ...entry.value, screenshot };
      capture();
      renderDetail(entry.value);
    };
    reader.onerror = () => { if (current(owner) && selected === entry) announce('Could not read that screenshot.'); };
    reader.readAsDataURL(file);
  });
  for (const event of ['input', 'change']) form.addEventListener(event, e => { if (e.target !== fields.screenshot) capture(); });
  form.addEventListener('focusout', () => save(selected, session));
  form.addEventListener('submit', event => { event.preventDefault(); capture(); flush(); });
  get('note-template').addEventListener('click', () => {
    const body = fields.body.value;
    const next = (body ? body + '\n\n' : '') + template;
    if (next.length > fields.body.maxLength) { announce('The template would exceed the note length.'); return; }
    fields.body.value = next;
    capture();
    fields.body.focus();
  });
  get('note-legacy').addEventListener('click', async () => {
    const owner = session, entry = selected;
    if (!current(owner) || !entry?.value.lessonId) return;
    const lessonId = entry.value.lessonId;
    try {
      const { draftId } = await import('./academy-lesson-workspace.mjs');
      const db = await getDatabase(owner);
      const row = await db.get(await draftId(lessonId));
      if (!current(owner) || selected !== entry || entry.value.lessonId !== lessonId) return;
      const text = row?.value?.note;
      if (row?.kind !== 'lesson-draft' || row.tombstone || row.value.lesson !== lessonId ||
          typeof text !== 'string' || !text.trim()) {
        announce('No earlier lesson draft was found for this learner.');
        return;
      }
      const next = (fields.body.value ? fields.body.value + '\n\n' : '') + text;
      if (next.length > fields.body.maxLength) { announce('The earlier draft would exceed the note length.'); return; }
      fields.body.value = next;
      capture();
      flush();
    } catch { if (current(owner) && selected === entry) announce('The earlier lesson draft could not be loaded.'); }
  });
  get('note-remove-image').addEventListener('click', () => {
    if (!selected || !current()) return;
    selected.value = { ...selected.value, screenshot: null };
    fields.screenshot.value = '';
    capture();
    renderDetail(selected.value);
  });
  get('note-new').addEventListener('click', () => { renderSelection(null, true); fields.title.focus(); });
  list.addEventListener('click', event => {
    const button = event.target.closest('[data-note-id]');
    if (button) renderSelection(button.dataset.noteId);
  });
  for (const key of ['note-search', 'note-filter', 'note-archive', 'note-favorites', 'note-scope']) {
    get(key).addEventListener('input', () => { visible = PAGE_SIZE; renderList(); });
  }
  get('note-more').addEventListener('click', () => { visible += PAGE_SIZE; renderList(); });
  get('note-use-saved').addEventListener('click', () => resolveConflict(true));
  get('note-use-mine').addEventListener('click', () => resolveConflict(false));
  get('note-delete').addEventListener('click', remove);
  get('note-export').addEventListener('click', () => exportNotes(false));
  get('note-export-all').addEventListener('click', () => exportNotes(true));
  get('note-copy').addEventListener('click', async () => {
    if (!current() || !selected) return;
    const entry = selected, owner = session;
    try {
      await navigator.clipboard.writeText(entry.value.body);
      if (current(owner) && selected === entry) announce('Draft body copied.', true);
    } catch {
      if (current(owner) && selected === entry) { fields.body.select(); announce('Draft body selected. Use your copy shortcut.', true); }
    }
  });
  retry.addEventListener('click', () => {
    if (current() && selected?.dirty) flush();
    else loadNotebook();
  });
  window.addEventListener('storage', event => { if (!event.key || event.key === SESSION) loadNotebook(); });
  window.addEventListener('pageshow', event => { if (event.persisted) loadNotebook(); });
  window.addEventListener('pagehide', () => { flush(); clear(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  window.addEventListener('beforeunload', event => {
    if (!current() || ![...session.drafts.values()].some(entry => entry.dirty && !entry.recoverable)) return;
    flush();
    event.preventDefault();
    event.returnValue = '';
  });
  loadNotebook();
}
