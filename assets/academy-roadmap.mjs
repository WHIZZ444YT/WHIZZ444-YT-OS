import { ownerFor, readProgress, RESUME, SESSION, sessionToken } from './academy-dashboard.mjs';
import { openLearningRecords } from './learning-records.mjs';

const GOALS = '87443458-4edc-4ec9-b013-5e3a3dada440';

export function pathPosition(items, progress, pointer) {
  const records = new Map(progress.map(row => [row.id, row]));
  const required = items.filter(item => item.progress);
  const states = new Map(required.map(item => {
    const record = records.get(item.progress.id);
    const state = record && String(record.version) !== String(item.progress.version)
      ? 'Earlier version' : ({ completed: 'Complete', 'in-progress': 'In progress' }[record?.status] || 'Not started');
    return [item.id, state];
  }));
  const incomplete = required.filter(item => states.get(item.id) !== 'Complete');
  const recent = incomplete.filter(item => states.get(item.id) === 'In progress')
    .sort((a, b) => Date.parse(records.get(b.progress.id).at) - Date.parse(records.get(a.progress.id).at));
  return { states, completed: required.length - incomplete.length, required: required.length,
    current: incomplete.find(item => item.progress.id === pointer) || recent[0] || incomplete[0] };
}

function mount(root) {
  const catalog = JSON.parse(root.querySelector('[data-roadmap-catalog]').textContent);
  const status = root.querySelector('[data-roadmap-status]');
  const form = root.querySelector('[data-roadmap-goals]');
  const goalStatus = root.querySelector('[data-roadmap-goal-status]');
  const { daily, weekly } = form.elements;
  const saveButton = form.querySelector('button');
  const paths = [...root.querySelectorAll('[data-roadmap-path]')].map(section => ({
    action: section.querySelector('[data-roadmap-current]'),
    position: section.querySelector('[data-roadmap-position]'),
    items: [...section.querySelectorAll('[data-roadmap-item]')].map(row => ({
      id: row.dataset.roadmapItem, progress: catalog[row.dataset.roadmapItem],
      evidence: row.querySelector('[data-roadmap-evidence]'), anchor: row.querySelector('a'),
    })),
  }));
  let controller, principal, goals, pendingGoal;

  function clear(message) {
    principal = goals = pendingGoal = null;
    form.reset();
    form.hidden = true;
    goalStatus.textContent = '';
    status.textContent = message;
    for (const { action, position, items } of paths) {
      action.href = items[0].anchor.getAttribute('href');
      action.textContent = 'Open first lesson';
      position.textContent = message;
      for (const item of items.filter(row => row.progress)) item.evidence.textContent = 'Progress unavailable';
    }
  }

  async function update() {
    controller?.abort();
    controller = new AbortController();
    const request = controller;
    const token = sessionToken();
    const { signal } = request;
    const timeout = setTimeout(() => request.abort(), 10000);
    clear('Checking learning progress.');
    let store;
    try {
      const owner = await ownerFor(token, signal);
      store = await openLearningRecords(owner);
      const [pointer, progress, saved] = await Promise.all([
        store.get(RESUME), readProgress(owner, token, signal, store), store.get(GOALS),
      ]);
      if (signal.aborted) throw new Error('Learning progress timed out');
      if (controller !== request || sessionToken() !== token) return;
      for (const { action, position, items } of paths) {
        const result = pathPosition(items, progress, pointer?.tombstone ? null : pointer?.value?.id);
        for (const item of items.filter(row => row.progress)) item.evidence.textContent = result.states.get(item.id);
        action.href = (result.current || items[0]).anchor.getAttribute('href');
        action.textContent = result.current ? 'Open current lesson' : 'Review this path';
        position.textContent = result.completed + ' of ' + result.required + ' required items complete.';
      }
      principal = { owner, token };
      goals = saved;
      daily.value = saved?.tombstone ? '' : saved?.value?.daily ?? '';
      weekly.value = saved?.tombstone ? '' : saved?.value?.weekly ?? '';
      form.hidden = false;
      saveButton.disabled = false;
      status.textContent = owner === 'guest' ? 'Showing progress saved on this device.' : 'Account progress loaded.';
    } catch {
      if (controller === request && sessionToken() === token) clear('Progress unavailable. Reload to retry or browse the paths.');
    } finally { clearTimeout(timeout); store?.close(); }
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const current = principal;
    if (!current || sessionToken() !== current.token || !form.reportValidity()) return;
    saveButton.disabled = true;
    const values = { daily: daily.valueAsNumber, weekly: weekly.valueAsNumber };
    const revision = goals?.revision ?? 0;
    if (pendingGoal?.revision !== revision || pendingGoal?.value.daily !== values.daily ||
        pendingGoal?.value.weekly !== values.weekly) {
      pendingGoal = { kind: 'roadmap-goals', id: GOALS, opId: crypto.randomUUID(), revision,
        value: { ...values, metric: 'learning-activities' } };
    }
    const mutation = pendingGoal;
    let store;
    try {
      store = await openLearningRecords(current.owner);
      if (principal !== current || sessionToken() !== current.token) return;
      const result = await store.save(mutation);
      if (principal !== current || sessionToken() !== current.token) return;
      pendingGoal = null;
      goals = result.record || result.current;
      goalStatus.textContent = result.status === 'saved' ? 'Saved on this device.'
        : 'Goals changed in another tab. Your values are still here. Save again to use them.';
    } catch {
      if (principal === current) goalStatus.textContent = 'Could not save your goals. Try again.';
    } finally {
      store?.close();
      if (principal === current) saveButton.disabled = false;
    }
  });
  window.addEventListener('storage', event => { if (!event.key || event.key === SESSION) update(); });
  window.addEventListener('pageshow', event => { if (event.persisted) update(); });
  window.addEventListener('pagehide', () => {
    controller?.abort();
    controller = null;
    clear('Checking learning progress.');
  });
  update();
}

if (typeof document !== 'undefined') {
  const root = document.querySelector('[data-roadmap]');
  if (root) mount(root);
}
