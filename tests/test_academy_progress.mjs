import assert from 'node:assert/strict';
import { test } from 'node:test';
import { learningAnalytics } from '../assets/academy-progress-model.mjs';

const catalog = {
  lessons: [{ id: 'a', version: 2, prerequisites: [] }, { id: 'b', version: 2, prerequisites: ['a'] }],
  tracks: [{ name: 'Foundations', sequence: ['a', 'b'] }], playbooks: ['P01'],
  assessments: [{ id: 'quiz', version: 'current', title: 'Quiz' }],
  assignments: [{ id: 'exercise', lessonIds: ['b'] }], threshold: 60,
};
const time = day => day + 'T12:00:00Z';
const day = at => at.slice(0, 10);
const analytics = (input = {}, range = {}) => learningAnalytics(catalog, {
  progress: [], assessments: [], assignments: [], notes: [], journal: [], playbooks: [], practice: [], ...input,
}, { dayFor: day, today: '2026-12-03', ...range });

test('a completed lesson retains one credit after serialization and replay', () => {
  const record = { id: 'a', version: 2, status: 'completed', at: time('2026-12-02') };
  const restored = JSON.parse(JSON.stringify(record));
  assert.equal(restored.id, 'a');
  const original = analytics({ progress: [record] });
  const replayed = analytics({ progress: [restored, { ...restored, at: time('2026-12-03') }] });
  for (const result of [original, replayed]) {
    assert.equal(result.conceptsDone, 1);
    assert.deepEqual(result.topics.filter(topic => topic.complete).map(topic => topic.id), ['a']);
    assert.deepEqual(result.modules, [{ title: 'Foundations', count: 1, total: 2 }]);
  }
});

test('foreign, absent and malformed progress inputs earn no completion', () => {
  const foreign = { id: 'foreign-lesson', version: 2, status: 'completed', at: time('2026-12-02') };
  const invalidDate = { ...foreign, id: 'b', at: 'invalid' };
  const result = analytics({ progress: [null, '', foreign, invalidDate] });
  assert.equal(result.conceptsDone, 0);
  assert.equal(result.calendar.size, 0);
  assert.deepEqual(result.modules, [{ title: 'Foundations', count: 0, total: 2 }]);
});

function attempt(id, date, score, version = 'current') {
  const items = Array.from({ length: 5 }, (_, q) => ({ id: String(q), concept: 'b' }));
  return { id, value: { setId: 'quiz', score, version, submittedAt: time(date), items,
    review: items.map((item, q) => ({ id: item.id, correct: score === null ? null : q < score / 20 })),
  } };
}

test('partial module shows one of two and stays incomplete; absent grades stay unavailable', () => {
  const input = { progress: [
    { id: 'a', version: 2, status: 'completed', at: time('2026-12-02') },
    { id: 'b', version: 1, status: 'completed', at: time('2026-12-01') },
  ], assessments: [attempt('manual', '2026-12-03', null)] };
  const result = analytics(input);
  assert.deepEqual(result.modules, [{ title: 'Foundations', count: 1, total: 2 }]);
  assert.equal(result.conceptsDone, 1);
  assert.equal(result.modulesDone, 0);
  assert.equal(result.assessments, 1);
  assert.deepEqual([result.latest, result.average, result.best], [null, null, null]);
  assert.deepEqual(result.review.map(row => row.id), ['b']);
  const empty = analytics(input, { from: '2026-12-04' });
  assert.deepEqual([empty.latest, empty.average, empty.best, empty.assessments], [null, null, null, 0]);
});

test('current retakes preserve latest, best and mean and drive dated topic review', () => {
  const result = analytics({ assessments: [
    attempt('first', '2026-12-01', 80), attempt('second', '2026-12-02', 40),
    attempt('manual', '2026-12-03', null), attempt('old-rubric', '2026-12-03', 100, 'old'),
  ] });
  assert.deepEqual([result.latest, result.average, result.best, result.assessments], [40, 60, 80, 4]);
  assert.deepEqual(result.review.map(row => [row.id, row.reviewDate, row.score]), [['b', '2026-12-02', 40]]);
});

test('counts unique briefs, replays and playbooks and groups dated activity', () => {
  const result = analytics({
    assignments: ['one', 'two'].map(id => ({ id, value: { assignmentId: 'exercise', submittedAt: time('2026-12-03') } })),
    playbooks: [{ value: { key: 'P01', revisions: [{ at: time('2026-12-02') }, { at: time('2026-12-03') }] } }],
    practice: ['2026-12-02', '2026-12-03'].map(date => ({ id: 'replay', at: time(date) })),
    journal: [{ id: 'reflection', updatedAt: time('2026-12-02'), value: { studyDate: '2026-12-01' } }],
    notes: [{ id: 'note', updatedAt: time('2026-12-02') }],
    goals: { metric: 'learning-activities', daily: 2, weekly: 5 },
  }, { from: '2026-12-02' });
  assert.deepEqual([result.assignments, result.playbooks, result.practiceCount, result.journal, result.notes], [1, 1, 1, 0, 1]);
  assert.equal(result.calendar.size, 2);
  assert.equal(result.topics[1].date, '2026-12-03');
  assert.equal(result.topics[1].practiced, true);
  assert.deepEqual(result.goals.map(row => [row.count, row.target]), [[4, 2], [8, 5]]);
});

test('recorded time clips to the selection, ignores inactive time and collapses overlap', () => {
  const interval = (from, to, active = true) => ({
    value: { startedAt: '2026-12-03T12:' + from + ':00Z', endedAt: '2026-12-03T12:' + to + ':00Z', active },
  });
  assert.equal(analytics().studyMinutes, null);
  const result = analytics({ intervals: [interval('00', '15'), interval('10', '20'), interval('20', '30', false)] },
    { start: Date.parse('2026-12-03T12:05:00Z'), end: Date.parse('2026-12-03T12:18:00Z') });
  assert.equal(result.studyMinutes, 13);
  assert.equal(result.calendar.size, 1);
  assert.equal(result.calendar.get('2026-12-03').length, 2);
});

test('midnight is an exclusive end for timer activity, weekly totals and goals', () => {
  const input = {
    intervals: [{ id: 'night', value: { active: true,
      startedAt: '2026-12-06T23:40:00Z', endedAt: '2026-12-07T00:00:00Z' } }],
    goals: { metric: 'learning-activities', daily: 1, weekly: 1 },
  };
  const result = analytics(input, { today: '2026-12-07' });
  assert.deepEqual([...result.calendar.keys()], ['2026-12-06']);
  assert.deepEqual([...result.weeks.keys()], ['2026-11-30']);
  assert.deepEqual(result.goals.map(goal => goal.count), [0, 0]);
  assert.equal(result.studyMinutes, 20);
});

test('a session crossing the selected cutoff counts once inside the range without moving goals', () => {
  const input = {
    intervals: [{ id: 'night', value: { active: true,
      startedAt: '2026-12-06T23:50:00Z', endedAt: '2026-12-07T00:05:00Z' } }],
    goals: { metric: 'learning-activities', daily: 1, weekly: 1 },
  };
  const result = analytics(input, { today: '2026-12-07', to: '2026-12-06', end: Date.parse('2026-12-07T00:00:00Z') });
  assert.equal(result.studyMinutes, 10);
  assert.equal(result.calendar.get('2026-12-06')?.length, 1);
  assert.deepEqual(result.goals.map(goal => goal.count), [1, 1]);
});
