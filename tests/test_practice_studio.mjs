import assert from 'node:assert/strict';
import { test } from 'node:test';
import { attemptMatches, attemptMutation, practiceAttemptRows } from '../assets/academy-practice-attempts.mjs';

const identity = { exerciseId: 'lab-15', datasetId: 'EDU-NQ-CONTRACT-RISK-01', datasetVersion: '1', rubricVersion: '1' };
const row = (mutation, date) => ({ id: mutation.id, revision: mutation.revision + 1,
  updatedAt: date + 'T00:00:00Z', value: mutation.value });

test('starting a second attempt keeps the first submitted evidence and uses a new identity', () => {
  const first = row(attemptMutation(identity, { budget: '200' }, { message: 'One contract' }, undefined, 'one', 'first'), '2026-12-01');
  const draft = row(attemptMutation(identity, { budget: '100' }, undefined, undefined, 'two', 'next'), '2026-12-02');
  assert.equal(practiceAttemptRows([first, draft], identity).draft.id, 'two');
  const submission = attemptMutation(identity, { budget: '100' }, { message: 'Zero contracts' }, draft, 'unused', 'submit');
  assert.equal(submission.id, 'two');
  assert.equal(submission.revision, 1);
  assert.deepEqual(practiceAttemptRows([first, row(submission, '2026-12-03')], identity).prior.map(x => x.id), ['two', 'one']);
  assert.equal(first.value.answers.budget, '200');
});

test('dataset and rubric mismatches retain older evidence without resuming outdated drafts', () => {
  const first = row(attemptMutation(identity, { budget: '200' }, undefined, undefined, 'one', 'first'), '2026-12-01');
  for (const key of ['datasetVersion', 'rubricVersion']) {
    const changed = { ...identity, [key]: '2' };
    assert.equal(attemptMatches(first.value, changed), false);
    const { draft, outdated, prior } = practiceAttemptRows([first], changed);
    assert.equal(draft, undefined);
    assert.equal(outdated, true);
    assert.equal(prior[0].id, 'one');
  }
});
