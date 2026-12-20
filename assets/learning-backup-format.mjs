const id = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export const BACKUP_FORMAT = 'finance-os-academy-device';
export const BACKUP_LIMIT = 8 * 1024 * 1024;
const MAX_ROWS = 3000;
const secret = /^(?:access[_-]?token|refresh[_-]?token|service[_-]?role(?:[_-]?key)?|authorization|password|attachment[_-]?bytes)$/i;
const text = value => typeof value === 'string';
const uuid = value => text(value) && id.test(value);
const array = Array.isArray;
const object = value => value !== null && typeof value === 'object' && !array(value);
const number = value => Number.isFinite(value);
const stringId = value => text(value) && /^[\w:-]{1,160}$/.test(value);
const NOTE_IMAGE_LIMIT = 384 * 1024 * 4 / 3 + 100;
const noteLink = value => value === '' || text(value) && /^(?:Concepts|Entry models|Assessments|Playbooks|Practice|Videos):[-\w]{1,160}$/.test(value);
function validNote(v) {
  return text(v.title) && v.title.length <= 120 && text(v.body) && v.body.length <= 24000 &&
    array(v.tags) && v.tags.length <= 12 && v.tags.every(tag => text(tag) && tag.length <= 32) &&
    noteLink(v.context) && noteLink(v.related) && noteLink(v.video) &&
    (v.lessonId === null || stringId(v.lessonId)) && v.deletedAt === null &&
    (v.seconds === null || v.video !== '' && Number.isSafeInteger(v.seconds) && v.seconds >= 0) &&
    ['pinned','favorite','archived'].every(key => typeof v[key] === 'boolean') &&
    (v.screenshot === null || text(v.screenshot?.name) && v.screenshot.name.length <= 180 &&
      text(v.screenshot.data) && v.screenshot.data.length <= NOTE_IMAGE_LIMIT &&
      /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v.screenshot.data));
}
const validators = {
  'learning-note': validNote,
  'lesson-draft': v => stringId(v.lesson) && number(v.version) && text(v.note) && text(v.assignment),
  'learning-reflection': v => validDay(v.studyDate) && text(v.timeZone),
  'video-checkpoint': v => stringId(v.lesson) && stringId(v.video) && stringId(v.prompt),
  'assessment-attempt': v => stringId(v.setId) && stringId(v.version) && array(v.items) && array(v.review),
  'assignment-draft': v => stringId(v.assignmentId) && text(v.body) && array(v.anchors),
  'assignment-submission': v => stringId(v.assignmentId) && stringId(v.rubricVersion) && array(v.anchors) && array(v.criteria),
  'assignment-self-review': v => stringId(v.assignmentId) && uuid(v.submissionId) && object(v.selfRatings),
  'practice-attempt': v => stringId(v.exerciseId) && object(v.answers) && array(v.decisions) && ['draft','submitted'].includes(v.status),
  'chart-practice': v => stringId(v.exercise) && array(v.drawings) && array(v.decisions),
  'scenario-attempt': v => stringId(v.scenarioId) && array(v.responses),
  'strategy-learning-review': v => stringId(v.scenarioId) && uuid(v.attemptId) && text(v.notes),
  'roadmap-goals': v => number(v.daily) && number(v.weekly),
  'library-resource': v => /^[0-9a-f]{32}$/.test(v.key) && typeof v.saved === 'boolean' &&
    (v.openedAt === null || stamp(v.openedAt)),
  'personal-workspace': v => array(v.order) && array(v.hidden) && array(v.pins),
  'model-study': v => stringId(v.key) && array(v.revisions),
  'resume': v => stringId(v.id),
  'progress': v => stringId(v.id) && number(v.version) && text(v.status),
  'study-interval': v => typeof v.active === 'boolean' && stamp(v.startedAt) && stamp(v.endedAt),
};
function validDay(day) {
  // Date.parse can silently roll an impossible day into the following month.
  return text(day) && /^\d{4}-\d\d-\d\d$/.test(day) && Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().startsWith(day + 'T');
}
function stamp(value) {
  return text(value) && /^\d{4}-\d\d-\d\dT[\d:.]+(?:Z|\+00:00)$/.test(value) &&
    validDay(value.slice(0, 10)) && Number.isFinite(Date.parse(value));
}
function safeTree(value, depth = 0) {
  if (depth > 30) return false;
  if (value === null || text(value) || number(value) || typeof value === 'boolean') return true;
  return (array(value) || object(value)) && Object.entries(value)
    .every(([key, child]) => !secret.test(key) && !['__proto__','prototype','constructor'].includes(key) && safeTree(child, depth + 1));
}
export function canonical(value) {
  if (array(value)) return '[' + value.map(canonical).join(',') + ']';
  if (object(value)) return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
  return JSON.stringify(value);
}
function valid(row, owner) {
  const { value, kind } = row || {};
  return object(row) && row.owner === owner && uuid(row.id) && uuid(row.opId) &&
    row.schemaVersion === 1 && Number.isSafeInteger(row.revision) && row.revision >= 1 && stamp(row.updatedAt) &&
    text(kind) && Object.hasOwn(validators, kind) && Object.keys(row).every(key =>
      ['owner','id','opId','kind','schemaVersion','revision','updatedAt','value','tombstone'].includes(key)) &&
    (row.tombstone === true ? value === null : row.tombstone === undefined && object(value) &&
      safeTree(value) && canonical(value).length <= (kind === 'learning-note' ? NOTE_IMAGE_LIMIT + 30000 : 262144) &&
      validators[kind](value) &&
      (!['practice-attempt','chart-practice','scenario-attempt'].includes(kind) || value.attemptId === row.id) &&
      (kind !== 'library-resource' || row.id.replaceAll('-','') === value.key));
}
export function deviceFingerprint(rows, owner) {
  return canonical(rows.map(row => valid(row, owner) ? row : { unreadable: String(row?.id || '') }));
}
function counts(rows) {
  const tally = {};
  for (const row of rows) tally[row.kind] = (tally[row.kind] || 0) + 1;
  return tally;
}
export function exportBackup(owner, rows, pending = [], date = new Date().toISOString()) {
  const usable = rows.filter(row => valid(row, owner));
  const ids = new Set(usable.map(row => row.id));
  const receipts = pending.filter(row => valid(row, owner) && ids.has(row.id));
  return { format: BACKUP_FORMAT, version: 1, exportedAt: date, owner, counts: counts(usable),
    records: usable, pending: receipts };
}
export function validateBackup(raw, owner) {
  if (!object(raw) || raw.format !== BACKUP_FORMAT || raw.version !== 1 || !stamp(raw.exportedAt) ||
      !array(raw.records) || !array(raw.pending) || raw.records.length > MAX_ROWS || raw.pending.length > MAX_ROWS) {
    throw Error('Unsupported, corrupt or oversized device backup.');
  }
  if (raw.owner !== owner) throw Error('This backup belongs to a different device profile or account.');
  const rejected = [];
  const records = new Map();
  const operationIds = new Set();
  for (const row of raw.records) {
    if (!valid(row, owner) || records.has(row.id) || operationIds.has(row.opId)) { rejected.push(row?.id || 'record'); continue; }
    records.set(row.id, row);
    operationIds.add(row.opId);
  }
  const pending = new Map();
  const revisions = new Set();
  for (const row of raw.pending) {
    const current = records.get(row?.id);
    const revisionKey = row?.id + ':' + row?.revision;
    if (owner === 'guest' || !valid(row, owner) || !current || current.kind !== row.kind || row.revision > current.revision ||
        (row.revision === current.revision && canonical(row) !== canonical(current)) ||
        (operationIds.has(row.opId) && current.opId !== row.opId) ||
        pending.has(row.opId) || revisions.has(revisionKey)) { rejected.push(row?.id || 'pending operation'); continue; }
    pending.set(row.opId, row);
    revisions.add(revisionKey);
  }
  if (!rejected.length && (!object(raw.counts) || canonical(counts([...records.values()])) !== canonical(raw.counts))) {
    throw Error('The backup entity counts do not match.');
  }
  return { records: [...records.values()], pending: [...pending.values()], rejected };
}
export function planRestore(raw, owner, existing) {
  const input = validateBackup(raw, owner);
  const current = new Map(existing.map(row => [row.id, row]));
  const candidates = new Map(input.records.map(row => [row.id, current.get(row.id) || row]));
  for (const row of input.records) {
    if (row.tombstone) continue;
    const relation = row.value?.priorRevisionId || (row.kind === 'assignment-self-review' && row.value.submissionId);
    if (relation && row.kind.startsWith('assignment-')) {
      const target = candidates.get(relation) || current.get(relation);
      if (!uuid(relation) || row.id === relation || target?.kind !== 'assignment-submission' ||
          target.tombstone || target.value?.assignmentId !== row.value.assignmentId) input.rejected.push(row.id);
    }
  }
  const additions = [], conflicts = [];
  let identical = 0;
  for (const incoming of input.records) {
    const local = current.get(incoming.id);
    if (!local) additions.push(incoming);
    else if (!valid(local, owner)) input.rejected.push(incoming.id);
    else if (canonical(local) === canonical(incoming)) identical++;
    else conflicts.push({ local, incoming });
  }
  const additionsIds = new Set(additions.map(row => row.id));
  return { additions, conflicts, pending: input.pending.filter(row => additionsIds.has(row.id)),
    counts: { identical, new: additions.length, conflicting: conflicts.length, rejected: input.rejected.length } };
}
export function csvCell(value) {
  const text = String(value ?? '');
  return '"' + (/^[\s\u200b-\u200f\ufeff]*[=+\-@\t\r\n]/u.test(text) ? "'" : '') + text.replaceAll('"','""') + '"';
}
const recordStatus = row => row.tombstone ? 'Deleted' : 'Saved';
export function exportCsv(rows) {
  return [['ID','Type','Revision','Updated UTC','Content','Status'], ...rows.map(row =>
    [row.id,row.kind,row.revision,row.updatedAt,JSON.stringify(row.value),recordStatus(row)])].map(row => row.map(csvCell).join(',')).join('\r\n');
}
export function exportMarkdown(rows) {
  const escape = text => String(text).replace(/[\\\x60*_[\]{}()<>#!|~&]/g, '\\$&');
  return '# Academy device records\n\n' + rows.map(row => {
    const heading = '## ' + escape(row.kind) + ' · ' + escape(row.id);
    const metadata = recordStatus(row) + ' · Revision ' + row.revision + ' · Updated UTC ' + row.updatedAt;
    const content = row.tombstone ? '' :
      '\n\n' + JSON.stringify(row.value, null, 2).split('\n').map(line => '    ' + line).join('\n');
    return heading + '\n\n' + metadata + content;
  }).join('\n\n');
}
