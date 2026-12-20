import { ownerFor, SESSION, sessionToken } from './academy-dashboard.mjs';
import { openLearningRecords } from './learning-records.mjs';
import { mountChartViewport } from './academy-chart-viewport.mjs';
import { studyUrl } from './academy-tool-example.mjs';
import { SCENARIO_CASES } from './academy-scenario-cases.mjs';
import { FIELDS, SCENARIO_KIND, finishScenario, newScenarioAttempt, recordResponse, reviewScenario,
  scenarioMutation, scenarioView, skipScenario, validScenarioRow } from './academy-scenario-state.mjs';

const root = document.querySelector('[data-academy-scenarios]');
if (root) mount(root);

function add(parent, tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  parent.append(node);
  return node;
}

function button(parent, title, callback) {
  const node = add(parent, 'button', title);
  node.type = 'button';
  node.addEventListener('click', callback);
  return node;
}

function labeled(parent, title, tag) {
  const label = add(parent, 'label');
  add(label, 'span', title);
  return add(label, tag);
}

function selectOption(select, value, text) {
  add(select, 'option', text).value = value;
}

const clock = time => new Date(time * 1000).toISOString().slice(11, 16) + ' UTC';
const labels = { concept: 'ICT concept', bias: 'Hypothetical bias', confirmation: 'Required confirmation',
  invalidation: 'Invalidation', decision: 'Decision', evidenceId: 'Cited evidence', rationale: 'Decision rationale' };

