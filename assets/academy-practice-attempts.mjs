export const PRACTICE_ATTEMPT = 'practice-attempt';

export function validAttempt(value, exerciseId) {
  return value?.exerciseId === exerciseId && typeof value.datasetId === 'string' &&
    typeof value.datasetVersion === 'string' && typeof value.rubricVersion === 'string' &&
    ['draft', 'submitted'].includes(value.status) && value.answers &&
    typeof value.answers === 'object' && !Array.isArray(value.answers) &&
    Object.values(value.answers).every(input => typeof input === 'string' && input.length <= 4000) &&
    Array.isArray(value.decisions) && value.decisions.length <= 1 &&
    value.decisions.every(decision => typeof decision?.message === 'string');
}

export function attemptMatches(value, identity) {
  return ['exerciseId', 'datasetId', 'datasetVersion', 'rubricVersion'].every(key => value[key] === identity[key]);
}

export function practiceAttemptRows(records, identity) {
  const prior = records.filter(row => row?.id === row?.value?.attemptId && validAttempt(row?.value, identity.exerciseId))
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt) || right.id.localeCompare(left.id));
  const draft = prior.find(row => row.value.status === 'draft' && attemptMatches(row.value, identity));
  return { draft, prior, outdated: prior.some(row => row.value.datasetId === identity.datasetId &&
    !attemptMatches(row.value, identity)) };
}

export function attemptMutation(identity, answers, decision, previous, id = crypto.randomUUID(), opId = crypto.randomUUID()) {
  const attemptId = previous?.id ?? id;
  const value = { ...identity, attemptId, answers, status: decision ? 'submitted' : 'draft',
    decisions: decision ? [decision] : [] };
  if (!validAttempt(value, identity.exerciseId)) throw new Error('Use text answers up to 4,000 characters.');
  return { kind: PRACTICE_ATTEMPT, id: attemptId, opId, revision: previous?.revision ?? 0, value };
}
