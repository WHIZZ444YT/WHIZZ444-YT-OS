import { ownerFor, readProgress, SESSION, sessionToken } from './academy-dashboard.mjs';
import { dateInZone, validDate } from './academy-journal-model.mjs';
import { learningAnalytics } from './academy-progress-model.mjs';
import { PRACTICE_KEY } from './ict-practice-state.mjs';
import { openLearningRecords } from './learning-records.mjs';
import { PRACTICE_ATTEMPT, validAttempt } from './academy-practice-attempts.mjs';
import { CHART_PRACTICE, chartFixture, validateChartAttempt } from './academy-chart-practice-state.mjs';
import { SCENARIO_CASES } from './academy-scenario-cases.mjs';
import { SCENARIO_KIND, scenarioPracticeEvents } from './academy-scenario-state.mjs';

const fields = Object.entries({
  assessments: 'assessment-attempt', assignments: 'assignment-submission', playbooks: 'model-study',
  notes: 'learning-note', journal: 'learning-reflection', goals: 'roadmap-goals', intervals: 'study-interval',
  studio: PRACTICE_ATTEMPT, chartPractice: CHART_PRACTICE, scenarios: SCENARIO_KIND,
});
const PAGE_SIZE = 15;
const replayKey = PRACTICE_KEY + 'replay';
const practiceTitles = { '11': 'Chart annotation', '12': 'Session plan', '14': 'Sample backtest',
  '15': 'Risk calculation', '16': 'Trade review' };
const root = document.querySelector('[data-academy-analytics]');
if (root) mount(root);

function replayRecords(owner) {
  const observations = [];
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith(replayKey + '-') && !key.startsWith(replayKey + 'Archive.')) continue;
    let value;
    try { value = JSON.parse(localStorage.getItem(key)); } catch { continue; }
    const decisions = Array.isArray(value) ? value : value?.decisions;
    if (!Array.isArray(decisions)) continue;
    for (const decision of decisions) {
      if (decision?.learningObservation?.owner === owner && typeof decision.attemptId === 'string' &&
        /^EDU-(ES|NQ)-REPLAY-01$/.test(decision.datasetId) && decision.datasetVersion === 1 &&
        ['Wait', 'Skip', 'Enter long', 'Enter short'].includes(decision.action)) {
        observations.push({ id: decision.attemptId, at: decision.learningObservation.at });
      }
    }
  }
  return [...new Map(observations.map(row => [row.id + ':' + row.at, row])).values()];
}

function studioRecords(rows) {
  return rows.flatMap(row => {
    const exerciseId = row.value?.exerciseId;
    const lab = /^lab-(11|12|14|15|16)$/.exec(exerciseId)?.[1];
    if (!lab || !validAttempt(row.value, exerciseId) || row.value.status !== 'submitted') return [];
    return [{ id: row.id, at: row.updatedAt, title: practiceTitles[lab],
      href: '/academy/practice/' + lab + '/?studio=1#practice-workspace' }];
  });
}

function chartReplayRecords(rows) {
  return rows.flatMap(row => {
    const symbol = /^EDU-(NQ|ES)-REPLAY-01$/.exec(row.value?.dataset)?.[1];
    if (!symbol || !validateChartAttempt(row, chartFixture('13', symbol))) return [];
    return row.value.decisions.map(({ at }) => ({
      id: row.id, at, title: 'Blind replay',
      href: '/academy/practice/13/?chart=1&instrument=' + symbol + '#practice-workspace',
    }));
  });
}

function node(tag, label) {
  const element = document.createElement(tag);
  if (label !== undefined) element.textContent = label;
  return element;
}

function link(label, href) {
  const element = node('a', label);
  element.href = href;
  return element;
}

function bar(count, total, title) {
  const element = node('progress');
  element.max = total;
  element.value = Math.min(count, total);
  element.setAttribute('aria-label', title + ' ' + count + ' of ' + total);
  return element;
}

function percent(value) {
  return value === null ? 'Unavailable' : new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(value) + '%';
}

