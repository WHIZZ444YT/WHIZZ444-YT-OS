import { isLearningUser, openLearningRecords } from './learning-records.mjs';
import { installStudyTimer } from './academy-study-timer.mjs';

export const SESSION = 'finance-os-supabase-session-v1';
export const RESUME = '6a19e001-e0fe-43b1-8604-978bbf36b1dd';
const lessonId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const dashboardKinds = {
  notes: 'learning-note', drafts: 'assignment-draft', submissions: 'assignment-submission',
  goals: 'roadmap-goals', bookmarks: 'library-resource', assessments: 'assessment-attempt',
};

export function dashboardActivity(lessonRows, values) {
  const scored = value => Number.isFinite(value) && value >= 0 && value <= 100;
  const graded = values.assessments.flatMap(({ value }) => scored(value?.score) &&
    Number.isInteger(value.questionCount) && value.questionCount > 0
    ? [{ at: value.submittedAt, score: value.score }] : []);
  const latestQuiz = [...lessonRows.filter(row => scored(row.score)), ...graded]
    .filter(row => Number.isFinite(Date.parse(row.at))).sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0];
  const submitted = new Set(values.submissions.map(row => row.value?.assignmentId));
  const hasText = value => typeof value === 'string' && value.trim().length > 0;
  const drafts = new Set();
  for (const { value } of values.drafts) {
    if (!hasText(value?.assignmentId) || submitted.has(value.assignmentId)) continue;
    // A learner can save a reference or start marking a chart before writing the answer.
    const marked = Array.isArray(value.anchors) && value.anchors.some(mark =>
      [mark?.at, mark?.price, mark?.label].some(hasText));
    if (hasText(value.body) || hasText(value.evidence) || marked) drafts.add(value.assignmentId);
  }
  const goal = values.goals.find(row => row.value?.metric === 'learning-activities')?.value;
  const goals = [['Daily', goal?.daily], ['Weekly', goal?.weekly]]
    .filter(([, count]) => Number.isInteger(count) && count > 0).map(([label, count]) => label + ' · ' + count + ' activities');
  const bookmarks = values.bookmarks.filter(row => row.value?.saved === true && typeof row.value.key === 'string');
  const recentBookmark = bookmarks.map(row => row.updatedAt).filter(at => Number.isFinite(Date.parse(at))).sort().at(-1);
  return { latestQuiz, drafts: drafts.size, goals, bookmarks: bookmarks.length, recentBookmark,
    notes: values.notes.filter(row => !row.tombstone && row.value && !row.value.deletedAt).length };
}

export function dashboardState(lessons, tracks, rows, pointer) {
  const catalog = new Map(lessons.map(lesson => [lesson.id, lesson]));
  const records = rows.filter(row => catalog.has(row?.id));
  const current = records.filter(row => String(row.version) === String(catalog.get(row.id).version));
  const done = new Set(current.filter(row => row.status === 'completed').map(row => row.id));
  const next = lessons.find(item => !done.has(item.id));
  const opened = catalog.get(pointer);
  const recent = records.filter(row => Number.isFinite(Date.parse(row.at)))
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 5);
  const modulesDone = tracks.filter(track => track.sequence.length && track.sequence.every(id => done.has(id))).length;
  const review = current.filter(row => Number.isFinite(row.score) && row.score < 100).slice(0, 5);
  const choice = next && (opened || next);
  return { done: done.size, modulesDone, recent, review, choice, next,
    label: !next ? 'Review the curriculum' : opened ? 'Resume lesson' : records.length ? 'Continue learning' : 'Start learning',
    track: tracks.find(item => item.sequence.includes(choice?.id)) };
}

export function sessionToken() {
  try {
    return JSON.parse(localStorage.getItem(SESSION) || sessionStorage.getItem(SESSION) || 'null')?.access_token || null;
  } catch { return null; }
}

function accountRequest(path, token, signal) {
  const { supabaseUrl, supabaseAnonKey } = window.FINANCE_OS_CONFIG || {};
  if (!supabaseUrl || !supabaseAnonKey) throw new Error('Account configuration unavailable');
  return fetch(supabaseUrl.replace(/\/$/, '') + path, {
    headers: { apikey: supabaseAnonKey, Authorization: 'Bearer ' + token },
    cache: 'no-store', signal,
  }).then(response => {
    if (!response.ok) throw new Error('Learning account unavailable');
    return response.json();
  });
}

