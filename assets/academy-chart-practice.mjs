import { ownerFor, SESSION, sessionToken } from './academy-dashboard.mjs';
import { openLearningRecords } from './learning-records.mjs';
import { ACTIONS, CHART_PRACTICE, DRAWINGS, RECTANGLES, chartFixture, chartMutation,
  editDrawings, newChartAttempt, nextChartDecision, validateChartAttempt, visibleChart } from './academy-chart-practice-state.mjs';
import { mountChartViewport } from './academy-chart-viewport.mjs';

function add(parent, tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  parent.append(node);
  return node;
}

function field(parent, title, type, values) {
  const label = add(parent, 'label');
  add(label, 'span', title);
  const input = add(label, values ? 'select' : 'input');
  if (values) for (const [value, name] of values) add(input, 'option', name).value = value;
  else input.type = type;
  return input;
}

function button(parent, title, action) {
  const control = add(parent, 'button', title);
  control.type = 'button';
  control.addEventListener('click', action);
  return control;
}

const choices = options => options.map(option => [option, option]);
const clock = time => new Date(time * 1000).toISOString().slice(11, 16) + ' UTC';

export function mountChartPractice(root, exercise) {
  root.classList.add('chart-practice');
  const head = add(root, 'p', 'Synthetic teaching data · five-minute closed candles · NQ or ES');
  const symbol = field(root, 'Instrument', null, choices(['NQ', 'ES']));
  const selected = new URL(location.href).searchParams.get('instrument');
  if (['NQ', 'ES'].includes(selected)) symbol.value = selected;
  const status = add(root, 'p', 'Loading device records…');
  status.setAttribute('role', 'status');
  const retryLoad = button(root, 'Retry loading workspace', () => load());
  retryLoad.hidden = true;
  const workspace = add(root, 'div');
  workspace.hidden = true;
  const boundary = add(workspace, 'h2');
  boundary.tabIndex = -1;
  const chartShell = add(workspace, 'div');
  chartShell.className = 'chart-practice-canvas';
  const canvas = add(chartShell, 'div');
  canvas.setAttribute('aria-label', 'Candlesticks for the visible boundary');
  const overlay = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  overlay.setAttribute('aria-hidden', 'true');
  chartShell.append(overlay);
  const caption = add(workspace, 'p', 'Chart by ');
  const credit = add(caption, 'a', 'TradingView Lightweight Charts');
  credit.href = 'https://www.tradingview.com/';
  const zoom = add(workspace, 'div');
  zoom.className = 'chart-practice-actions';
  for (const [key, name] of [['in', 'Zoom in'], ['out', 'Zoom out'], ['left', 'Pan left'],
    ['right', 'Pan right'], ['fit', 'Reset chart view']]) button(zoom, name, () => viewport?.view(key));
  const tableDetails = add(workspace, 'details');
  add(tableDetails, 'summary', 'Read visible candle values');
  const table = add(tableDetails, 'table');
  const header = add(add(table, 'thead'), 'tr');
  for (const name of ['Bar close', 'Open', 'High', 'Low', 'Close']) add(header, 'th', name).scope = 'col';
  const tableBody = add(table, 'tbody');
  const controls = add(workspace, 'fieldset');
  add(controls, 'legend', 'Drawings and attempt');
  add(controls, 'p', 'Choose an anchor on the chart or in the drawing fields. Rectangles use two candle and price anchors.');
  const form = add(controls, 'form');
  const type = field(form, 'Drawing type', null, choices(DRAWINGS));
  const start = field(form, 'Anchor candle', null, []);
  const price = field(form, 'Anchor price', 'number');
  const end = field(form, 'End candle', null, []);
  const endPrice = field(form, 'End price', 'number');
  const label = field(form, 'Optional label', 'text');
  label.maxLength = 100;
  price.step = endPrice.step = '0.25';
  const addDrawing = add(form, 'button', 'Add drawing');
  addDrawing.type = 'submit';
  const tools = add(controls, 'div');
  tools.className = 'chart-practice-actions';
  const undo = button(tools, 'Undo drawing', () => edit('undo'));
  const redo = button(tools, 'Redo drawing', () => edit('redo'));
  const clear = button(tools, 'Clear annotations', () => edit('clear'));
  button(tools, 'Save chart analysis', () => persist(attempt));
  button(tools, 'Export annotations', exportDrawings);
  const marks = add(controls, 'details');
  add(marks, 'summary', 'Read visible drawings');
  const markList = add(marks, 'ul');
  const decisionForm = add(controls, 'form');
  const action = field(decisionForm, 'Decision', null, choices(ACTIONS));
  const reason = field(decisionForm, 'Evidence at the current candle', 'text');
  reason.required = true;
  reason.maxLength = 1000;
  const step = add(decisionForm, 'button', 'Save decision and step forward');
  step.type = 'submit';
  const speed = field(decisionForm, 'Replay speed', null, [['400', '0.4 seconds'], ['1000', '1 second'], ['2000', '2 seconds']]);
  speed.value = '1000';
  const play = button(decisionForm, 'Play one step', schedule);
  const pause = button(decisionForm, 'Pause', () => stop(true));
  const attempts = add(workspace, 'div');
  attempts.className = 'chart-practice-actions';
  const repeat = button(attempts, 'Start another attempt', fresh);
  const reload = button(attempts, 'Load latest saved attempt', () => load());
  const retry = button(attempts, 'Retry last save', () => persist(pending?.value));
  reload.hidden = retry.hidden = true;
  const log = add(workspace, 'section');
  add(log, 'h2', 'Decision history');
  const decisions = add(log, 'ol');
  const history = add(workspace, 'details');
  add(history, 'summary', 'Other saved attempts');
  const archive = add(history, 'ul');
  const more = button(history, 'Show older attempts', () => {
    pageSize += 10;
    drawArchive();
    archive.children[pageSize - 10]?.querySelector('button')?.focus();
  });

  let fixture, attempt, record, records = [], pending, store, viewport, token, controller, generation = 0;
  let timer, draftTimer, corner, busy = false, conflict = false, pageSize = 10, dirty = false;
  const current = () => token === sessionToken();

  function stop(announce = false) {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
      if (announce) status.textContent = 'Replay paused at the saved boundary.';
    }
    pause.disabled = true;
    play.disabled = busy || conflict || Boolean(pending);
  }

  function selection() {
    corner = null;
    const rectangle = RECTANGLES.includes(type.value);
    for (const control of [end, endPrice]) control.parentElement.hidden = !rectangle;
    price.parentElement.hidden = type.value === 'Vertical marker';
  }
  type.addEventListener('change', selection);
  selection();

  function resetAttemptInputs() {
    form.reset();
    start.value = end.value = '';
    action.selectedIndex = 0;
    reason.value = '';
    selection();
  }

  function candleOptions(select, bars) {
    const old = select.value;
    select.replaceChildren();
    for (const bar of bars) add(select, 'option', clock(bar.time)).value = String(bar.time);
    select.value = bars.some(bar => String(bar.time) === old) ? old : String(bars.at(-1).time);
  }

  function drawArchive() {
    archive.replaceChildren();
    const rows = records.filter(row => row.id !== attempt.attemptId);
    for (const row of rows.slice(0, pageSize)) {
      button(add(archive, 'li'), new Date(row.updatedAt).toLocaleString() + ' · ' +
        row.value.cursor + ' closed candles · ' + row.value.drawings.length + ' drawings', () => {
        if (busy || pending || conflict || dirty || !current()) {
          status.textContent = 'Save or resolve the current attempt before opening another.';
          return;
        }
        stop();
        record = row;
        attempt = row.value;
        resetAttemptInputs();
        render(true);
        boundary.focus();
      });
    }
    if (!rows.length) add(archive, 'li', 'No other saved attempts for this dataset.');
    more.hidden = rows.length <= pageSize;
  }

  function render(reset = false) {
    const { bars, drawings } = visibleChart(fixture, attempt);
    boundary.textContent = (fixture.replay ? 'Replay through bar ' : 'Annotation through bar ') + bars.length +
      ' · ' + clock(bars.at(-1).time);
    workspace.dataset.visibleBars = String(bars.length);
    head.textContent = fixture.dataset + ' v' + fixture.datasetVersion + ' · synthetic five-minute candles';
    viewport?.render(bars, drawings, reset);
    tableBody.replaceChildren();
    for (const bar of bars) {
      const row = add(tableBody, 'tr');
      for (const value of [clock(bar.time), bar.open, bar.high, bar.low, bar.close]) add(row, 'td', String(value));
    }
    candleOptions(start, bars);
    candleOptions(end, bars);
    if (!price.value) price.value = bars.at(-1).close;
    markList.replaceChildren();
    for (const item of drawings) add(markList, 'li', [item.type, clock(item.time), item.price,
      item.endTime ? clock(item.endTime) : undefined, item.endPrice, item.label].filter(Boolean).join(' · '));
    if (!drawings.length) add(markList, 'li', 'No drawings.');
    undo.disabled = !attempt.undo.length;
    redo.disabled = !attempt.redo.length;
    clear.disabled = !drawings.length;
    decisionForm.hidden = !fixture.replay || bars.length === fixture.bars.length;
    decisions.replaceChildren();
    for (const item of attempt.decisions) add(decisions, 'li', 'Bar ' + item.bar + ' · ' +
      item.barClose + ' · ' + item.action + ' · ' + item.reason);
    if (!attempt.decisions.length) add(decisions, 'li', fixture.replay ? 'No decisions saved.' : 'This exercise uses drawings.');
    drawArchive();
  }

  function lockUI() {
    controls.disabled = busy || conflict || Boolean(pending);
    symbol.disabled = busy || conflict || Boolean(pending) || dirty;
    repeat.disabled = busy || conflict || Boolean(pending) || dirty;
    retry.hidden = busy || conflict || !pending;
    reload.hidden = !conflict;
  }

  async function load() {
    const selection = ++generation;
    stop();
    controller?.abort();
    controller = new AbortController();
    token = sessionToken();
    const requested = token;
    workspace.hidden = true;
    retryLoad.hidden = true;
    symbol.disabled = true;
    status.textContent = 'Loading device records…';
    let opened;
    try {
      const owner = await ownerFor(requested, AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]));
      opened = await openLearningRecords(owner);
      const rows = await opened.list(CHART_PRACTICE);
      if (selection !== generation || requested !== sessionToken()) return;
      store?.close();
      store = opened;
      opened = null;
      fixture = chartFixture(exercise, symbol.value);
      records = rows.filter(row => validateChartAttempt(row, fixture))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || b.id.localeCompare(a.id));
      record = records.find(row => !fixture.replay || row.value.cursor < fixture.bars.length) ?? records[0];
      attempt = record?.value ?? newChartAttempt(fixture, crypto.randomUUID());
      resetAttemptInputs();
      pending = null;
      busy = conflict = dirty = false;
      workspace.hidden = false;
      if (!viewport) {
        try { viewport = mountChartViewport(canvas, overlay, anchor); }
        catch { chartShell.hidden = zoom.hidden = true; }
      }
      render(true);
      lockUI();
      status.textContent = (record ? 'Resumed saved device analysis.' : 'Ready for a new attempt.') +
        (viewport ? '' : ' Interactive chart unavailable. Use the candle table and drawing fields.');
    } catch {
      if (selection !== generation || requested !== sessionToken()) return;
      status.textContent = 'Could not open the practice workspace. Check the session and device storage, then retry.';
      retryLoad.hidden = false;
    } finally { opened?.close(); }
  }

  async function persist(next, moveFocus = false) {
    if (busy || conflict || !next || !current()) return;
    clearTimeout(draftTimer);
    stop();
    pending ??= chartMutation(next, record?.revision ?? 0, crypto.randomUUID());
    const mutation = pending;
    const selection = generation;
    const advances = mutation.value.cursor > attempt.cursor;
    busy = true;
    lockUI();
    status.textContent = 'Saving on this device…';
    try {
      const result = await store.save(mutation);
      if (selection !== generation || !current()) return;
      if (result.status !== 'saved') {
        conflict = true;
        status.textContent = 'Another tab saved this attempt. Review your current drawings and rationale before loading the latest saved attempt.';
        return;
      }
      record = result.record;
      records = [record, ...records.filter(row => row.id !== record.id)];
      attempt = record.value;
      pending = null;
      dirty = false;
      if (advances) reason.value = '';
      render();
      status.textContent = 'Saved on this device.' + (advances ? ' Replay paused at the next closed candle.' : '');
      if (moveFocus || advances) boundary.focus();
    } catch {
      if (selection === generation && current()) status.textContent =
        'The save failed. The visible boundary is unchanged. Retry the same save.';
    } finally {
      if (selection === generation && current()) {
        busy = false;
        lockUI();
        stop();
      }
    }
  }

  function edit(operation, item) {
    if (!attempt || busy || pending || conflict || !current()) return;
    try {
      const next = editDrawings(fixture, attempt, operation, item);
      if (next === attempt) return;
      attempt = next;
      dirty = true;
      render();
      lockUI();
      status.textContent = 'Saving drawing changes shortly.';
      clearTimeout(draftTimer);
      draftTimer = setTimeout(() => { if (dirty) persist(attempt); }, 800);
    } catch (error) { status.textContent = error.message; }
  }

  function anchor(time, value) {
    if (controls.disabled || !current()) return;
    if (RECTANGLES.includes(type.value)) {
      if (corner) {
        const [first, second] = [corner, { time, value }].sort((a, b) => a.time - b.time);
        start.value = String(first.time);
        price.value = first.value;
        end.value = String(second.time);
        endPrice.value = second.value;
        corner = null;
        status.textContent = 'Rectangle anchors selected. Choose Add drawing.';
        return;
      }
      corner = { time, value };
      status.textContent = 'First rectangle corner selected. Choose the second corner.';
    } else status.textContent = 'Drawing anchor selected at ' + clock(time) + '.';
    start.value = String(time);
    price.value = value;
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const mark = { type: type.value, time: Number(start.value), price: Number(price.value), label: label.value.trim() };
    if (RECTANGLES.includes(mark.type)) Object.assign(mark, { endTime: Number(end.value), endPrice: Number(endPrice.value) });
    edit('add', mark);
    corner = null;
  });

  function advance() {
    stop();
    if (!current() || !decisionForm.reportValidity()) return;
    try {
      persist(nextChartDecision(fixture, attempt, action.value, reason.value, new Date().toISOString()), true);
    } catch (error) { status.textContent = error.message; }
  }

  function schedule() {
    if (document.hidden || !decisionForm.reportValidity() || busy || pending || conflict) return;
    stop();
    play.disabled = true;
    pause.disabled = false;
    status.textContent = 'Playing one step. The next candle opens after this decision is saved.';
    timer = setTimeout(() => {
      timer = undefined;
      if (!document.hidden && current()) advance();
      else stop();
    }, Number(speed.value));
  }

  function fresh() {
    stop();
    if (!current() || dirty || pending || conflict) return;
    attempt = newChartAttempt(fixture, crypto.randomUUID());
    record = null;
    resetAttemptInputs();
    render(true);
    status.textContent = 'New attempt ready. Earlier saved evidence is available below.';
    boundary.focus();
  }

  function exportDrawings() {
    if (!current()) return;
    const data = { schemaVersion: 1, dataset: attempt.dataset, datasetVersion: attempt.datasetVersion,
      attemptId: attempt.attemptId, visibleThrough: new Date(visibleChart(fixture, attempt).bars.at(-1).time * 1000).toISOString(),
      drawings: visibleChart(fixture, attempt).drawings };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = attempt.dataset.toLowerCase() + '-annotations.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    status.textContent = 'Annotation export prepared.';
  }

  function clearPrivate() {
    stop();
    clearTimeout(draftTimer);
    ++generation;
    controller?.abort();
    store?.close();
    store = attempt = record = pending = null;
    records = [];
    viewport?.close();
    viewport = null;
    workspace.hidden = true;
    reason.value = label.value = price.value = endPrice.value = '';
    for (const node of [overlay, tableBody, archive, decisions, markList]) node.replaceChildren();
  }

  symbol.addEventListener('change', () => {
    const url = new URL(location.href);
    url.searchParams.set('instrument', symbol.value);
    window.history.replaceState(window.history.state, '', url);
    load();
  });
  decisionForm.addEventListener('submit', event => { event.preventDefault(); advance(); });
  decisionForm.addEventListener('input', () => stop(true));
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(true); });
  window.addEventListener('pagehide', () => {
    if (dirty && current() && !pending && !busy && !conflict) persist(attempt);
    clearPrivate();
  });
  window.addEventListener('pageshow', event => { if (event.persisted) load(); });
  window.addEventListener('storage', event => {
    if ((!event.key || event.key === SESSION) && !current()) { clearPrivate(); load(); }
  });
  window.addEventListener('focus', () => { if (!current()) { clearPrivate(); load(); } });
  load();
}
