import assert from 'node:assert/strict';
import test from 'node:test';
import { assignmentSubmission, normalizeDraft, selfReview, validReview, validSubmission } from '../assets/academy-assignment-model.mjs';

const id = '36d23058-6984-4a60-bf03-75231ac52df1';
const brief = { id: 'lesson:ifvg', title: 'IFVG', lessonIds: ['ifvg'], version: '0123456789abcdef',
  criteria: [{ id: 'criterion-0123456789abcdef', text: 'Document the rule.' }], hasExample: true };
const date = '2026-12-03T12:00:00.000Z';
const draft = { body: 'First decision', evidence: 'Fixture', anchors: [{ at: '2026-12-03T09:45', price: '20010.25', label: 'Zone' }], priorRevisionId: null };

test('initial and revised submissions are independent snapshots', () => {
  const first = assignmentSubmission(brief, draft, date);
  const nextDraft = { ...draft, body: 'Revised decision', priorRevisionId: id };
  const revision = assignmentSubmission(brief, nextDraft, date);
  nextDraft.anchors[0].price = '20011';
  assert.equal(first.anchors[0].price, '20010.25');
  assert.equal(revision.anchors[0].price, '20010.25');
  assert.equal(first.body, 'First decision');
  assert.equal(first.status, 'submitted');
  assert.equal(revision.status, 'revised');
  assert.equal(revision.priorRevisionId, id);
  assert.ok(validSubmission(revision, new Map([[brief.id, brief]])));
});

test('rejects incomplete marks and confines learner ratings to self-review', () => {
  const blocked = { ...draft, anchors: [{ at: '2026-02-31T09:45', price: 'NaN', label: 'Zone' }] };
  assert.equal(normalizeDraft(blocked), null);
  assert.ok(normalizeDraft(blocked, true));
  const revision = assignmentSubmission(brief, { ...draft, anchors: [{ at: '2026-12-03T09:45', price: '-4.5', label: 'Level' }] }, date);
  const review = selfReview(id, revision, new Set([brief.criteria[0].id]), date);
  assert.equal(review.status, 'self-reviewed');
  assert.equal(review.selfRatings[brief.criteria[0].id], 'met');
  assert.equal('grade' in review || 'verified' in review, false);
  assert.equal(validReview({ ...review, status: 'verified' }, revision), false);
  assert.equal(validReview(review, revision), true);
});
