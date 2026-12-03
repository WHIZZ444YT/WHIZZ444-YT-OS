export const reflectionFields = [
  'objective', 'learned', 'observation', 'mistake', 'difficulty', 'questions', 'application', 'nextAction',
];
export const periods = { daily: 'Daily journal', weekly: 'Weekly reflection', monthly: 'Monthly learning review' };

export function validDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().startsWith(value + 'T');
}

export function dateInZone(timeZone, instant = new Date()) {
  if (typeof timeZone !== 'string' || !/^[A-Za-z_][A-Za-z0-9_.+-]*(?:\/[A-Za-z0-9_.+-]+)*$/.test(timeZone)) return '';
  try {
    const values = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
      timeZone, calendar: 'gregory', year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(instant).map(part => [part.type, part.value]));
    return values.year.padStart(4, '0') + '-' + values.month + '-' + values.day;
  } catch { return ''; }
}

function addDays(date, count) {
  const time = new Date(date + 'T00:00:00Z');
  time.setUTCDate(time.getUTCDate() + count);
  return time.toISOString().slice(0, 10);
}

export function monthAfter(month, count) {
  const date = new Date(month + '-01T00:00:00Z');
  if (!Number.isFinite(date.getTime())) return month;
  date.setUTCMonth(date.getUTCMonth() + count);
  const target = date.toISOString().slice(0, 7);
  return /^\d{4}-\d{2}$/.test(target) && target >= '0001-01' ? target : month;
}

export function reviewCounts(entries, date) {
  if (!validDate(date)) return { week: 0, month: 0 };
  const day = new Date(date + 'T00:00:00Z').getUTCDay();
  const start = addDays(date, -((day + 6) % 7)), end = addDays(start, 6);
  const active = entries.filter(entry => !entry.archived && validDate(entry.studyDate));
  return {
    week: active.filter(entry => entry.studyDate >= start && entry.studyDate <= end).length,
    month: active.filter(entry => entry.studyDate.slice(0, 7) === date.slice(0, 7)).length,
  };
}

export function normalizeReflection(value, lessons, draft = false) {
  const text = (field, limit) => typeof field === 'string' && field.length <= limit;
  const known = id => id === '' || lessons.has(id);
  if (!value || !text(value.studyDate, 10) || !text(value.timeZone, 80) ||
      (!draft && (!validDate(value.studyDate) || !dateInZone(value.timeZone))) ||
      !Object.hasOwn(periods, value.period) || !text(value.session, 120) ||
      !known(value.concept) || !known(value.relatedLesson) ||
      !reflectionFields.every(key => text(value[key], 4000)) ||
      ![null, 1, 2, 3, 4, 5].includes(value.confidence) ||
      !text(value.attempt, 100) || typeof value.archived !== 'boolean' ||
      !Array.isArray(value.tags) || value.tags.length > 12 || !value.tags.every(tag => text(tag, 32))) return null;
  return {
    studyDate: value.studyDate, timeZone: value.timeZone, period: value.period, session: value.session,
    concept: value.concept, relatedLesson: value.relatedLesson,
    lessonIds: [...new Set([value.concept, value.relatedLesson].filter(Boolean))],
    ...Object.fromEntries(reflectionFields.map(key => [key, value[key]])),
    confidence: value.confidence, attempt: value.attempt, tags: [...value.tags], archived: value.archived,
  };
}
