import { ownerFor, SESSION, sessionToken } from './academy-dashboard.mjs';
import { isLearningUser, openLearningRecords } from './learning-records.mjs';
import { dateInZone, monthAfter, normalizeReflection, periods, reflectionFields, reviewCounts, validDate } from './academy-journal-model.mjs';

const KIND = 'learning-reflection';
const PAGE_SIZE = 30;
const root = document.querySelector('[data-journal]');
if (root) mount(root);

function mount(root) {
  const get = key => root.querySelector('[data-journal-' + key + ']');
  const form = get('form'), fields = form.elements;
  const lessons = new Map(JSON.parse(get('lessons').textContent).map(item => [item.id, item.title]));
  for (const [id, title] of lessons) {
    fields.concept.add(new Option(title, id));
    fields.lesson.add(new Option(title, id));
    get('concept').add(new Option(title, id));
  }
  const defaultZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  for (const zone of new Set(['UTC', defaultZone, ...(Intl.supportedValuesOf?.('timeZone') || [])])) {
    fields.timeZone.list.append(new Option(zone, zone));
  }
  let session, request, selected, timer, pageSize = PAGE_SIZE, month = dateInZone(defaultZone).slice(0, 7);
  const current = (owner = session) => !!owner && owner === session && owner.token === sessionToken();
  const prefix = owner => 'fios.academy.reflection-draft.v1.' + owner.owner + '.';
  const draftKey = (owner, id) => prefix(owner) + id;
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const touched = v => v.session || v.concept || v.relatedLesson || v.attempt || v.tags.length || v.confidence ||
    reflectionFields.some(key => v[key].trim());

  function empty(zone) {
    return normalizeReflection({
      studyDate: dateInZone(zone), timeZone: zone, period: 'daily', session: '', concept: '',
      relatedLesson: '', confidence: null, attempt: '', archived: false, tags: [],
      ...Object.fromEntries(reflectionFields.map(key => [key, ''])),
    }, lessons);
  }

  function announce(message, recovery = false) {
    get('save').textContent = message;
    get('recovery').hidden = !recovery;
  }
  function stage(owner, entry) {
    if (!current(owner)) return;
    owner.drafts.set(entry.id, entry);
    entry.recoverable = false;
    try {
      sessionStorage.setItem(draftKey(owner, entry.id), JSON.stringify({
        value: entry.value, revision: entry.revision, pending: entry.pending,
      }));
      entry.recoverable = true;
    } catch { /* The visible draft remains available for copy or export. */ }
  }
  function unstage(owner, id) {
    owner.drafts.delete(id);
    try { sessionStorage.removeItem(draftKey(owner, id)); } catch { /* The record is already saved. */ }
  }

  function restore(owner) {
    try {
      for (const key of Object.keys(sessionStorage).filter(key => key.startsWith(prefix(owner)))) {
        const id = key.slice(prefix(owner).length);
        if (!isLearningUser(id)) continue;
        try {
          const data = JSON.parse(sessionStorage.getItem(key));
          const value = normalizeReflection(data?.value, lessons, true);
          if (!value || !Number.isSafeInteger(data.revision) || data.revision < 0) continue;
          const p = data.pending;
          const prepared = normalizeReflection(p?.value, lessons);
          const pending = prepared && p.id === id && p.kind === KIND && p.revision === data.revision && isLearningUser(p.opId)
            ? { kind: KIND, id, revision: p.revision, opId: p.opId, value: prepared } : null;
          owner.drafts.set(id, { id, value, revision: data.revision, pending, dirty: true, recoverable: true });
        } catch { /* Keep unrecognized drafts intact. */ }
      }
    } catch { /* The editor can still work if tab storage is unavailable. */ }
  }

  function detail(value) {
    const link = get('lesson');
    const slug = value.relatedLesson || value.concept;
    link.hidden = !slug;
    if (slug) link.href = '/ict-futures/academy/' + slug + '.html';
    else link.removeAttribute('href');
    get('attempt').textContent = value.attempt
      ? 'Practice attempt reference saved. An owner-verified attempt is unavailable here.'
      : 'No practice attempt linked.';
  }
  function edited(date) {
    get('edited').textContent = date && Number.isFinite(Date.parse(date))
      ? 'Last edited ' + new Date(date).toLocaleString() : 'No saved edit yet.';
  }
  function fill(entry) {
    const v = entry.value;
    for (const key of ['studyDate', 'timeZone', 'period', 'session', 'concept', 'attempt', ...reflectionFields]) {
      fields[key].value = v[key];
    }
    fields.lesson.value = v.relatedLesson;
    fields.confidence.value = v.confidence ?? '';
    fields.tags.value = v.tags.join(', ');
    fields.archived.checked = v.archived;
    detail(v);
    edited(entry.updatedAt);
  }
  function conflict(entry, row) {
    entry.conflict = { row };
    if (selected !== entry) return;
    const v = normalizeReflection(row?.value, lessons);
    get('other').textContent = v ? readable(v) : 'The saved reflection is unavailable.';
    get('conflict').hidden = false;
    announce('Your draft was retained. Review the saved version before choosing.');
  }

  function setEntry(id, create = false) {
    if (!current()) return;
    flush();
    const prior = session.rows.get(id);
    const zone = dateInZone(selected?.value.timeZone) ? selected.value.timeZone : session.zone;
    selected = session.drafts.get(id) || (prior ? { ...prior } :
      create ? { id: crypto.randomUUID(), value: empty(zone), revision: 0 } : null);
    const url = new URL(location.href);
    if (selected) url.searchParams.set('entry', selected.id);
    else url.searchParams.delete('entry');
    history.replaceState(history.state, '', url);
    get('empty').hidden = !!selected;
    form.hidden = !selected;
    get('conflict').hidden = true;
    get('other').textContent = '';
    if (selected) {
      fill(selected);
      if (selected.conflict) conflict(selected, selected.conflict.row);
      else if (selected.dirty) announce('Recovered a local draft. Save to keep your edits.', true);
      else announce(selected.revision ? 'Saved on this device.' : 'New reflection draft.');
    } else announce('');
    refresh();
  }

  function capture() {
    const entry = selected;
    if (!entry || !current()) return;
    const v = normalizeReflection({
      ...Object.fromEntries(['studyDate', 'timeZone', 'period', 'session', 'concept', 'attempt', ...reflectionFields]
        .map(key => [key, fields[key].value])),
      relatedLesson: fields.lesson.value, confidence: fields.confidence.value ? Number(fields.confidence.value) : null,
      tags: [...new Set(fields.tags.value.split(',').map(tag => tag.trim().slice(0, 32)).filter(Boolean))].slice(0, 12),
      archived: fields.archived.checked,
    }, lessons, true);
    if (!v) return;
    entry.value = v;
    if (dateInZone(v.timeZone)) session.zone = v.timeZone;
    entry.dirty = !!entry.pending || !same(v, session.rows.get(entry.id)?.value);
    if (entry.dirty) stage(session, entry);
    else unstage(session, entry.id);
    announce(entry.conflict ? 'Review the saved version before saving.' :
      entry.dirty ? 'Draft edits pending.' : 'Saved on this device.');
    detail(v);
    clearTimeout(timer);
    timer = setTimeout(flush, 500);
  }

  async function database(owner) {
    if (!owner.db && !owner.opening) owner.opening = openLearningRecords(owner.owner).then(db => {
      if (!current(owner)) { db.close(); throw new Error('Learning session changed'); }
      owner.db = db;
      return db;
    }).finally(() => { owner.opening = null; });
    return owner.db || owner.opening;
  }

  async function save(entry, owner) {
    if (!current(owner) || !entry?.dirty || entry.busy || entry.conflict) return;
    const value = normalizeReflection(entry.value, lessons);
    if (!value || !entry.revision && !touched(value)) {
      if (selected === entry) announce(value ? 'Add a reflection detail before saving.' : 'Choose a study date and a valid IANA time zone.', true);
      return;
    }
    const mutation = entry.pending || {
      id: entry.id, kind: KIND, revision: entry.revision, opId: crypto.randomUUID(), value,
    };
    entry.pending = mutation;
    entry.busy = true;
    stage(owner, entry);
    if (selected === entry) announce('Saving on this device.');
    let again = false;
    try {
      const db = await database(owner);
      if (!current(owner)) return;
      const response = await db.save(mutation);
      if (!current(owner)) return;
      entry.pending = null;
      if (response.status === 'conflict') {
        stage(owner, entry);
        conflict(entry, response.current);
        return;
      }
      const row = response.record;
      owner.rows.set(entry.id, row);
      entry.revision = row.revision;
      entry.updatedAt = row.updatedAt;
      entry.dirty = !same(entry.value, mutation.value);
      if (entry.dirty) stage(owner, entry);
      else unstage(owner, entry.id);
      if (selected === entry) {
        edited(entry.updatedAt);
        announce(entry.dirty ? 'Draft edits pending.' : 'Saved on this device.');
      }
      again = entry.dirty;
      refresh();
    } catch {
      if (current(owner) && selected === entry) announce('Could not save. Your draft is still here. Retry Save reflection.', true);
      if (current(owner)) refresh();
    } finally {
      entry.busy = false;
      if (again) save(entry, owner);
    }
  }

  function flush() {
    clearTimeout(timer);
    if (current()) save(selected, session);
  }

  function clear() {
    clearTimeout(timer);
    request?.abort();
    request = null;
    session?.db?.close();
    selected = session = null;
    get('ui').hidden = get('retry').hidden = true;
    form.reset();
    for (const key of ['list', 'calendar', 'summary', 'count', 'other', 'edited', 'attempt', 'save']) get(key).replaceChildren();
    get('search').value = '';
    get('lesson').removeAttribute('href');
  }

  async function load() {
    clear();
    const token = sessionToken(), controller = new AbortController();
    request = controller;
    const timeout = setTimeout(() => controller.abort(), 8000);
    get('status').textContent = 'Checking your learning journal.';
    let ownerId;
    try { ownerId = await ownerFor(token, controller.signal); }
    catch {
      if (request === controller && token === sessionToken()) {
        get('status').textContent = 'Journal unavailable. Check your account session and retry.';
        get('retry').hidden = false;
      }
      return;
    } finally { clearTimeout(timeout); }
    if (request !== controller || token !== sessionToken()) return;
    const owner = session = { owner: ownerId, token, rows: new Map(), drafts: new Map(), zone: defaultZone };
    restore(owner);
    try {
      const db = await database(owner);
      const rows = await db.list(KIND);
      if (!current(owner)) return;
      for (const row of rows) {
        const value = normalizeReflection(row.value, lessons);
        if (value) owner.rows.set(row.id, { ...row, value });
      }
      const latest = [...owner.rows.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
      if (latest) owner.zone = latest.value.timeZone;
      for (const entry of owner.drafts.values()) {
        const row = owner.rows.get(entry.id);
        if (entry.pending && row?.opId === entry.pending.opId) {
          entry.pending = null;
          entry.revision = row.revision;
          entry.updatedAt = row.updatedAt;
          if (same(entry.value, row.value)) unstage(owner, entry.id);
          else stage(owner, entry);
        } else if (entry.revision !== (row?.revision ?? 0)) conflict(entry, row);
      }
      get('status').textContent = 'Device journal for ' + (ownerId === 'guest' ? 'this browser.' : 'your verified account.');
    } catch {
      if (!current(owner)) return;
      get('status').textContent = 'Saved entries are unavailable. You can write a draft and retry.';
      get('retry').hidden = false;
    }
    if (!current(owner)) return;
    month = dateInZone(owner.zone).slice(0, 7);
    get('ui').hidden = false;
    const url = new URL(location.href);
    const fresh = url.searchParams.get('new') === '1';
    const id = url.searchParams.get('entry');
    if (fresh) {
      url.searchParams.delete('new');
      history.replaceState(history.state, '', url);
    }
    setEntry(fresh ? null : id || owner.drafts.keys().next().value, fresh);
    if (fresh) form.querySelector('input')?.focus();
  }

  function resolve(useSaved) {
    const entry = selected;
    if (!entry?.conflict || !current() || entry.busy) return;
    const { row } = entry.conflict;
    entry.conflict = null;
    entry.pending = null;
    entry.revision = row?.revision ?? 0;
    if (row && normalizeReflection(row.value, lessons)) session.rows.set(entry.id, row);
    else session.rows.delete(entry.id);
    get('conflict').hidden = true;
    get('other').textContent = '';
    if (useSaved) {
      unstage(session, entry.id);
      selected = null;
      setEntry(entry.id);
    } else {
      entry.dirty = true;
      stage(session, entry);
      flush();
    }
  }

  function readable(v) {
    return [v.studyDate, periods[v.period], v.session, lessons.get(v.concept) || '',
      ...reflectionFields.map(key => v[key]), ...v.tags].filter(Boolean).join('\n');
  }
  function collection() {
    const merged = new Map(session.rows);
    for (const [id, entry] of session.drafts) merged.set(id, entry);
    return [...merged.values()].sort((a, b) => b.value.studyDate.localeCompare(a.value.studyDate) ||
      (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  }
  function refresh() {
    if (!current()) return;
    const all = collection(), phrase = get('search').value.trim().toLocaleLowerCase();
    const from = get('from').value, to = get('to').value, view = get('archive').value, concept = get('concept').value;
    const invalidRange = from && to && from > to;
    const rows = invalidRange ? [] : all.filter(({ value }) =>
      (!concept || value.lessonIds.includes(concept)) && (!from || value.studyDate >= from) &&
      (!to || value.studyDate <= to) && (view === 'all' || value.archived === (view === 'archived')) &&
      (!phrase || readable(value).toLocaleLowerCase().includes(phrase)));
    const list = get('list');
    const focusId = list.contains(document.activeElement) ? document.activeElement.dataset.entryId : null;
    list.replaceChildren(...rows.slice(0, pageSize).map(entry => {
      const li = document.createElement('li'), action = document.createElement('button'), v = entry.value;
      action.type = 'button';
      action.dataset.entryId = entry.id;
      if (selected?.id === entry.id) action.setAttribute('aria-current', 'true');
      action.textContent = [v.studyDate || 'Undated draft', v.session.trim() || periods[v.period],
        entry.dirty ? 'Draft' : v.archived ? 'Archived' : ''].filter(Boolean).join(' · ');
      li.append(action);
      return li;
    }));
    if (focusId) list.querySelector('[data-entry-id="' + focusId + '"]')?.focus();
    get('count').textContent = invalidRange ? 'The start date must be on or before the end date.' :
      rows.length ? 'Showing ' + Math.min(pageSize, rows.length) + ' of ' + rows.length + ' reflections.' : 'No matching reflections.';
    get('more').hidden = rows.length <= pageSize;
    calendar(from);
  }

  function calendar(from) {
    const container = get('calendar');
    const active = [...session.rows.values()].map(row => row.value).filter(v => !v.archived);
    const first = new Date(month + '-01T00:00:00Z'), end = new Date(first);
    end.setUTCMonth(end.getUTCMonth() + 1);
    const dayCount = Math.round((end - first) / 86400000);
    const table = document.createElement('table');
    table.className = 'journal-calendar';
    table.createCaption().textContent = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(first);
    const heading = table.createTHead().insertRow();
    for (const day of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']) {
      const cell = document.createElement('th');
      cell.scope = 'col';
      cell.textContent = day;
      heading.append(cell);
    }
    const counts = new Map();
    for (const record of active) counts.set(record.studyDate, (counts.get(record.studyDate) || 0) + 1);
    const body = table.createTBody(), offset = (first.getUTCDay() + 6) % 7;
    const focus = container.contains(document.activeElement) ? document.activeElement.dataset.studyDay : null;
    for (let i = 0; i < offset + dayCount; i++) {
      if (i % 7 === 0) body.insertRow();
      const cell = body.rows[body.rows.length - 1].insertCell(), day = i - offset + 1;
      if (day < 1) continue;
      const date = month + '-' + String(day).padStart(2, '0'), count = counts.get(date) || 0;
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.studyDay = date;
      button.textContent = String(day);
      button.setAttribute('aria-label', date + ', ' + count + (count === 1 ? ' reflection' : ' reflections'));
      if (from === date && get('to').value === date) button.setAttribute('aria-pressed', 'true');
      if (count) button.dataset.hasEntries = '';
      cell.append(button);
    }
    container.replaceChildren(table);
    if (focus) container.querySelector('[data-study-day="' + focus + '"]')?.focus();
    const today = dateInZone(session.zone);
    const anchor = validDate(from) && from.startsWith(month) ? from : today.startsWith(month) ? today : month + '-01';
    const reviews = reviewCounts(active, anchor);
    get('summary').textContent = 'Week containing ' + anchor + ' · ' + reviews.week + ' active reflections. Month · ' + reviews.month + ' active reflections.';
  }

  function exportJournal() {
    if (!current()) return;
    const entries = collection().map(entry => {
      const value = normalizeReflection(entry.value, lessons, true);
      return value && (entry.revision || touched(value)) ? {
        id: entry.id, revision: entry.revision, updatedAt: entry.updatedAt || null, draft: !!entry.dirty, ...value,
      } : null;
    }).filter(Boolean);
    if (!entries.length) { get('status').textContent = 'There are no reflections to export.'; return; }
    const url = URL.createObjectURL(new Blob([JSON.stringify({ schemaVersion: 1, entries }, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'academy-learning-journal.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  form.addEventListener('input', capture);
  form.addEventListener('change', capture);
  form.addEventListener('focusout', flush);
  form.addEventListener('submit', event => { event.preventDefault(); capture(); flush(); });
  get('new').addEventListener('click', () => { setEntry(null, true); fields.session.focus(); });
  get('list').addEventListener('click', event => {
    const target = event.target.closest('[data-entry-id]');
    if (target) setEntry(target.dataset.entryId);
  });
  for (const key of ['search', 'concept', 'from', 'to', 'archive']) get(key).addEventListener('input', () => {
    if (key === 'from' && validDate(get('from').value)) month = get('from').value.slice(0, 7);
    pageSize = PAGE_SIZE;
    refresh();
  });
  get('calendar').addEventListener('click', event => {
    const button = event.target.closest('[data-study-day]');
    if (!button) return;
    get('from').value = get('to').value = button.dataset.studyDay;
    pageSize = PAGE_SIZE;
    refresh();
  });
  for (const [key, change] of [['prev', -1], ['next', 1]]) get(key).addEventListener('click', () => {
    month = monthAfter(month, change);
    if (current()) calendar(get('from').value);
  });
  get('clear').addEventListener('click', () => { get('from').value = get('to').value = ''; refresh(); });
  get('more').addEventListener('click', () => { pageSize += PAGE_SIZE; refresh(); });
  get('use-saved').addEventListener('click', () => resolve(true));
  get('use-mine').addEventListener('click', () => resolve(false));
  get('export').addEventListener('click', exportJournal);
  get('copy').addEventListener('click', async () => {
    const owner = session, entry = selected;
    if (!current(owner) || !entry) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(entry.value, null, 2));
      if (current(owner) && selected === entry) announce('Reflection draft copied.', true);
    } catch {
      if (current(owner) && selected === entry) announce('Could not copy. Use Export journal to keep a local copy.', true);
    }
  });
  get('retry').addEventListener('click', () => selected?.dirty ? flush() : load());
  window.addEventListener('storage', event => { if (!event.key || event.key === SESSION) load(); });
  window.addEventListener('pageshow', event => { if (event.persisted) load(); });
  window.addEventListener('pagehide', () => { flush(); clear(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  window.addEventListener('beforeunload', event => {
    if (!current() || ![...session.drafts.values()].some(entry => entry.dirty && !entry.recoverable)) return;
    flush();
    event.preventDefault();
    event.returnValue = '';
  });
  load();
}