let verifyingOwner;
export async function ownerFor(token, signal) {
  if (!token) return 'guest';
  if (signal?.aborted) throw signal.reason;
  if (verifyingOwner?.token !== token || verifyingOwner.signal?.aborted) {
    const verification = { token, signal };
    verification.request = accountRequest('/auth/v1/user', token, signal).then(user => {
      if (!isLearningUser(user.id)) throw new Error('Learning owner unavailable');
      return user.id.toLowerCase();
    }).finally(() => {
      if (verifyingOwner === verification) verifyingOwner = null;
    });
    verifyingOwner = verification;
  }
  return verifyingOwner.request;
}

function lessonHref(id) { return '/ict-futures/academy/' + id + '.html'; }

async function progressUuid(id) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ict-academy:' + id)));
  const hex = [...bytes.slice(0, 16)].map(value => value.toString(16).padStart(2, '0')).join('');
  return hex.replace(/^(........)(....)(....)(....)/, '$1-$2-$3-$4-');
}

async function writeLocal(owner, token, kind, id, value) {
  const adapter = await openLearningRecords(owner);
  try {
    const previous = await adapter.get(id);
    if (sessionToken() !== token) return;
    await adapter.save({ kind, id, value, revision: previous?.revision ?? 0, opId: crypto.randomUUID() });
  } finally { adapter.close(); }
}

function trackLesson(lesson) {
  const id = lesson.dataset.academyLesson;
  if (!lessonId.test(id)) return;
  const tutorial = id.startsWith('tutorial-');
  const filePath = lessonHref(tutorial ? 'tutorials/' + id.slice('tutorial-'.length) : id);
  const cleanPath = filePath.slice(0, -'.html'.length);
  if (![filePath, cleanPath, cleanPath + '/'].includes(location.pathname)) return;
  const token = sessionToken();
  let writes = Promise.resolve();
  if (!tutorial) {
    const practice = lesson.querySelector('#study-section-17 .exercise-checks');
    if (practice) installStudyTimer(practice, ownerFor, sessionToken, SESSION);
    const owner = ownerFor(token, AbortSignal.timeout(8000));
    owner.then(name => writeLocal(name, token, 'resume', RESUME, { id })).catch(() => {});
  }
  window.addEventListener('academy:progress-updated', event => {
    if (event.detail?.slug !== id || token || sessionToken() !== token) return;
    const record = event.detail.record;
    writes = writes.then(() => progressUuid(id)).then(key => writeLocal('guest', null, 'progress', key, {
      id, status: record.status, score: record.quizAnswers?.length ? record.score : null,
      version: record.contentVersion, at: record.updatedAt,
    })).catch(() => {});
  });
}

export async function readProgress(owner, token, signal, local) {
  if (owner === 'guest') return (await local.list('progress')).map(row => row.value);
  const params = new URLSearchParams({
    select: 'lesson_slug,status,score,updated_at,completed_at,progress_data',
    user_id: 'eq.' + owner,
    limit: '200',
  });
  const rows = await accountRequest('/rest/v1/lesson_progress?' + params, token, signal);
  return rows.map(row => ({ id: row.lesson_slug, version: row.progress_data?.contentVersion,
    status: row.status, score: row.progress_data?.quizAnswers?.length ? row.score : null,
    at: row.updated_at || row.completed_at }));
}

