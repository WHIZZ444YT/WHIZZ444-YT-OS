import { ownerFor, SESSION, sessionToken } from './academy-dashboard.mjs';
import { openLearningRecords } from './learning-records.mjs';
import { attemptMatches, attemptMutation, PRACTICE_ATTEMPT, practiceAttemptRows } from './academy-practice-attempts.mjs';

function element(parent, tag, text) {
  const child = document.createElement(tag);
  if (text) child.textContent = text;
  parent.append(child);
  return child;
}

export function practiceStudio(root, exerciseId) {
  const status = element(root, 'p');
  status.setAttribute('role', 'status');
  const feedback = element(root, 'section');
  element(feedback, 'h2', 'Saved evidence and review');
  const history = element(feedback, 'ol');
  const more = element(feedback, 'button', 'Show older attempts');
  const retry = element(feedback, 'button', 'Retry saving attempt');
  const fresh = element(feedback, 'button', 'Start a fresh attempt');
  const recover = element(feedback, 'button', 'Load latest saved draft');
  for (const button of [more, retry, fresh, recover]) button.hidden = true;
  let active, store, context, pending, conflict, timer, operation, verification;
  let count = 10, generation = 0;

  const current = ctx => context === ctx && ctx.token === sessionToken();
  const identityFor = (form, symbol) => {
    const instrument = symbol ?? form.elements.namedItem('symbol')?.value ?? 'NQ';
    const fixture = { 'lab-11': 'ANNOTATION', 'lab-12': 'SESSION-PLAN', 'lab-14': 'BACKTEST',
      'lab-15': 'CONTRACT-RISK', 'lab-16': 'TRADE-REVIEW' }[exerciseId];
    return { exerciseId, datasetId: 'EDU-' + instrument + '-' + fixture + '-01',
      datasetVersion: '1', rubricVersion: '1' };
  };
  const inputs = form => Object.fromEntries([...new FormData(form)].filter(([, value]) => typeof value === 'string'));
  function resetAnswers(form) {
    const instrument = form.elements.namedItem('symbol');
    const symbol = instrument?.value;
    form.reset();
    if (instrument) instrument.value = symbol;
    form.elements.namedItem('action')?.dispatchEvent(new Event('change'));
  }
  const clear = () => {
    ++generation;
    verification?.abort();
    context = pending = conflict = operation = undefined;
    clearTimeout(timer);
    timer = null;
    store?.close();
    store = undefined;
    history.replaceChildren();
    for (const button of [more, retry, fresh, recover]) button.hidden = true;
    if (active) { active.form.reset(); active.form.hidden = true; }
  };

  function show(ctx) {
    if (!current(ctx)) return;
    const { prior, outdated } = practiceAttemptRows(ctx.rows, ctx.identity);
    history.replaceChildren();
    for (const row of prior.slice(0, count)) {
      const value = row.value;
      const item = element(history, 'li');
      const details = element(item, 'details');
      const compatible = attemptMatches(value, ctx.identity);
      element(details, 'summary', [value.status === 'draft' ? 'Draft' : 'Submitted attempt',
        new Date(row.updatedAt).toLocaleString(), value.datasetId + ' v' + value.datasetVersion,
        compatible ? '' : 'Earlier or different dataset'].filter(Boolean).join(' · '));
      for (const [name, answer] of Object.entries(value.answers)) {
        element(details, 'p', name + ' · ' + answer);
      }
      const decision = value.decisions[0];
      if (decision) {
        element(details, 'p', decision.message);
        if (decision.evidence?.result) element(details, 'p', decision.evidence.result);
        for (const key of ['before', 'after']) {
          const data = decision.evidence?.charts?.[key];
          if (typeof data === 'string' && /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/]+=*$/i.test(data)) {
            const image = element(details, 'img');
            image.src = data;
            image.alt = key === 'before' ? 'Before the decision' : 'After the decision';
            image.loading = 'lazy';
          }
        }
      }
    }
    if (!prior.length) element(history, 'li', 'No attempts saved for this exercise.');
    more.hidden = prior.length <= count;
    fresh.hidden = !outdated && !conflict && !ctx.record && !prior.some(row => row.value.status === 'submitted');
    fresh.textContent = conflict ? 'Keep edits as a separate attempt' : 'Start a fresh attempt';
  }

  function restore(ctx, record) {
    ctx.record = record;
    if (!record) return;
    for (const [name, value] of Object.entries(record.value.answers)) {
      const input = ctx.form.elements.namedItem(name);
      if (input && input.type !== 'file') input.value = value;
    }
    ctx.form.elements.namedItem('action')?.dispatchEvent(new Event('change'));
  }

  async function load(binding) {
    const identity = identityFor(binding.form, binding.symbol);
    const selection = ++generation;
    verification?.abort();
    verification = new AbortController();
    const signal = AbortSignal.any([verification.signal, AbortSignal.timeout(8000)]);
    const token = sessionToken();
    binding.form.hidden = true;
    status.textContent = 'Loading your practice workspace…';
    let database;
    try {
      const owner = await ownerFor(token, signal);
      database = await openLearningRecords(owner);
      const rows = await database.list(PRACTICE_ATTEMPT);
      if (selection !== generation || token !== sessionToken()) return;
      store?.close();
      store = database;
      database = null;
      const ctx = context = { ...binding, token, identity, rows, answers: inputs(binding.form) };
      const { draft, outdated } = practiceAttemptRows(rows, identity);
      restore(ctx, draft);
      show(ctx);
      binding.form.hidden = false;
      status.textContent = draft ? 'Resumed the latest unfinished attempt.' :
        outdated ? 'This dataset or rubric has changed. Review earlier evidence and start a fresh attempt.' :
          'Answers and evidence save on this device.';
    } catch {
      if (selection !== generation || token !== sessionToken()) return;
      status.textContent = 'The practice workspace could not load. Retry to verify your session and storage.';
      retry.hidden = false;
    } finally { database?.close(); }
  }

  async function save(ctx, decision, answers = ctx.answers) {
    if (!current(ctx)) throw new Error('Your session changed. Reopen the workspace.');
    if (conflict) throw new Error('Review the conflicting draft or start a separate attempt.');
    if (operation) await operation;
    if (!current(ctx) || conflict) return;
    const previous = pending;
    pending ??= attemptMutation(ctx.identity, answers, decision, ctx.record);
    const mutation = pending;
    const writing = operation = (async () => {
      try {
        const outcome = await store.save(mutation);
        if (!current(ctx)) return;
        pending = null;
        if (outcome.status === 'conflict') {
          conflict = { current: outcome.current };
          if (outcome.current?.value) {
            ctx.rows = [...ctx.rows.filter(row => row.id !== outcome.current.id), outcome.current];
          }
          recover.hidden = !outcome.current || !attemptMatches(outcome.current.value ?? {}, ctx.identity);
          show(ctx);
          throw new Error('Another tab saved a different revision. Your edits remain in the form.');
        }
        const row = outcome.record;
        ctx.rows = [...ctx.rows.filter(item => item.id !== row.id), row];
        ctx.record = row.value.status === 'draft' ? row : undefined;
        retry.hidden = true;
        status.textContent = row.value.status === 'submitted' ? 'Attempt saved on this device.' : 'Draft saved on this device.';
        show(ctx);
      } catch (error) {
        if (current(ctx)) {
          status.textContent = error.message;
          if (!conflict) retry.hidden = false;
        }
        throw error;
      }
    })();
    try { await writing; } finally { if (operation === writing) operation = null; }
    if (previous && decision && !previous.value.decisions.length && current(ctx)) await save(ctx, decision);
  }

  function reload() {
    const binding = active;
    clear();
    if (binding?.form.isConnected) load(binding);
  }

  function draft() {
    clearTimeout(timer);
    timer = null;
    if (context) save(context).catch(() => {});
  }

  retry.onclick = () => { if (context && pending) draft(); else reload(); };
  more.onclick = () => {
    count += 10;
    show(context);
    history.children[count - 10]?.querySelector('summary')?.focus();
  };
  fresh.onclick = () => {
    if (!context || operation) return;
    clearTimeout(timer);
    timer = null;
    const keepEdits = Boolean(conflict);
    pending = conflict = null;
    recover.hidden = true;
    context.record = undefined;
    if (!keepEdits) resetAnswers(context.form);
    context.answers = inputs(context.form);
    status.textContent = 'Fresh attempt ready. Earlier evidence remains in the history.';
    context.form.querySelector('input, select')?.focus();
    show(context);
    if (keepEdits) draft();
  };
  recover.onclick = () => {
    if (!context || !conflict?.current) return;
    clearTimeout(timer);
    const record = conflict.current;
    conflict = pending = null;
    if (record.value.status === 'draft') restore(context, record);
    else { resetAnswers(context.form); context.record = undefined; }
    recover.hidden = true;
    status.textContent = 'Loaded the saved revision.';
    show(context);
  };
  const ownerChanged = () => {
    root.hidden = true;
    clear();
    location.reload();
  };
  window.addEventListener('storage', event => { if (!event.key || event.key === SESSION) ownerChanged(); });
  window.addEventListener('pageshow', event => { if (event.persisted) ownerChanged(); });
  window.addEventListener('focus', () => { if (context && !current(context)) ownerChanged(); });
  window.addEventListener('pagehide', () => {
    if (timer) draft();
    root.hidden = true;
    ++generation;
    verification?.abort();
    history.replaceChildren();
  });

  return {
    async bind(form, symbol) {
      const binding = active = { form, symbol };
      form.hidden = true;
      if (timer) draft();
      if (operation) await operation.catch(() => {});
      if (active !== binding) return;
      pending = conflict = null;
      load(binding);
      form.addEventListener('input', event => {
        if (context?.form !== form) return;
        clearTimeout(timer);
        if (event.target.name === 'symbol') {
          if (timer) draft();
          Promise.resolve(operation).then(() => {
            if (!form.isConnected || active?.form !== form) return;
            resetAnswers(form);
            load(active);
          }, () => {
            if (context?.form !== form) return;
            event.target.value = context.answers.symbol;
            const url = new URL(location.href);
            url.searchParams.set('instrument', event.target.value);
            window.history.replaceState(window.history.state, '', url);
          });
        } else {
          context.answers = inputs(form);
          timer = setTimeout(draft, 450);
        }
      });
    },
    begin(form) {
      if (context?.form !== form || !current(context)) throw new Error('Wait for your practice workspace to load.');
      return { context, answers: inputs(form) };
    },
    async submit(checkpoint, decision) {
      clearTimeout(timer);
      timer = null;
      if (!current(checkpoint.context)) throw new Error('The exercise changed before this answer could be saved.');
      await save(checkpoint.context, decision, checkpoint.answers);
    },
    attach() {
      root.append(feedback);
    },
  };
}
