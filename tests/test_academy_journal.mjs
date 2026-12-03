import assert from 'node:assert/strict';
import test from 'node:test';
import { dateInZone, monthAfter, normalizeReflection, reflectionFields, reviewCounts, validDate } from '../assets/academy-journal-model.mjs';

test('study date and reviews use local dates without merging same-day entries', () => {
  const instant = new Date('2026-03-02T00:30:00Z');
  assert.equal(dateInZone('America/Los_Angeles', instant), '2026-03-01');
  assert.equal(dateInZone('Asia/Kolkata', instant), '2026-03-02');
  assert.equal(dateInZone('Invalid/Zone', instant), '');
  assert.equal(dateInZone('+05:30', instant), '');
  assert.equal(validDate('2026-02-29'), false);
  assert.equal(monthAfter('2026-12', 1), '2027-01');
  const entry = studyDate => ({ studyDate, archived: false });
  assert.deepEqual(reviewCounts([entry('2026-03-01'), entry('2026-03-02'), entry('2026-03-02'),
    { studyDate: '2026-03-03', archived: true }, entry('2026-02-28')], '2026-03-02'), { week: 2, month: 3 });
});

test('reflection records preserve valid lesson references and exclude foreign data', () => {
  const value = { studyDate: '2026-03-02', timeZone: 'Asia/Kolkata', period: 'daily', session: 'First session',
    concept: 'liquidity', relatedLesson: 'liquidity', confidence: 3, attempt: 'unknown', archived: false, tags: ['review'],
    ...Object.fromEntries(reflectionFields.map(field => [field, 'fixture'])), net_pnl: 200 };
  const catalog = new Set(['liquidity']);
  const reflection = normalizeReflection(value, catalog);
  assert.deepEqual(reflection.lessonIds, ['liquidity']);
  assert.equal(reflection.attempt, 'unknown');
  assert.equal('net_pnl' in reflection, false);
  assert.equal(normalizeReflection({ ...value, confidence: 6 }, catalog), null);
  assert.equal(normalizeReflection({ ...value, studyDate: '' }, catalog), null);
  assert.equal(normalizeReflection({ ...value, studyDate: '' }, catalog, true).studyDate, '');
});
