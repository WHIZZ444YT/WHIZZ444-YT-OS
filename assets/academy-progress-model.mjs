import { validDate } from './academy-journal-model.mjs';

const timestamp = value => typeof value === 'string' && Number.isFinite(Date.parse(value));
const score = value => Number.isFinite(value) && value >= 0 && value <= 100;
const newest = (a, b) => Date.parse(b.at) - Date.parse(a.at) || b.id.localeCompare(a.id);

function groupBy(rows, key) {
  const groups = new Map();
  for (const row of rows) {
    const id = key(row);
    const group = groups.get(id) ?? [];
    group.push(row);
    groups.set(id, group);
  }
  return groups;
}

export function weekStart(day) {
  const date = new Date(day + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
  return date.toISOString().slice(0, 10);
}

function activeMinutes(records, start, end) {
  const intervals = records.flatMap(({ value }) => {
    const left = Math.max(start, Date.parse(value.startedAt));
    const right = Math.min(end, Date.parse(value.endedAt));
    return left < right ? [[left, right]] : [];
  }).sort(([left], [right]) => left - right);
  if (!intervals.length) return null;
  let sum = 0, previousEnd = start;
  for (const [left, right] of intervals) {
    sum += Math.max(0, right - Math.max(left, previousEnd));
    previousEnd = Math.max(right, previousEnd);
  }
  return sum / 60000;
}

export function learningAnalytics(catalog, records, { from, to, dayFor, today, start = -Infinity, end = Infinity }) {
  const inRange = day => day && (!from || day >= from) && (!to || day <= to);
  const recent = rows => rows.filter(row => inRange(row.day));
  const dated = (id, kind, at, extra = {}) => timestamp(at) ? {
    id, kind, at, day: dayFor(at), ...extra,
  } : null;
  const lessons = new Map(catalog.lessons.map(lesson => [lesson.id, lesson]));
  const playbooks = new Set(catalog.playbooks);
  const attempts = new Map(catalog.assessments.map(set => [set.id, set]));
  const briefs = new Map(catalog.assignments.map(item => [item.id, item]));
  const progress = records.progress.flatMap(row => {
    const lesson = lessons.get(row?.id);
    if (!lesson || !['completed', 'in-progress'].includes(row.status)) return [];
    const event = dated(row.id, 'Lesson', row.at, {
      concept: row.id, current: String(lesson.version) === String(row.version),
      done: row.status === 'completed', score: score(row.score) ? row.score : null,
    });
    return event ? [event] : [];
  }).sort(newest);
  const assessmentRows = records.assessments.flatMap(({ id, value }) => {
    const set = attempts.get(value?.setId);
    if (!set || !timestamp(value.submittedAt) || !Array.isArray(value.items) || !Array.isArray(value.review)) return [];
    const items = new Map(value.items.filter(item => typeof item?.id === 'string').map(item => [item.id, item.concept]));
    const concepts = new Set([...items.values()].filter(concept => lessons.has(concept)));
    const answers = value.review.flatMap(answer => {
      const concept = items.get(answer?.id);
      return concepts.has(concept) && typeof answer.correct === 'boolean' ? [{ concept, correct: answer.correct }] : [];
    });
    return [dated(id, 'Assessment', value.submittedAt, {
      title: set.title, current: set.version === value.version, concepts, answers,
      score: score(value.score) && answers.length ? value.score : null,
    })];
  }).sort(newest);
  const submissions = records.assignments.flatMap(({ id, value }) => {
    const brief = briefs.get(value?.assignmentId);
    const event = brief && dated(id, 'Assignment', value.submittedAt, {
      assignment: brief.id, concepts: brief.lessonIds,
    });
    return event ? [event] : [];
  }).sort(newest);
  const studies = records.playbooks.flatMap(({ value }) => {
    if (!playbooks.has(value?.key) || !Array.isArray(value.revisions)) return [];
    return value.revisions.map(revision => dated(value.key, 'Playbook', revision?.at)).filter(Boolean);
  }).sort(newest);
  const notes = records.notes.map(row => dated(row.id, 'Note', row.updatedAt)).filter(Boolean);
  const intervals = (records.intervals ?? []).filter(({ value }) => value?.active === true &&
    timestamp(value.startedAt) && timestamp(value.endedAt) && Date.parse(value.startedAt) < Date.parse(value.endedAt));
  // Each save earns one activity on its last active millisecond. Goals always
  // use the original interval, even when the selected dates clip its end.
  const timerActivity = (id, endExclusive) =>
    dated(id, 'Study timer', new Date(endExclusive - 1).toISOString());
  const timerEvents = intervals.map(({ id, value }) => timerActivity(id, Date.parse(value.endedAt)));
  const selectedTimers = intervals.flatMap(({ id, value }) => {
    const left = Math.max(start, Date.parse(value.startedAt));
    const right = Math.min(end, Date.parse(value.endedAt));
    return left < right ? [timerActivity(id, right)] : [];
  });
  const journal = records.journal.flatMap(({ id, value, updatedAt }) => {
    return validDate(value?.studyDate) && timestamp(updatedAt)
      ? [dated(id, 'Journal', updatedAt, { day: value.studyDate })] : [];
  });
  const practice = records.practice.map(row => dated(row.id, row.title ?? 'Bar replay', row.at, {
    href: row.href ?? '/academy/practice/13/',
  })).filter(Boolean).sort(newest);
  const practices = recent(practice);
  const selectedProgress = recent(progress);
  const selectedAssessments = recent(assessmentRows);
  const selectedSubmissions = recent(submissions);
  const scores = selectedAssessments.filter(row => row.current && row.score !== null);
  const events = [...progress, ...assessmentRows, ...submissions, ...studies, ...notes, ...journal, ...practice];
  const selectedEvents = recent([...events, ...selectedTimers]);
  const calendar = groupBy(selectedEvents, event => event.day);
  const weeks = groupBy(selectedEvents, event => weekStart(event.day));
  const answerEvidence = new Map();
  for (const row of selectedAssessments) {
    for (const [concept, answers] of groupBy(row.answers, answer => answer.concept)) {
      const evidence = { ...row, score: 100 * answers.filter(answer => answer.correct).length / answers.length };
      const previous = answerEvidence.get(concept);
      if (!previous || (row.current && !previous.current)) answerEvidence.set(concept, evidence);
    }
  }
  const topicProgress = groupBy(selectedProgress, row => row.concept);
  const topicSubmissions = new Map();
  const topicAssessments = new Map();
  for (const row of [...selectedSubmissions].reverse()) {
    for (const concept of row.concepts) topicSubmissions.set(concept, row);
  }
  for (const row of [...selectedAssessments].reverse()) {
    for (const concept of row.concepts) topicAssessments.set(concept, row);
  }
  const prerequisites = new Set(catalog.lessons.flatMap(lesson => lesson.prerequisites));
  const topics = catalog.lessons.map(lesson => {
    const rows = topicProgress.get(lesson.id) ?? [];
    const completed = rows.find(row => row.current && row.done);
    const studied = rows.length > 0;
    const practiced = topicSubmissions.has(lesson.id);
    const assessment = answerEvidence.get(lesson.id);
    const quiz = rows.find(row => row.current && row.score !== null);
    const latest = [assessment, quiz].filter(row => row?.current).sort(newest)[0];
    const stale = (!rows.some(row => row.current) && rows.some(row => !row.current)) ||
      (assessment && !assessment.current);
    const needsReview = Boolean(stale || (latest && latest.score < catalog.threshold));
    const observation = [rows[0], topicAssessments.get(lesson.id), topicSubmissions.get(lesson.id)]
      .filter(Boolean).sort(newest)[0];
    const outdated = [rows.find(row => !row.current), assessment?.current === false ? assessment : null]
      .filter(Boolean).sort(newest)[0];
    return { ...lesson, studied, practiced, assessed: topicAssessments.has(lesson.id) || Boolean(quiz),
      complete: Boolean(completed), needsReview, stale: Boolean(stale), score: latest?.score ?? null,
      date: observation?.day, reviewDate: stale ? outdated?.day : latest?.day,
      required: prerequisites.has(lesson.id) };
  });
  const complete = new Set(topics.filter(topic => topic.complete).map(topic => topic.id));
  const modules = catalog.tracks.filter(track => track.sequence.length).map(track => ({
    title: track.name, total: track.sequence.length, count: track.sequence.filter(id => complete.has(id)).length,
  }));
  const review = topics.filter(topic => topic.needsReview).sort((a, b) =>
    Number(b.required) - Number(a.required) || (a.reviewDate ?? '').localeCompare(b.reviewDate ?? '') || a.id.localeCompare(b.id));
  const countDistinct = (rows, key) => new Set(rows.map(key)).size;
  const goals = [ ['Today', 'daily', today], ['This week', 'weekly', today && weekStart(today)] ].flatMap(([label, key, start]) => {
    const target = records.goals?.[key];
    if (!start || records.goals?.metric !== 'learning-activities' || !Number.isInteger(target) || target < 1) return [];
    return [{ label, target, count: [...events, ...timerEvents].filter(row => row.day >= start && row.day <= today).length }];
  });
  return { topics, review, modules, practice: practices, calendar, weeks, goals, scores,
    studyMinutes: activeMinutes(intervals, start, end),
    conceptsDone: complete.size, modulesDone: modules.filter(row => row.count === row.total).length,
    playbooks: countDistinct(recent(studies), row => row.id), practiceCount: countDistinct(practices, row => row.id),
    assignments: countDistinct(selectedSubmissions, row => row.assignment),
    assessments: countDistinct(selectedAssessments, row => row.id),
    notes: countDistinct(recent(notes), row => row.id), journal: countDistinct(recent(journal), row => row.id),
    latest: scores[0]?.score ?? null, best: scores.reduce((best, row) => Math.max(best ?? 0, row.score), null),
    average: scores.length ? scores.reduce((sum, row) => sum + row.score, 0) / scores.length : null,
  };
}