function mount(root) {
  const get = key => root.querySelector('[data-analytics-' + key + ']');
  const catalog = JSON.parse(get('catalog').textContent);
  const form = get('range');
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  let controller, token, records, result;
  const pages = { scores: PAGE_SIZE, practice: PAGE_SIZE, topics: PAGE_SIZE };
  const dayFor = at => dateInZone(timeZone, new Date(at));
  get('zone').textContent = timeZone;

  function list(key, rows, render, empty) {
    const element = get(key);
    element.replaceChildren(...rows.map(render));
    if (!rows.length) element.append(node('li', empty));
  }

  function page(key, rows, render, empty) {
    list(key, rows.slice(0, pages[key]), render, empty);
    get('more-' + key).hidden = rows.length <= pages[key];
  }

  function render() {
    if (!records || sessionToken() !== token) return;
    const { from, to } = form.elements;
    if ((from.value && !validDate(from.value)) || (to.value && !validDate(to.value)) ||
        (from.value && to.value && from.value > to.value)) {
      get('data').hidden = true;
      get('status').textContent = 'Enter a valid date range with the end on or after the start.';
      return;
    }
    const today = dayFor(new Date());
    const start = from.value ? Date.parse(from.value + 'T00:00:00') : -Infinity;
    const lastDay = to.value ? new Date(to.value + 'T00:00:00') : null;
    const end = lastDay ? lastDay.setDate(lastDay.getDate() + 1) : Infinity;
    result = learningAnalytics(catalog, records, { from: from.value, to: to.value, dayFor, today, start, end });
    const metrics = [
      ['Concepts completed', result.conceptsDone + ' / ' + catalog.lessons.length, 'Current lessons with required completion evidence.'],
      ['Modules completed', result.modulesDone + ' / ' + result.modules.length, 'Modules with all required concepts complete.'],
      ['Playbooks studied', result.playbooks, 'Distinct playbooks with a saved study revision.'],
      ['Practice attempts', result.practiceCount, 'Distinct submitted studio, replay and scenario attempts with saved decisions.'],
      ['Assignments submitted', result.assignments, 'Distinct assignment briefs with a submitted revision.'],
      ['Assessments attempted', result.assessments, 'Distinct submitted attempts, including manual review and older versions.'],
      ['Latest quiz score', percent(result.latest), 'Most recent graded current assessment, by submission time.'],
      ['Average quiz score', percent(result.average), 'Mean of ' + result.scores.length + ' graded current attempts.'],
      ['Best quiz score', percent(result.best), 'Highest percentage among graded current attempts.'],
      ['Saved notes', result.notes, 'Distinct saved notes by last saved date.'],
      ['Journal entries', result.journal, 'Distinct saved reflections by study date.'],
      ['Active study days', result.calendar.size, 'Distinct selected calendar days with saved evidence.'],
      ['Recorded study time', result.studyMinutes === null ? 'Unavailable' :
        result.studyMinutes < 0.1 ? '< 0.1 min' :
          new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(result.studyMinutes) + ' min',
      'Saved active intervals clipped to the selected dates, with overlapping time counted once.'],
      ['Concepts requiring revision', result.review.length, 'Based on dated evidence, content versions, and a ' + catalog.threshold + '% review threshold.'],
    ];
    get('metrics').replaceChildren(...metrics.map(([title, value, detail]) => {
      const group = node('div');
      const description = node('dd', value);
      description.append(node('span', detail));
      group.append(node('dt', title), description);
      return group;
    }));
    list('modules', result.modules, row => {
      const item = node('li', row.title + ' · ' + row.count + ' / ' + row.total);
      item.append(bar(row.count, row.total, row.title));
      return item;
    }, 'Module evidence is unavailable.');
    get('breakdown').textContent = result.conceptsDone + ' complete, ' +
      result.topics.filter(row => !row.complete && (row.studied || row.practiced || row.assessed)).length +
      ' in progress, ' + result.topics.filter(row => !row.complete && !row.studied && !row.practiced && !row.assessed).length +
      ' not started in the selected evidence.';
    list('review', result.review, row => {
      const item = node('li');
      const reason = row.stale ? 'Content or assessment version changed' : percent(row.score) + ' below the review threshold';
      item.append(link(row.title, row.href), node('p', reason + ' · ' + row.reviewDate),
        link('Open lesson practice', row.practice));
      return item;
    }, 'No selected evidence currently calls for revision.');
    list('calendar', [...result.calendar].sort((a, b) => b[0].localeCompare(a[0])),
      ([day, rows]) => node('li', day + ' · ' + rows.length), 'No active days in this range.');
    const weeklyPeak = Math.max(1, ...[...result.weeks.values()].map(rows => rows.length));
    list('weeks', [...result.weeks].sort((a, b) => b[0].localeCompare(a[0])), ([day, rows]) => {
      const item = node('li', 'Week of ' + day + ' · ' + rows.length);
      item.append(bar(rows.length, weeklyPeak, 'Week of ' + day));
      return item;
    }, 'No weekly activity in this range.');
    list('goals', result.goals, row => {
      const item = node('li', row.label + ' · ' + row.count + ' / ' + row.target + ' saved activities');
      item.append(bar(row.count, row.target, row.label));
      return item;
    }, 'Set a daily or weekly goal on the learning roadmap.');
    const drawPages = () => {
      page('scores', result.scores, row => {
        const item = node('li', row.day + ' · ' + row.title + ' · ' + percent(row.score));
        item.append(bar(row.score, 100, row.title + ' on ' + row.day));
        return item;
      }, 'No graded current attempts in this range.');
      const attempts = [...new Map([...result.practice].reverse().map(row => [row.id, row])).values()].sort((a, b) => b.at.localeCompare(a.at));
      page('practice', attempts, row => {
        const item = node('li', row.day + ' · ');
        item.append(link(row.kind, row.href));
        return item;
      }, 'No dated replay decisions in this range.');
      page('topics', result.topics, row => {
        const item = node('li');
        const flags = [row.studied && 'Studied', row.practiced && 'Practiced', row.assessed && 'Assessed',
          row.complete && 'Completed', row.needsReview && 'Needs revision'].filter(Boolean);
        if (!row.complete && flags.length) flags.unshift('In progress');
        item.append(link(row.title, row.href), node('p', (flags.join(' · ') || 'Not started') +
          (row.date ? ' · ' + row.date : '') + (row.score !== null ? ' · ' + percent(row.score) : '')));
        return item;
      }, 'No topics in the Academy catalog.');
    };
    drawPages();
    for (const key of Object.keys(pages)) {
      get('more-' + key).onclick = () => {
        pages[key] += PAGE_SIZE;
        drawPages();
        const firstAdded = get(key).children[pages[key] - PAGE_SIZE];
        if (firstAdded) {
          firstAdded.tabIndex = -1;
          firstAdded.focus();
        }
      };
    }
    get('data').hidden = false;
    get('status').textContent = from.value || to.value
      ? 'Showing evidence from ' + (from.value || 'the beginning') + ' through ' + (to.value || 'the latest record') + '.'
      : 'Showing evidence for all dates.';
  }

  function clear() {
    records = result = undefined;
    get('data').hidden = true;
    for (const key of ['metrics', 'modules', 'breakdown', 'review', 'calendar', 'weeks', 'goals', 'scores', 'practice', 'topics']) {
      get(key).replaceChildren();
    }
    for (const key of Object.keys(pages)) {
      pages[key] = PAGE_SIZE;
      get('more-' + key).onclick = null;
    }
  }

  async function load() {
    controller?.abort();
    clear();
    token = sessionToken();
    const requestedToken = token;
    const pending = controller = new AbortController();
    const signal = AbortSignal.any([pending.signal, AbortSignal.timeout(8000)]);
    const current = () => pending === controller && !pending.signal.aborted && sessionToken() === requestedToken;
    get('status').textContent = 'Loading learning evidence…';
    get('retry').hidden = true;
    let local;
    try {
      const owner = await ownerFor(requestedToken, signal);
      if (!current()) return;
      local = await openLearningRecords(owner);
      if (!current()) return;
      const [progress, ...values] = await Promise.all([
        readProgress(owner, requestedToken, signal, local), ...fields.map(([, kind]) => local.list(kind)),
      ]);
      if (!current()) return;
      records = Object.fromEntries(fields.map(([name], index) => [name, values[index]]));
      records.goals = records.goals[0]?.value;
      records.progress = progress;
      records.practice = [...replayRecords(owner), ...studioRecords(records.studio), ...chartReplayRecords(records.chartPractice),
        ...scenarioPracticeEvents(SCENARIO_CASES, records.scenarios)];
      delete records.studio;
      delete records.chartPractice;
      delete records.scenarios;
      render();
    } catch {
      if (!current()) return;
      clear();
      get('status').textContent = 'Learning evidence could not be loaded. Retry or return to the Academy.';
      get('retry').hidden = false;
    } finally {
      local?.close();
    }
  }

  get('all-dates').addEventListener('click', () => {
    form.reset();
    form.requestSubmit();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (sessionToken() !== token) { load(); return; }
    for (const key of Object.keys(pages)) pages[key] = PAGE_SIZE;
    render();
  });
  get('retry').addEventListener('click', load);
  window.addEventListener('storage', event => { if (!event.key || event.key === SESSION) load(); });
  window.addEventListener('pagehide', () => { controller?.abort(); clear(); });
  window.addEventListener('pageshow', event => { if (event.persisted || sessionToken() !== token) load(); });
  window.addEventListener('focus', () => { if (sessionToken() !== token) load(); });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && sessionToken() !== token) load();
  });
  load();
}