function mount(root) {
  const get = key => root.querySelector('[data-learning-' + key + ']');
  const catalog = JSON.parse(get('catalog').textContent);
  const { lessons, tracks } = catalog;
  const link = get('action');
  const fallback = link.getAttribute('href');
  const names = new Map(lessons.map(item => [item.id, item.title]));
  let controller;
  function addRows(list, rows, message, label) {
    const items = rows.map(row => {
      const item = document.createElement('li'), anchor = document.createElement('a');
      anchor.href = lessonHref(row.id);
      anchor.textContent = names.get(row.id);
      item.append(anchor, label(row));
      return item;
    });
    if (!items.length) {
      const item = document.createElement('li');
      item.textContent = message;
      items.push(item);
    }
    list.replaceChildren(...items);
  }
  function clear(message) {
    link.href = fallback;
    link.textContent = 'Browse curriculum';
    get('status').textContent = message;
    get('evidence').hidden = true;
    get('progress').value = 0;
    get('recent').replaceChildren();
    get('review').replaceChildren();
    for (const key of ['title', 'path', 'completed', 'modules', 'next', 'quiz', 'notes', 'assignments', 'goals', 'bookmarks']) {
      get(key).textContent = '';
    }
  }
  async function update() {
    controller?.abort();
    const current = new AbortController();
    controller = current;
    const { signal } = current;
    const token = sessionToken();
    clear('Checking learning records…');
    const timeout = setTimeout(() => current.abort(), 10000);
    let local;
    try {
      const owner = await ownerFor(token, signal);
      local = await openLearningRecords(owner);
      if (signal.aborted) throw new Error('Learning records request timed out');
      const kinds = Object.entries(dashboardKinds);
      const [pointer, rows, ...records] = await Promise.all([local.get(RESUME), readProgress(owner, token, signal, local),
        ...kinds.map(([, kind]) => local.list(kind))]);
      if (signal.aborted) throw new Error('Learning records request timed out');
      if (controller !== current || sessionToken() !== token) return;
      const state = dashboardState(lessons, tracks, rows, pointer?.tombstone ? null : pointer?.value?.id);
      link.href = state.choice ? lessonHref(state.choice.id) : fallback;
      link.textContent = state.label;
      get('title').textContent = state.choice?.title || 'All curriculum lessons are complete.';
      get('path').textContent = state.track?.name || 'ICT Academy curriculum';
      get('completed').textContent = state.done + ' of ' + lessons.length + ' lessons';
      get('progress').value = state.done;
      get('modules').textContent = state.modulesDone + ' of ' + tracks.length + ' curriculum modules';
      get('next').textContent = state.next?.title || 'Review completed work.';
      const activity = dashboardActivity(rows.filter(row => names.has(row.id)),
        Object.fromEntries(kinds.map(([key], i) => [key, records[i]])));
      const quiz = activity.latestQuiz;
      get('quiz').textContent = quiz ? (names.get(quiz.id) || 'Graded assessment') + ' · ' +
        Number(quiz.score.toFixed(1)) + '%' : 'No quiz results available.';
      get('notes').textContent = activity.notes + ' notes';
      get('assignments').textContent = activity.drafts + (activity.drafts === 1 ? ' draft' : ' drafts') + ' awaiting a first submission';
      get('goals').textContent = activity.goals.join(' / ') || 'Set a daily or weekly goal on the roadmap.';
      get('bookmarks').textContent = activity.bookmarks + ' saved' +
        (activity.recentBookmark ? ' · Latest activity ' + new Date(activity.recentBookmark).toLocaleDateString() : '');
      addRows(get('recent'), state.recent, 'Complete a lesson activity to see it here.',
        row => ' · ' + new Date(row.at).toLocaleDateString());
      addRows(get('review'), state.review, 'No concepts flagged by your quiz results.', row => ' · ' + row.score + '%');
      get('evidence').hidden = false;
      get('status').textContent = owner === 'guest' ? 'Saved on this device' : 'Account progress loaded. Resume is saved on this device.';
    } catch {
      if (controller === current && sessionToken() === token) clear('Learning records unavailable. Reload to retry or browse the curriculum.');
    } finally { clearTimeout(timeout); local?.close(); }
  }
  window.addEventListener('storage', event => { if (!event.key || event.key === SESSION) update(); });
  window.addEventListener('pageshow', event => { if (event.persisted) update(); });
  window.addEventListener('pagehide', () => { controller?.abort(); controller = null; clear('Checking learning records…'); });
  update();
}

if (typeof document !== 'undefined') {
  const dashboard = document.querySelector('[data-learning-dashboard]');
  const lesson = document.querySelector('main[data-academy-lesson]');
  if (dashboard) mount(dashboard);
  if (lesson) trackLesson(lesson);
}
