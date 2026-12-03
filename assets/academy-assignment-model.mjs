import { isLearningUser } from './learning-records.mjs';

const text = (value, max) => typeof value === 'string' && value.length <= max;

export function normalizeDraft(value, incomplete = false) {
  if (!value || !text(value.body, 16000) || !text(value.evidence, 4000) ||
      !(value.priorRevisionId === null || isLearningUser(value.priorRevisionId)) ||
      !Array.isArray(value.anchors) || value.anchors.length > 8) return null;
  for (const mark of value.anchors) {
    if (!mark || !text(mark.at, 40) || !text(mark.price, 40) || !text(mark.label, 160)) return null;
    if (!incomplete && (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(mark.at) ||
        !Number.isFinite(Date.parse(mark.at + 'Z')) || !new Date(mark.at + 'Z').toISOString().startsWith(mark.at + ':') ||
        !/^-?\d+(?:\.\d+)?$/.test(mark.price) || !mark.label.trim())) return null;
  }
  if (!incomplete && (!value.body.trim() || !value.anchors.length)) return null;
  return {
    body: value.body, evidence: value.evidence,
    anchors: value.anchors.map(({ at, price, label }) => ({ at, price, label })),
    priorRevisionId: value.priorRevisionId,
  };
}

export function assignmentSubmission(brief, draft, submittedAt) {
  const value = normalizeDraft(draft);
  if (!value || !Number.isFinite(Date.parse(submittedAt))) return null;
  return {
    ...value, assignmentId: brief.id, lessonId: brief.lessonIds[0] || null,
    title: brief.title, rubricVersion: brief.version,
    criteria: brief.criteria.map(({ id, text }) => ({ id, text })),
    hasExample: brief.hasExample, submittedAt,
    status: value.priorRevisionId ? 'revised' : 'submitted',
  };
}

export function validSubmission(value, catalog) {
  return normalizeDraft(value) && catalog.has(value.assignmentId) &&
    (value.lessonId === null || text(value.lessonId, 100)) && text(value.title, 320) &&
    /^[a-f0-9]{16}$/.test(value.rubricVersion) && typeof value.hasExample === 'boolean' &&
    (value.priorRevisionId ? value.status === 'revised' : value.status === 'submitted') &&
    Number.isFinite(Date.parse(value.submittedAt)) && Array.isArray(value.criteria) &&
    value.criteria.length > 0 && value.criteria.length <= 40 &&
    value.criteria.every(x => /^criterion-[a-f0-9]{16}$/.test(x?.id) && text(x.text, 4000)) &&
    new Set(value.criteria.map(x => x.id)).size === value.criteria.length;
}

export function selfReview(submissionId, submitted, checked, reviewedAt) {
  if (!isLearningUser(submissionId) || !Number.isFinite(Date.parse(reviewedAt))) return null;
  return { submissionId, assignmentId: submitted.assignmentId, rubricVersion: submitted.rubricVersion,
    reviewedAt, status: 'self-reviewed', selfRatings: Object.fromEntries(
      submitted.criteria.map(({ id }) => [id, checked.has(id) ? 'met' : 'revisit'])),
  };
}

export function validReview(value, submission) {
  return !!value && !!submission && value.status === 'self-reviewed' &&
    value.assignmentId === submission.assignmentId && value.rubricVersion === submission.rubricVersion &&
    Number.isFinite(Date.parse(value.reviewedAt)) && value.selfRatings && typeof value.selfRatings === 'object' &&
    Object.keys(value.selfRatings).length === submission.criteria.length &&
    submission.criteria.every(({ id }) => ['met', 'revisit'].includes(value.selfRatings[id]));
}
