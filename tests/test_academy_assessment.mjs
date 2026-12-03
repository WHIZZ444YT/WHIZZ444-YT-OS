import assert from 'node:assert/strict';
import test from 'node:test';
import { assessmentStats, gradeAssessment } from '../assets/academy-assessment-model.mjs';

const item = (id, type, correct) => ({
  id, type, correct, options: [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
  concept: 'fixture', conceptTitle: 'Fixture concept',
});
const items = [item('one', 'boolean', ['a']), item('two', 'multiple', ['a', 'b']),
  item('three', 'chart', ['b']), item('four', 'open', [])];
const answers = { one: ['a'], two: ['b', 'a'], three: ['b'], four: 'For manual review' };

test('rejects omissions, extra choices and duplicate option identities before any grade', () => {
  assert.deepEqual(gradeAssessment(items, {}), { invalid: 'one' });
  assert.deepEqual(gradeAssessment(items, { ...answers, two: ['a', 'a'] }), { invalid: 'two' });
  assert.deepEqual(gradeAssessment(items, { ...answers, three: ['region-unknown'] }), { invalid: 'three' });
  assert.deepEqual(gradeAssessment(items, { ...answers, four: ' ' }), { invalid: 'four' });
  assert.deepEqual(gradeAssessment(items, { ...answers, one: ['a', 'b'] }), { invalid: 'one' });
});

test('orders the frozen selections, grades exact sets and excludes manual review from the denominator', () => {
  const grade = gradeAssessment(items, answers);
  assert.equal(grade.score, 100);
  assert.equal(grade.correctCount, 3);
  assert.equal(grade.questionCount, 3);
  assert.deepEqual(grade.review[1].answer, ['a', 'b']);
  assert.equal(grade.review[3].correct, null);
  const wrong = gradeAssessment(items, { ...answers, two: ['a', 'c'], three: ['a'] });
  assert.equal(wrong.correctCount, 1);
  const stats = assessmentStats([
    { ...grade, items, submittedAt: '2026-12-03T01:00:00.000Z' },
    { ...wrong, items, submittedAt: '2026-12-03T01:00:01.000Z' },
  ]);
  assert.equal(stats.best, 100);
  assert.equal(stats.latest, 100 / 3);
  assert.equal(stats.average, (100 + 100 / 3) / 2);
  assert.deepEqual(stats.gaps, [{ id: 'fixture', label: 'Fixture concept', missed: 2 }]);
});
