import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chartFixture, chartMutation, editDrawings, newChartAttempt, nextChartDecision,
  validateChartAttempt, visibleChart } from '../assets/academy-chart-practice-state.mjs';

const fixture = chartFixture('13', 'NQ');
const at = '2026-12-03T11:00:00Z';

test('two attempts produce the same boundary and only closed bars and drawings', () => {
  const result = ['a', 'b'].map(attemptId => {
    const blank = newChartAttempt(fixture, attemptId);
    const initial = visibleChart(fixture, blank);
    const future = { type: 'Fair value gap', time: initial.bars[1].time, endTime: fixture.bars[4].time,
      price: 20002, endPrice: 20005, label: '' };
    assert.throws(() => editDrawings(fixture, blank, 'add', future), /visible candles/);
    assert.equal(visibleChart(fixture, { ...blank, drawings: [future] }).drawings.length, 0);
    const drawn = editDrawings(fixture, blank, 'add', { type: 'Liquidity', time: initial.bars.at(-1).time,
      price: 20002, label: 'Observed low' });
    const next = nextChartDecision(fixture, drawn, 'Wait', 'Need a confirmed break', at);
    assert.equal(drawn.cursor, 4);
    assert.equal(next.cursor, 5);
    assert.equal(next.decisions[0].bar, 4);
    assert.equal(next.decisions[0].barClose, new Date(initial.bars.at(-1).time * 1000).toISOString());
    assert.equal(validateChartAttempt({ id: attemptId, value: next }, fixture), true);
    return visibleChart(fixture, next);
  });
  assert.deepEqual(result[0], result[1]);
  assert.throws(() => nextChartDecision(fixture, newChartAttempt(fixture, 'a'), 'Wait', ' ', at), /rationale/);
});

test('a failed write leaves the prior snapshot intact and the retry can reuse the operation', () => {
  const saved = newChartAttempt(fixture, 'attempt');
  const next = nextChartDecision(fixture, saved, 'Skip', 'No qualifying setup', at);
  const operation = chartMutation(next, 3, 'same-operation');
  const failed = () => { throw new Error('Quota exceeded'); };
  assert.throws(() => failed(operation), /Quota/);
  assert.equal(visibleChart(fixture, saved).bars.length, 4);
  assert.deepEqual(chartMutation(next, 3, 'same-operation'), operation);
  assert.equal(validateChartAttempt({ id: 'attempt', value: { ...next, cursor: 6 } }, fixture), false);
});

test('drawing coordinates and undo/redo survive serialization', () => {
  const dataset = chartFixture('11', 'ES');
  const draft = newChartAttempt(dataset, 'annotation');
  const mark = { type: 'Order block', time: dataset.bars[0].time, endTime: dataset.bars[2].time,
    price: 5002, endPrice: 5005, label: '<example>' };
  const saved = JSON.parse(JSON.stringify(editDrawings(dataset, draft, 'add', mark)));
  const undo = editDrawings(dataset, saved, 'undo');
  assert.deepEqual(undo.drawings, []);
  assert.deepEqual(editDrawings(dataset, undo, 'redo').drawings, [mark]);
  assert.deepEqual(editDrawings(dataset, saved, 'clear').drawings, []);
});