function mount(root) {
  root.classList.add('chart-practice', 'scenario-lab');
  const picker = labeled(root, 'Futures scenario', 'select');
  for (const item of SCENARIO_CASES) selectOption(picker, item.id, item.title);
  const requested = new URL(location.href).searchParams.get('case');
  if (SCENARIO_CASES.some(item => item.id === requested)) picker.value = requested;
  const status = add(root, 'p');
  status.setAttribute('role', 'status');
  const retry = button(root, 'Retry last save', () => save(pending?.value));
  const reload = button(root, 'Reload saved attempt', load);
  const panel = add(root, 'section');
  const heading = add(panel, 'h2');
  heading.tabIndex = -1;
  const context = add(panel, 'p');
  const competing = add(panel, 'p');
  add(panel, 'h3', 'Available evidence');
  const observations = add(panel, 'ol');
  const chartShell = add(panel, 'div');
  chartShell.className = 'chart-practice-canvas';
  const canvas = add(chartShell, 'div');
  canvas.setAttribute('aria-label', 'Synthetic candles through the visible boundary');
  const overlay = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  overlay.setAttribute('aria-hidden', 'true');
  chartShell.append(overlay);
  const credit = add(add(panel, 'p', 'Chart by '), 'a', 'TradingView Lightweight Charts');
  credit.href = 'https://www.tradingview.com/';
  const candleDetails = add(panel, 'details');
  add(candleDetails, 'summary', 'Read visible candle values');
  const table = add(candleDetails, 'table');
  const header = add(add(table, 'thead'), 'tr');
  for (const label of ['Bar time', 'Open', 'High', 'Low', 'Close']) add(header, 'th', label).scope = 'col';
  const candles = add(table, 'tbody');
  const activity = add(panel, 'div');
  const history = add(panel, 'details');
  const summary = add(history, 'summary');
  const responses = add(history, 'ol');
  const archive = add(panel, 'details');
  add(archive, 'summary', 'Other saved attempts');
  const attempts = add(archive, 'ul');
  const more = button(archive, 'Show older attempts', () => {
    pageSize += 10;
    showArchive();
    attempts.children[pageSize - 10]?.querySelector('button')?.focus();
  });
  const restart = button(panel, 'Start another attempt', start);

  let scenario, attempt, record, records = [], store, ownerToken, pending, chart, controller;
  let generation = 0, busy = false, conflict = false, pageSize = 10;
  const current = () => ownerToken === sessionToken();

  function lock() {
    picker.disabled = busy || Boolean(pending) || conflict;
    restart.disabled = picker.disabled;
    const fieldset = activity.querySelector('fieldset');
    if (fieldset) fieldset.disabled = picker.disabled;
    retry.hidden = busy || conflict || !pending;
    reload.hidden = !conflict;
  }

  function showArchive() {
    attempts.replaceChildren();
    const rows = records.filter(row => row.id !== attempt.attemptId);
    for (const row of rows.slice(0, pageSize)) {
      const value = row.value;
      const stage = value.skippedAt ? 'Skipped' : value.outcome ? 'Complete' : value.responses.length + ' decisions';
      button(add(attempts, 'li'), stage + ' · ' + new Date(row.updatedAt).toLocaleString(), () => {
        if (busy || pending || conflict || !current()) return;
        record = row;
        attempt = value;
        render(true);
      });
    }
    if (!rows.length) add(attempts, 'li', 'No other saved attempts.');
    more.hidden = rows.length <= pageSize;
  }

  function showDecision(view) {
    const form = add(activity, 'form');
    const fields = add(form, 'fieldset');
    add(fields, 'legend', 'Record your decision');
    const inputs = {};
    for (const [key, options] of Object.entries(FIELDS)) {
      const select = inputs[key] = labeled(fields, labels[key], 'select');
      select.required = true;
      selectOption(select, '', 'Choose an option');
      for (const choice of options) selectOption(select, choice, choice);
    }
    const evidence = inputs.evidenceId = labeled(fields, labels.evidenceId, 'select');
    evidence.required = true;
    selectOption(evidence, '', 'Choose visible evidence');
    for (const item of view.observations) selectOption(evidence, item.id, item.text);
    const rationale = inputs.rationale = labeled(fields, labels.rationale, 'textarea');
    rationale.required = true;
    rationale.maxLength = 1200;
    add(fields, 'button', 'Save decision and reveal next stage').type = 'submit';
    button(fields, 'Skip case without scoring', () => submit(() => skipScenario(scenario, attempt, now())));
    form.addEventListener('submit', event => {
      event.preventDefault();
      const formData = Object.fromEntries(Object.entries(inputs).map(([key, input]) => [key, input.value]));
      submit(() => recordResponse(scenario, attempt, formData, now()));
    });
  }

  function showDebrief(view) {
    if (attempt.skippedAt) {
      add(activity, 'p', 'Skipped · No score. The unrevealed outcome remains hidden.');
      return;
    }
    add(activity, 'h3', 'Debrief');
    add(activity, 'p', view.debrief);
    add(activity, 'p', 'Process rubric only. Each point is an exact match to a stated case criterion.');
    const list = add(activity, 'ol');
    for (const item of reviewScenario(scenario, attempt)) {
      const line = add(list, 'li', item.name + ' · ' + item.matches + '/' + item.total);
      const description = Object.entries(item.rubric).map(([key, value]) =>
        key === 'evidenceId' ? 'Cited evidence: ' + view.observations.find(entry => entry.id === value).text :
          labels[key] + ': ' + value);
      add(line, 'p', description.join(' · '));
    }
    if (attempt.outcome) {
      add(activity, 'p', 'Learning outcome: ' + attempt.outcome.text);
      const handoff = add(activity, 'p');
      add(handoff, 'a', 'Review a hypothetical size in Risk').href = studyUrl('risk', scenario.id, attempt.attemptId);
      handoff.append(' · ');
      add(handoff, 'a', 'Review a synthetic backtest in Strategy Lab').href = studyUrl('strategy-lab', scenario.id, attempt.attemptId);
      return;
    }
    const form = add(activity, 'form');
    const fields = add(form, 'fieldset');
    add(fields, 'legend', 'Complete your review');
    const outcome = labeled(fields, 'Learning outcome', 'textarea');
    outcome.required = true;
    outcome.maxLength = 1200;
    add(fields, 'button', 'Save learning outcome').type = 'submit';
    form.addEventListener('submit', event => {
      event.preventDefault();
      submit(() => finishScenario(scenario, attempt, outcome.value, now()));
    });
  }

  function render(focus = false) {
    const view = scenarioView(scenario, attempt);
    heading.textContent = view.stage?.name ?? (attempt.skippedAt ? 'Case skipped' : 'Case review');
    context.textContent = scenario.session + ' · Synthetic ' + scenario.symbol + ' · ' +
      (view.stage?.context ?? 'Visible through ' + clock(view.bars.at(-1).time));
    competing.textContent = view.stage ? 'Competing hypotheses: ' + view.stage.competing : '';
    panel.dataset.stage = view.stage?.id ?? (attempt.skippedAt ? 'skipped' : 'review');
    observations.replaceChildren();
    for (const item of view.observations) add(observations, 'li', item.text);
    candles.replaceChildren();
    for (const bar of view.bars) {
      const row = add(candles, 'tr');
      for (const value of [clock(bar.time), bar.open, bar.high, bar.low, bar.close]) add(row, 'td', String(value));
    }
    chart?.render(view.bars, [], true);
    activity.replaceChildren();
    if (view.stage) showDecision(view);
    else showDebrief(view);
    responses.replaceChildren();
    summary.textContent = 'Saved decisions for this attempt · ' + attempt.responses.length + ' of ' + scenario.stages.length;
    for (const [index, item] of attempt.responses.entries()) {
      const line = add(responses, 'li');
      add(line, 'strong', scenario.stages[index].name + ' · ' + clock(item.visibleBoundary));
      const choices = add(line, 'dl');
      choices.className = 'scenario-choices';
      for (const key of Object.keys(FIELDS)) {
        const pair = add(choices, 'div');
        add(pair, 'dt', labels[key]);
        add(pair, 'dd', item[key]);
      }
      add(line, 'p', 'Cited evidence: ' + item.evidence);
      add(line, 'p', 'Rationale: ' + item.rationale);
    }
    if (!attempt.responses.length) add(responses, 'li', 'No decisions saved.');
    showArchive();
    lock();
    if (focus) heading.focus();
  }

  function start() {
    if (!scenario || busy || pending || conflict || !current()) return;
    record = null;
    attempt = newScenarioAttempt(scenario, crypto.randomUUID());
    render(true);
    status.textContent = 'New scenario attempt ready.';
  }

  async function load() {
    const selection = ++generation;
    controller?.abort();
    controller = new AbortController();
    const token = ownerToken = sessionToken();
    panel.hidden = true;
    picker.disabled = true;
    retry.hidden = reload.hidden = true;
    status.textContent = 'Loading scenario attempts…';
    let opened;
    try {
      const owner = await ownerFor(token, AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]));
      opened = await openLearningRecords(owner);
      const rows = await opened.list(SCENARIO_KIND);
      if (selection !== generation || !current()) return;
      store?.close();
      store = opened;
      opened = null;
      scenario = SCENARIO_CASES.find(item => item.id === picker.value);
      records = rows.filter(row => validScenarioRow(scenario, row))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || b.id.localeCompare(a.id));
      record = records[0] ?? null;
      attempt = record?.value ?? newScenarioAttempt(scenario, crypto.randomUUID());
      pending = null;
      busy = conflict = false;
      panel.hidden = false;
      if (!chart) {
        try { chart = mountChartViewport(canvas, overlay, () => {}); }
        catch { chartShell.hidden = true; }
      }
      render();
      status.textContent = record ? 'Resumed the last committed stage.' : 'Read the visible evidence before deciding.';
    } catch {
      if (selection !== generation || !current()) return;
      status.textContent = 'Could not open device records. Check your session or storage and retry.';
      reload.hidden = false;
    } finally { opened?.close(); }
  }

  const now = () => new Date().toISOString();
  function submit(next) {
    try { save(next()); }
    catch (error) { status.textContent = error.message; }
  }

  async function save(next) {
    if (busy || conflict || !next || !current()) return;
    pending ??= scenarioMutation(next, record?.revision ?? 0, crypto.randomUUID());
    const selection = generation;
    busy = true;
    lock();
    status.textContent = 'Saving on this device…';
    try {
      const result = await store.save(pending);
      if (selection !== generation || !current()) return;
      if (result.status !== 'saved') {
        conflict = true;
        status.textContent = 'Another tab saved this attempt. Your proposed decision is retained. Reload the saved attempt to continue.';
        return;
      }
      record = result.record;
      attempt = record.value;
      records = [record, ...records.filter(row => row.id !== record.id)];
      pending = null;
      render(true);
      status.textContent = 'Saved on this device.';
    } catch {
      if (selection === generation && current()) status.textContent = 'Save failed. The visible stage is unchanged. Retry the same save.';
    } finally {
      if (selection === generation && current()) { busy = false; lock(); }
    }
  }

  function clearPrivate() {
    ++generation;
    controller?.abort();
    store?.close();
    chart?.close();
    store = chart = attempt = record = pending = null;
    records = [];
    panel.hidden = true;
    for (const node of [activity, responses, attempts, candles, observations]) node.replaceChildren();
  }

  picker.addEventListener('change', () => {
    const url = new URL(location.href);
    url.searchParams.set('case', picker.value);
    window.history.replaceState(window.history.state, '', url);
    pageSize = 10;
    load();
  });
  window.addEventListener('pagehide', clearPrivate);
  window.addEventListener('pageshow', event => { if (event.persisted) load(); });
  window.addEventListener('storage', event => {
    if ((!event.key || event.key === SESSION) && !current()) { clearPrivate(); load(); }
  });
  window.addEventListener('focus', () => { if (!current()) { clearPrivate(); load(); } });
  load();
}
