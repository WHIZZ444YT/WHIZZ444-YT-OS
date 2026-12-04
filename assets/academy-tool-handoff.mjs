import { ownerFor, SESSION, sessionToken } from './academy-dashboard.mjs';
import { openLearningRecords, isLearningUser } from './learning-records.mjs';
import { SCENARIO_KIND } from './academy-scenario-state.mjs';
import { studyInputs, studyReference } from './academy-tool-example.mjs';

const REVIEW_KIND = 'strategy-learning-review';

async function reviewId(reference, fingerprint) {
  const key = new TextEncoder().encode(JSON.stringify([REVIEW_KIND, reference.attemptId, fingerprint]));
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', key)).slice(0, 16);
  bytes[6] = (bytes[6] & 15) | 128;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('');
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
}

export function mountToolStudy(loadMarket, apply, clear) {
  const panel = document.querySelector('[data-tool-study]');
  const query = new URLSearchParams(location.search);
  const attempt = query.get('attempt');
  const caseId = query.get('case');
  if (!panel || (!attempt && !caseId)) return;
  const status = panel.querySelector('[data-study-status]');
  const button = panel.querySelector('[data-study-review]');
  button.hidden = false;
  if (!isLearningUser(attempt)) { button.disabled = true; status.textContent = 'Invalid scenario attempt link.'; return; }
  let generation = 0;
  let controller;
  let token = sessionToken();
  const selectionIsCurrent = (request, storedToken) => generation === request && sessionToken() === storedToken;

  function reset() {
    generation++;
    controller?.abort();
    token = sessionToken();
    button.disabled = false;
    status.textContent = 'Review inputs again for the current session.';
    clear();
  }

  button.addEventListener('click', async () => {
    const selection = ++generation;
    token = sessionToken();
    const selectedToken = token;
    controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]);
    button.disabled = true;
    status.textContent = 'Verifying the saved scenario on this device…';
    let database;
    try {
      const owner = await ownerFor(selectedToken, signal);
      database = await openLearningRecords(owner);
      const row = await database.get(attempt);
      const reference = row?.kind === SCENARIO_KIND ? studyReference(row) : null;
      if (!reference || reference.id !== caseId) throw new Error('Complete this scenario in the current session on this device first.');
      const market = await loadMarket(reference.scenario.symbol.toLowerCase(), signal);
      if (!selectionIsCurrent(selection, selectedToken)) return;
      const profile = studyInputs(reference, market);
      apply(reference, profile, { owner, token: selectedToken });
      status.textContent = reference.scenario.title + ' · Scenario v' + reference.version +
        ' · Synthetic sample and example costs. Review the populated inputs before continuing.';
    } catch (error) {
      if (selectionIsCurrent(selection, selectedToken)) status.textContent = error.message;
    } finally {
      database?.close();
      if (selectionIsCurrent(selection, selectedToken)) button.disabled = false;
    }
  });
  window.addEventListener('storage', event => {
    if ((!event.key || event.key === SESSION) && sessionToken() !== token) reset();
  });
  window.addEventListener('focus', () => { if (sessionToken() !== token) reset(); });
  window.addEventListener('pagehide', reset);
}

export function mountStudyNotes(panel, reference, session, fingerprint) {
  panel.replaceChildren();
  const form = document.createElement('form');
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  const adherence = document.createElement('select');
  for (const label of ['Choose one', 'Followed', 'Partly followed', 'Broke the rule']) {
    const item = document.createElement('option'); item.value = label === 'Choose one' ? '' : label;
    item.textContent = label; adherence.append(item);
  }
  adherence.required = true;
  const notes = document.createElement('textarea');
  notes.required = true;
  notes.maxLength = 1200;
  const submit = document.createElement('button');
  submit.type = 'submit'; submit.textContent = 'Save backtest review';
  for (const [title, field] of [['Rule adherence', adherence], ['Backtest review notes', notes]]) {
    const label = document.createElement('label'); label.append(title, field); form.append(label);
  }
  form.append(submit);
  panel.append(form, status);
  const active = () => form.isConnected && sessionToken() === session.token;
  let record, pending, id;
  const belongs = value => value?.attemptId === reference.attemptId && value.scenarioId === reference.id &&
    value.scenarioVersion === reference.version && value.fingerprint === fingerprint;
  submit.disabled = true;
  async function load() {
    id = await reviewId(reference, fingerprint);
    const database = await openLearningRecords(session.owner);
    try {
      const row = await database.get(id);
      if (!active()) return;
      if (row && (row.kind !== REVIEW_KIND || !belongs(row.value))) throw new Error('Unexpected review record.');
      record = row;
      adherence.value = record?.value.adherence ?? '';
      notes.value = record?.value.notes ?? '';
      status.textContent = record ? 'Loaded the saved review.' : 'Record what followed your rules and what you would change.';
      submit.disabled = false;
    } finally { database.close(); }
  }
  load().catch(() => { if (active()) status.textContent = 'Could not load the review. Re-run the study to retry.'; });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!active() || !notes.value.trim()) return;
    pending ??= { kind: REVIEW_KIND, id,
      opId: crypto.randomUUID(), revision: record?.revision ?? 0,
      value: { attemptId: reference.attemptId, scenarioId: reference.id, scenarioVersion: reference.version,
        fingerprint, adherence: adherence.value, notes: notes.value.trim() } };
    submit.disabled = true;
    let database;
    try {
      database = await openLearningRecords(session.owner);
      const saved = await database.save(pending);
      if (!active()) return;
      pending = null;
      if (saved.status === 'conflict') {
        status.textContent = 'Another tab saved this review. Your proposed revision is retained. Re-run to load the saved review.';
        return;
      }
      record = saved.record;
      status.textContent = 'Backtest review saved on this device.';
      submit.disabled = false;
    } catch {
      if (active()) { status.textContent = 'Save failed. Retry to reuse the same operation.'; submit.disabled = false; }
    } finally { database?.close(); }
  });
}
