import { closedBarTime } from './ict-practice-state.mjs';

export const CHART_PRACTICE = 'chart-practice';
export const DRAWINGS = ['Horizontal level', 'Vertical marker', 'Range rectangle', 'Text label',
  'Liquidity', 'Fair value gap', 'Order block', 'Entry', 'Stop', 'Target'];
export const ACTIONS = ['Wait', 'Skip', 'Enter long', 'Enter short'];
export const RECTANGLES = ['Range rectangle', 'Fair value gap', 'Order block'];
export const REPLAY_ROWS = [[4,6,2,5],[5,7,3,6],[6,7,1,3],[3,4,0,2],[2,7,1,6],[6,10,5,9],
  [9,12,8,11],[11,12,7,8],[8,10,6,9],[9,14,8,13],[13,15,12,14],[14,15,9,10]];
export const ANNOTATION_ROWS = [[5,7,3,6],[6,7,1,3],[3,4,2,3],[3,4,0,2],[2,8,2,7],[7,10,5,9]];

export function chartFixture(exercise, symbol) {
  if (!['11', '13'].includes(exercise) || !['NQ', 'ES'].includes(symbol)) throw new Error('Unknown teaching dataset.');
  const replay = exercise === '13';
  const offset = symbol === 'ES' ? 5000 : 20000;
  const bars = (replay ? REPLAY_ROWS : ANNOTATION_ROWS).map(([o, h, l, c], i) => ({
    time: Date.parse(closedBarTime(i + 1)) / 1000,
    open: offset + o, high: offset + h, low: offset + l, close: offset + c,
  }));
  return { exercise, symbol, dataset: 'EDU-' + symbol + (replay ? '-REPLAY-01' : '-ANNOTATION-01'),
    datasetVersion: 1, replay, initial: replay ? 4 : bars.length, bars };
}

export function newChartAttempt(fixture, attemptId) {
  return { exercise: fixture.exercise, dataset: fixture.dataset, datasetVersion: fixture.datasetVersion,
    attemptId, cursor: fixture.initial, decisions: [], drawings: [], undo: [], redo: [] };
}

export function visibleChart(fixture, attempt) {
  if (!Number.isInteger(attempt.cursor) || attempt.cursor < fixture.initial || attempt.cursor > fixture.bars.length) {
    throw new Error('Invalid visible candle boundary.');
  }
  const bars = fixture.bars.slice(0, attempt.cursor);
  const times = new Set(bars.map(bar => bar.time));
  return { bars, drawings: attempt.drawings.filter(item => validDrawing(item, times)) };
}

function validDrawing(item, times) {
  if (!DRAWINGS.includes(item?.type) || !times.has(item.time) ||
    typeof item.label !== 'string' || item.label.length > 100) return false;
  const price = value => Number.isFinite(value) && value > 0 && value <= 1e7;
  if (item.type === 'Vertical marker') return true;
  return price(item.price) && (!RECTANGLES.includes(item.type) ||
    (times.has(item.endTime) && item.endTime > item.time && price(item.endPrice) && item.endPrice !== item.price));
}

export function validateChartAttempt(row, fixture) {
  const value = row?.value;
  if (row?.id !== value?.attemptId || value?.exercise !== fixture.exercise || value.dataset !== fixture.dataset ||
      value.datasetVersion !== fixture.datasetVersion || !Array.isArray(value.decisions) ||
      !Array.isArray(value.drawings) || !Array.isArray(value.undo) || !Array.isArray(value.redo)) return false;
  try {
    const { bars, drawings } = visibleChart(fixture, value);
    const times = new Set(bars.map(bar => bar.time));
    return value.cursor === fixture.initial + value.decisions.length && value.drawings.length === drawings.length &&
      value.drawings.length <= 100 && [value.undo, value.redo].every(stack => stack.length <= 20 &&
        stack.every(items => Array.isArray(items) && items.length <= 100 && items.every(item => validDrawing(item, times)))) &&
      value.decisions.every((record, i) => record.bar === fixture.initial + i &&
        record.nextCursor === record.bar + 1 && record.barClose === closedBarTime(record.bar) &&
        ACTIONS.includes(record.action) && typeof record.reason === 'string' && record.reason.trim() &&
        record.reason.length <= 1000 && typeof record.at === 'string' && Number.isFinite(Date.parse(record.at)));
  } catch { return false; }
}

export function editDrawings(fixture, attempt, action, item) {
  const { bars } = visibleChart(fixture, attempt);
  if (action === 'undo') return attempt.undo.length ? { ...attempt, drawings: attempt.undo.at(-1),
    undo: attempt.undo.slice(0, -1), redo: [...attempt.redo, attempt.drawings].slice(-20) } : attempt;
  if (action === 'redo') return attempt.redo.length ? { ...attempt, drawings: attempt.redo.at(-1),
    redo: attempt.redo.slice(0, -1), undo: [...attempt.undo, attempt.drawings].slice(-20) } : attempt;
  if (action === 'clear' && !attempt.drawings.length) return attempt;
  if (action !== 'clear' && (!validDrawing(item, new Set(bars.map(bar => bar.time))) || attempt.drawings.length >= 100)) {
    throw new Error('Use visible candles, valid prices and distinct rectangle corners. Limit 100 drawings.');
  }
  return { ...attempt, drawings: action === 'clear' ? [] : [...attempt.drawings, item],
    undo: [...attempt.undo, attempt.drawings].slice(-20), redo: [] };
}

export function nextChartDecision(fixture, attempt, action, reason, at) {
  const { bars } = visibleChart(fixture, attempt);
  if (!fixture.replay || bars.length >= fixture.bars.length) throw new Error('This replay is complete.');
  const cleaned = reason.trim();
  if (!ACTIONS.includes(action) || !cleaned || cleaned.length > 1000) {
    throw new Error('Choose a decision and enter a rationale of up to 1,000 characters.');
  }
  const bar = bars.length;
  const decision = { action, reason: cleaned, bar, nextCursor: bar + 1, barClose: closedBarTime(bar), at };
  return { ...attempt, decisions: [...attempt.decisions, decision], cursor: decision.nextCursor };
}

export function chartMutation(value, revision, opId) {
  return { kind: CHART_PRACTICE, id: value.attemptId, revision, opId, value };
}
