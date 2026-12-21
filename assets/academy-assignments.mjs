import { ownerFor, SESSION, sessionToken } from './academy-dashboard.mjs';
import { isLearningUser, openLearningRecords } from './learning-records.mjs';
import { assignmentSubmission, normalizeDraft, selfReview, validReview, validSubmission } from './academy-assignment-model.mjs';

const DRAFT = 'assignment-draft', SUBMISSION = 'assignment-submission', REVIEW = 'assignment-self-review';
const PAGE = 12;
const root = document.querySelector('[data-assignment]');
if (root) mount(root);

async function draftId(key) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('fios:academy:assignment-draft:' + key)));
  return Array.from(hash.slice(0, 16), (n, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + n.toString(16).padStart(2, '0')).join('');
}

function mount(root) {
  const get = key => root.querySelector('[data-assignment-' + key + ']');
  const catalog = new Map(JSON.parse(get('catalog').textContent).map(item => [item.id, item]));
  const query = new URL(location.href).searchParams;
  let brief = catalog.get(query.get('assignment')) || catalog.get('lesson:' + query.get('lesson')) || catalog.values().next().value;
  const picker = get('picker'), status = get('status'), draftStatus = get('draft-status'), retry = get('retry');
  const form = get('form'), self = get('self'), submitButton = form.querySelector('button[type=submit]');
  let session, request, exampleRequest, pendingChoice, run, selection, timer, pageSize = PAGE, retryAction;
  const active = owner => !!owner && session === owner && owner.token === sessionToken();
  const visible = state => state === run && active(state.owner);
  const key = state => 'fios.academy.assignment-draft.v1.' + state.owner.owner + '.' + state.brief.id;
  const blank = () => ({ body: '', evidence: '', anchors: [], priorRevisionId: null });
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const content = value => value.body.trim() || value.evidence.trim() || value.anchors.some(mark => mark.at || mark.price || mark.label) ||
    value.priorRevisionId;

  function text(node, tag, value) {
    const child = document.createElement(tag);
    child.textContent = value;
    node.append(child);
    return child;
  }
  function list(node, values) {
    node.replaceChildren();
    for (const value of values) text(node, 'li', value);
  }
  function tell(message, fn = null, label = 'Retry') {
    status.textContent = message;
    retryAction = fn;
    retry.hidden = !fn;
    retry.textContent = label;
  }
  function saveLocal(state) {
    if (!active(state.owner)) return;
    state.recoverable = false;
    try {
      const { value, revision, operation, pending } = state;
      sessionStorage.setItem(key(state), JSON.stringify({ value, revision, operation, pending }));
      state.recoverable = true;
    } catch { /* Keep the active draft in memory. */ }
  }
  function unstage(state) {
    if (state.pending) { saveLocal(state); return; }
    try { sessionStorage.removeItem(key(state)); } catch { /* The durable write still succeeded. */ }
  }

  async function database(owner) {
    if (!owner.db && !owner.opening) owner.opening = openLearningRecords(owner.id).then(db => {
      if (!active(owner)) { db.close(); throw new Error('Session changed'); }
      owner.db = db;
      return db;
    }).finally(() => { owner.opening = null; });
    return owner.db || owner.opening;
  }

  function bindDraft(state, row) {
    const saved = row?.kind === DRAFT && row.value?.assignmentId === state.brief.id
      ? normalizeDraft(row.value, true) : null;
    state.saved = saved || blank();
    state.revision = row?.revision ?? 0;
    state.value = state.saved;
    try {
      const local = JSON.parse(sessionStorage.getItem(key(state)));
      const value = normalizeDraft(local?.value, true);
      if (!value || !Number.isSafeInteger(local.revision) || local.revision < 0) return;
      state.value = value;
      state.recoverable = true;
      state.dirty = !same(value, state.saved);
      const pending = local.pending;
      if (isLearningUser(pending?.id) && pending.value?.assignmentId === state.brief.id &&
          validSubmission(pending.value, catalog) && !state.owner.submissions.has(pending.id)) state.pending = pending;
      const operation = local.operation;
      const matching = operation?.opId && row?.opId === operation.opId;
      if (!matching && local.revision !== state.revision && state.dirty) {
        state.conflict = { value: state.saved, revision: state.revision };
      } else if (!matching && operation?.revision === state.revision && isLearningUser(operation.opId) &&
          normalizeDraft(operation.value, true) && operation.value.assignmentId === state.brief.id) {
        state.operation = { id: state.id, kind: DRAFT, revision: state.revision, opId: operation.opId, value: operation.value };
      }
    } catch { /* Invalid tab data stays unused. */ }
  }

  function markElement(point, index) {
    const line = document.createElement('div');
    line.className = 'assignment-mark';
    line.dataset.mark = '';
    for (const [key, label, kind, limit] of [
      ['at', 'UTC timestamp', 'datetime-local', 40], ['price', 'Price', 'text', 40], ['label', 'Mark label', 'text', 160],
    ]) {
      const field = text(line, 'label', label + ' ' + (index + 1));
      const input = document.createElement('input');
      input.type = kind;
      input.name = key;
      input.maxLength = limit;
      if (key === 'price') input.inputMode = 'decimal';
      input.value = point[key];
      field.append(input);
    }
    const remove = text(line, 'button', 'Remove mark ' + (index + 1));
    remove.type = 'button';
    remove.dataset.removeMark = '';
    return line;
  }
  function drawDraft(state) {
    form.elements.body.value = state.value.body;
    form.elements.evidence.value = state.value.evidence;
    get('marks').replaceChildren(...state.value.anchors.map(markElement));
    get('add').disabled = state.value.anchors.length >= 8;
    get('conflict').hidden = !state.conflict;
    get('other').textContent = state.conflict ? state.conflict.value.body + '\n\n' + state.conflict.value.evidence : '';
    submitButton.disabled = !!state.pending;
    draftStatus.textContent = state.conflict ? 'Review the other draft before saving.' :
      state.dirty ? 'Recovered a local draft.' : state.revision ? 'Draft saved on this device.' : 'No saved draft yet.';
  }

  function capture() {
    if (!run || !visible(run)) return;
    const anchors = [...get('marks').children].map(line => Object.fromEntries(
      [...line.querySelectorAll('input')].map(input => [input.name, input.value])));
    const value = normalizeDraft({ body: form.elements.body.value, evidence: form.elements.evidence.value,
      anchors, priorRevisionId: run.value.priorRevisionId }, true);
    if (!value) return;
    run.value = value;
    run.dirty = !!run.operation || !same(value, run.saved);
    if (run.dirty) {
      saveLocal(run);
      draftStatus.textContent = run.conflict ? 'Review the other draft before saving.' : 'Draft edits pending.';
    } else {
      unstage(run);
      draftStatus.textContent = run.revision ? 'Draft saved on this device.' : 'No saved draft yet.';
    }
    clearTimeout(timer);
    timer = setTimeout(flush, 500);
  }

  async function saveDraft(state) {
    if (!state || !active(state.owner) || !state.dirty || state.conflict || state.saving || !content(state.value)) return;
    const mutation = state.operation || { id: state.id, kind: DRAFT, revision: state.revision,
      opId: crypto.randomUUID(), value: { ...state.value, assignmentId: state.brief.id } };
    state.operation = mutation;
    state.saving = true;
    saveLocal(state);
    let again = false;
    try {
      const db = await database(state.owner);
      if (!active(state.owner)) return;
      const result = await db.save(mutation);
      if (!active(state.owner)) return;
      state.operation = null;
      if (result.status === 'conflict') {
        state.conflict = { value: normalizeDraft(result.current?.value, true) || blank(), revision: result.current?.revision ?? 0 };
        saveLocal(state);
        if (visible(state)) drawDraft(state);
        return;
      }
      state.saved = normalizeDraft(result.record.value, true);
      state.revision = result.record.revision;
      state.dirty = !same(state.value, state.saved);
      if (state.dirty) saveLocal(state);
      else unstage(state);
      if (visible(state)) draftStatus.textContent = state.dirty ? 'Draft edits pending.' : 'Draft saved on this device.';
      again = state.dirty;
    } catch {
      if (visible(state)) draftStatus.textContent = 'Draft could not be saved. Your edits remain here. Retry Save draft.';
    } finally {
      state.saving = false;
      if (again) saveDraft(state);
    }
  }
  function flush() { clearTimeout(timer); saveDraft(run); }

  function submissions() {
    return [...session.submissions.values()].filter(row => row.value.assignmentId === brief.id)
      .sort((a, b) => b.value.submittedAt.localeCompare(a.value.submittedAt));
  }
  function matchesSubmission(draft, row) {
    return same(normalizeDraft(row.value, true), { ...draft, priorRevisionId: row.value.priorRevisionId });
  }

  function history() {
    const rows = submissions(), element = get('history');
    element.replaceChildren();
    for (const row of rows.slice(0, pageSize)) {
      const item = text(element, 'li', '');
      const label = (row.value.status === 'revised' ? 'Revised submission' : 'Submitted') + ' · ' +
        new Date(row.value.submittedAt).toLocaleString() + (session.reviews.has(row.id) ? ' · Self-reviewed' : '');
      const button = text(item, 'button', label);
      button.type = 'button';
      button.dataset.submission = row.id;
      if (selection?.id === row.id) button.setAttribute('aria-current', 'true');
    }
    if (!rows.length) text(element, 'li', 'No saved submissions.');
    get('more').hidden = rows.length <= pageSize;
  }
  function showSubmission(row) {
    selection = row;
    exampleRequest?.abort();
    get('worked').textContent = '';
    get('example').hidden = !row?.value.hasExample;
    get('detail').hidden = !row;
    get('review-status').textContent = '';
    history();
    if (!row) return;
    const value = row.value, ratings = session.reviews.get(row.id)?.value.selfRatings;
    get('revision').textContent = (value.status === 'revised' ? 'Revised submission' : 'Submitted') +
      ' · Rubric ' + value.rubricVersion;
    get('verification').textContent = (ratings ? 'Self-reviewed. ' : 'Self-review pending. ') +
      'Independent verification unavailable. Objective grade unavailable.';
    get('answer').textContent = value.body;
    get('evidence').textContent = value.evidence || 'No separate evidence reference.';
    list(get('anchors'), value.anchors.map(mark => mark.at + ' UTC · ' + mark.price + ' · ' + mark.label));
    const checks = get('checks');
    checks.replaceChildren();
    for (const criterion of value.criteria) {
      const label = document.createElement('label'), box = document.createElement('input');
      box.type = 'checkbox';
      box.name = 'criterion';
      box.value = criterion.id;
      box.checked = ratings?.[criterion.id] === 'met';
      label.append(box, ' ', criterion.text);
      checks.append(label);
    }
  }
  function drawBrief() {
    for (const key of ['title', 'objective', 'scenario', 'deliverable']) get(key).textContent = brief[key];
    list(get('steps'), brief.steps);
    list(get('rubric'), brief.criteria.map(criterion => criterion.text));
    const links = get('links');
    links.replaceChildren();
    const source = text(text(links, 'li', ''), 'a', 'Open original material');
    source.href = brief.source;
    for (const slug of brief.lessonIds) {
      const lesson = catalog.get('lesson:' + slug);
      if (lesson) text(text(links, 'li', ''), 'a', lesson.title).href = lesson.source;
    }
    const url = new URL(location.href);
    url.searchParams.set('assignment', brief.id);
    window.history.replaceState(window.history.state, '', url);
    picker.value = brief.id;
  }

  async function choose(item) {
    if (!active(session)) return;
    flush();
    const owner = session;
    const choice = pendingChoice = {};
    brief = item;
    pageSize = PAGE;
    run = null;
    drawBrief();
    showSubmission(submissions()[0] || null);
    form.hidden = true;
    draftStatus.textContent = 'Checking for a draft.';
    tell('Assignments are saved on this device.');
    let state = owner.drafts.get(item.id);
    if (!state) {
      const id = await draftId(item.id);
      let row;
      try { row = await (await database(owner)).get(id); } catch { /* A tab draft can still be restored. */ }
      if (!active(owner) || pendingChoice !== choice) return;
      state = { owner, brief: item, id };
      bindDraft(state, row);
      owner.drafts.set(item.id, state);
    }
    if (!active(owner) || pendingChoice !== choice) return;
    run = state;
    form.hidden = false;
    drawDraft(state);
    if (state.pending) persistSubmission(state);
  }

  async function persistSubmission(state) {
    if (!active(state.owner) || state.submitting || !state.pending) return;
    state.submitting = true;
    saveLocal(state);
    if (visible(state)) { submitButton.disabled = true; tell('Saving submission.'); }
    try {
      const db = await database(state.owner);
      if (!active(state.owner)) return;
      const { id, value } = state.pending;
      const result = await db.save({ id, opId: id, revision: 0, value, kind: SUBMISSION });
      if (!active(state.owner)) return;
      if (result.status !== 'saved') throw new Error('Submission unavailable');
      state.owner.submissions.set(id, result.record);
      state.pending = null;
      if (state.dirty) saveLocal(state);
      else unstage(state);
      if (visible(state)) {
        submitButton.disabled = false;
        tell('Submission saved on this device.');
        showSubmission(result.record);
        get('revision').tabIndex = -1;
        get('revision').focus();
      }
    } catch {
      if (visible(state)) tell('Could not save this submission. Retry the same snapshot.', () => persistSubmission(state), 'Retry saving submission');
    } finally { state.submitting = false; }
  }

  async function load() {
    clear();
    const token = sessionToken(), controller = new AbortController();
    request = controller;
    const timeout = setTimeout(() => controller.abort(), 8000);
    tell('Checking the learning session.');
    let id;
    try { id = await ownerFor(token, controller.signal); }
    catch {
      if (request === controller && token === sessionToken()) tell('Assignments unavailable. Check your account session.', load, 'Retry loading assignments');
      return;
    } finally { clearTimeout(timeout); }
    if (request !== controller || token !== sessionToken()) return;
    const owner = session = { id, token, drafts: new Map(), submissions: new Map(), reviews: new Map(), reviewRetries: new Map() };
    try {
      const db = await database(owner);
      const [rows, reviews] = await Promise.all([db.list(SUBMISSION), db.list(REVIEW)]);
      if (!active(owner)) return;
      for (const row of rows) if (validSubmission(row.value, catalog)) owner.submissions.set(row.id, row);
      const valid = reviews.filter(row => validReview(row.value, owner.submissions.get(row.value?.submissionId)?.value));
      for (const row of valid.sort((a, b) => a.value.reviewedAt.localeCompare(b.value.reviewedAt))) {
        const value = row.value;
        owner.reviews.set(value.submissionId, row);
      }
    } catch { /* The editor can still recover tab-local drafts. */ }
    if (!active(owner)) return;
    get('ui').hidden = false;
    await choose(brief);
  }

  function clear() {
    request?.abort();
    exampleRequest?.abort();
    request = pendingChoice = null;
    clearTimeout(timer);
    session?.db?.close();
    run = session = selection = null;
    get('ui').hidden = retry.hidden = true;
    form.reset();
    for (const key of ['marks', 'answer', 'evidence', 'anchors', 'history', 'other', 'checks', 'worked',
      'draft-status', 'review-status', 'verification', 'revision']) get(key).replaceChildren();
  }

  function conflict(useSaved) {
    if (!run?.conflict || !visible(run)) return;
    const other = run.conflict;
    run.conflict = null;
    run.operation = null;
    run.revision = other.revision;
    run.saved = other.value;
    if (useSaved) run.value = other.value;
    run.dirty = !same(run.value, run.saved);
    if (run.dirty) saveLocal(run);
    else unstage(run);
    drawDraft(run);
    if (!useSaved) flush();
  }

  form.addEventListener('input', capture);
  form.addEventListener('focusout', flush);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!run || !visible(run) || run.pending || run.conflict) return;
    capture();
    const rows = submissions();
    const latest = rows[0];
    const chosen = session.submissions.get(run.value.priorRevisionId);
    const previous = chosen?.value.assignmentId === brief.id ? chosen : latest;
    // A restored draft still points to its parent after the revision was saved.
    if (previous && rows.some(row => (row === previous || row === latest || row.value.priorRevisionId === previous.id) &&
        matchesSubmission(run.value, row))) {
      tell('Edit the draft before submitting a revision.');
      return;
    }
    const value = assignmentSubmission(brief, { ...run.value, priorRevisionId: previous?.id ?? null }, new Date().toISOString());
    if (!value) {
      tell('Write an answer and complete at least one chart mark with a UTC timestamp, price, and label.');
      if (!run.value.body.trim()) form.elements.body.focus();
      else (get('marks').querySelector('input') || get('add')).focus();
      return;
    }
    run.pending = { id: crypto.randomUUID(), value };
    persistSubmission(run);
  });

  picker.addEventListener('change', () => { if (catalog.has(picker.value)) choose(catalog.get(picker.value)); });
  retry.addEventListener('click', () => retryAction?.());
  get('save').addEventListener('click', () => { capture(); flush(); });
  get('add').addEventListener('click', () => {
    if (!run || get('marks').children.length >= 8) return;
    const line = markElement({ at: '', price: '', label: '' }, get('marks').children.length);
    get('marks').append(line);
    get('add').disabled = get('marks').children.length >= 8;
    capture();
    line.querySelector('input').focus();
  });
  get('marks').addEventListener('click', event => {
    const button = event.target.closest('[data-remove-mark]');
    if (!button) return;
    button.closest('[data-mark]').remove();
    capture();
    drawDraft(run);
    get('add').focus();
  });
  get('use-saved').addEventListener('click', () => conflict(true));
  get('use-mine').addEventListener('click', () => conflict(false));
  get('more').addEventListener('click', () => { if (active(session)) { pageSize += PAGE; history(); } });
  get('history').addEventListener('click', event => {
    const id = event.target.closest('[data-submission]')?.dataset.submission;
    const row = active(session) && session.submissions.get(id);
    if (row) showSubmission(row);
  });
  get('revise').addEventListener('click', () => {
    if (!run || !selection || !visible(run) || run.pending || run.conflict) return;
    // Autosave clears dirty even when the draft contains newer work.
    if ((run.dirty || content(run.value)) && !matchesSubmission(run.value, selection) &&
        !window.confirm('Replace your current draft with this submission? This will overwrite your draft on this device.')) return;
    run.value = { ...normalizeDraft(selection.value, true), priorRevisionId: selection.id };
    run.dirty = !same(run.value, run.saved);
    saveLocal(run);
    drawDraft(run);
    flush();
    form.elements.body.focus();
  });

  self.addEventListener('submit', async event => {
    event.preventDefault();
    const owner = session, row = selection;
    if (!row || !active(owner)) return;
    const checked = new Set(new FormData(self).getAll('criterion'));
    const value = selfReview(row.id, row.value, checked, new Date().toISOString());
    const previous = owner.reviewRetries.get(row.id);
    const pending = previous && same(previous.value.selfRatings, value.selfRatings) ? previous : { id: crypto.randomUUID(), value };
    if (pending.busy) return;
    pending.busy = true;
    owner.reviewRetries.set(row.id, pending);
    const button = self.querySelector('button');
    button.disabled = true;
    try {
      const db = await database(owner);
      if (!active(owner)) return;
      const result = await db.save({ id: pending.id, opId: pending.id, revision: 0, kind: REVIEW, value: pending.value });
      if (!active(owner)) return;
      if (result.status !== 'saved') throw new Error('Self-review unavailable');
      owner.reviewRetries.delete(row.id);
      owner.reviews.set(row.id, result.record);
      if (selection === row) {
        showSubmission(row);
        get('review-status').textContent = 'Self-review saved on this device.';
      }
    } catch {
      if (active(owner) && selection === row) get('review-status').textContent = 'Could not save. Retry Save self-review.';
    } finally { pending.busy = false; button.disabled = false; }
  });

  get('example').addEventListener('click', async () => {
    const owner = session, row = selection;
    if (!row?.value.hasExample || !active(owner) || !owner.submissions.has(row.id)) return;
    exampleRequest?.abort();
    const controller = exampleRequest = new AbortController();
    const current = () => active(owner) && selection === row && exampleRequest === controller && !controller.signal.aborted;
    get('worked').textContent = 'Loading worked example.';
    try {
      const response = await fetch('/academy/assignments/worked-examples.json', { signal: controller.signal });
      if (!response.ok) throw new Error('Example unavailable');
      const version = row.value.rubricVersion, example = (await response.json())[version];
      if (typeof example !== 'string' || example.length > 10000) throw new Error('Example unavailable');
      if (current()) get('worked').textContent = example;
    } catch {
      if (current()) get('worked').textContent = 'Worked example unavailable. Your decision is saved. Open the example again to retry.';
    }
  });
  window.addEventListener('storage', event => { if (!event.key || event.key === SESSION) load(); });
  window.addEventListener('pageshow', event => { if (event.persisted) load(); });
  window.addEventListener('pagehide', () => { flush(); clear(); });
  window.addEventListener('beforeunload', event => {
    if (!active(session) || ![...session.drafts.values()].some(state => (state.dirty || state.pending) && !state.recoverable)) return;
    event.preventDefault();
    event.returnValue = '';
  });
  load();
}
