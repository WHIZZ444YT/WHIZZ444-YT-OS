import { ownerFor, SESSION, sessionToken } from './academy-dashboard.mjs';
import { isLearningUser, openLearningRecords } from './learning-records.mjs';
import { assessmentStats, gradeAssessment } from './academy-assessment-model.mjs';

const KIND = 'assessment-attempt';
const INCOMPLETE = 'Complete all questions before submitting.';
const PAGE_SIZE = 15;
const types = { single: 'Single choice', multiple: 'Multiple selections', boolean: 'True or false',
  scenario: 'Scenario', chart: 'Chart identification', open: 'Written response · manual review' };
const root = document.querySelector('[data-assessment]');
if (root) mount(root);

function mount(root) {
  const get = key => root.querySelector('[data-assessment-' + key + ']');
  const catalog = JSON.parse(get('catalog').textContent);
  const sets = new Map(catalog.sets.map(set => [set.id, set]));
  const form = get('form'), threshold = form.elements.threshold, picker = get('picker');
  const status = get('status'), retry = get('retry');
  const submit = form.querySelector('button[type=submit]');
  const pct = value => Number.isFinite(value) ? new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 1, style: 'percent',
  }).format(value / 100) : '—';
  const queries = new URL(location.href).searchParams;
  const firstSet = sets.get(queries.get('set')) || catalog.sets.find(set => set.lesson && set.lesson === queries.get('lesson')) ||
    catalog.sets.find(set => set.group === 'Module assessments') || catalog.sets[0];
  let session, request, active, set = firstSet, pageSize = PAGE_SIZE, retryMode;
  const current = (owner = session) => !!owner && owner === session && owner.token === sessionToken();
  const draftKey = (owner, setId) => 'fios.academy.assessment-draft.v1.' + owner.owner + '.' + setId;
  const validTarget = value => Number.isInteger(value) && value >= 0 && value <= 100;
  const safeText = (value, capacity = 5000) => typeof value === 'string' && value.length <= capacity;
  const safeSource = value => typeof value === 'string' && (/^\/ict-futures\/academy\/[a-z0-9-]+\.html#study-section-16$/.test(value) ||
    value === '/academy/learn/c17/#lesson-examples');

  function validAttempt(value) {
    if (!value || !sets.has(value.setId) || !/^[a-f0-9]{16}$/.test(value.version) ||
        !Number.isFinite(Date.parse(value.submittedAt)) || !validTarget(value.threshold) ||
        !Array.isArray(value.items) || !Array.isArray(value.review) || value.items.length !== value.review.length ||
        !value.items.length || value.items.length > 100 || new Set(value.items.map(item => item?.id)).size !== value.items.length) return false;
    for (const item of value.items) {
      if (!item || !Object.hasOwn(types, item.type) || !safeText(item.id, 120) || !safeText(item.concept, 120) ||
          !safeText(item.conceptTitle, 240) || !safeText(item.text) || !safeText(item.difficulty, 160) ||
          !safeText(item.explanation) || !Number.isInteger(item.contentVersion) || !safeSource(item.source) ||
          !Array.isArray(item.correct) || !Array.isArray(item.options) || item.options.length > 30 ||
          !item.options.every(option => safeText(option?.id, 120) && safeText(option.text)) ||
          !item.correct.every(id => item.options.some(option => option.id === id))) return false;
      if (item.type === 'chart' && (!safeText(item.chart?.version, 80) || !safeText(item.chart.caption, 240) ||
          !Array.isArray(item.chart.bands) || item.chart.bands.length > 10 ||
          !item.chart.bands.every(band => safeText(band, 240)))) return false;
    }
    if (value.review.some(row => !safeText(row?.id, 120))) return false;
    const answers = Object.fromEntries(value.review.map(row => [row.id, row.answer]));
    const check = gradeAssessment(value.items, answers);
    return !check.invalid && check.score === value.score && check.correctCount === value.correctCount &&
      check.questionCount === value.questionCount && check.review.every((row, i) => {
        const stored = value.review[i];
        return row.id === stored.id && row.correct === stored.correct && JSON.stringify(row.answer) === JSON.stringify(stored.answer);
      });
  }

  function saveDraft(owner, run) {
    if (!current(owner)) return;
    owner.runs.set(run.setId, run);
    run.recoverable = false;
    try {
      const { id, version, answers, target, pending } = run;
      sessionStorage.setItem(draftKey(owner, run.setId), JSON.stringify({ id, version, answers, target, pending }));
      run.recoverable = true;
    } catch { /* Keep the active draft in memory when tab storage is denied. */ }
  }
  function forgetDraft(owner, run) {
    owner.runs.delete(run.setId);
    try { sessionStorage.removeItem(draftKey(owner, run.setId)); } catch { /* Reopening can match the completed request ID. */ }
  }
  function draftFor(owner, entry) {
    if (owner.runs.has(entry.id)) return owner.runs.get(entry.id);
    try {
      const raw = JSON.parse(sessionStorage.getItem(draftKey(owner, entry.id)));
      if (!raw || !isLearningUser(raw.id)) return null;
      const pending = validAttempt(raw.pending) && raw.pending.setId === entry.id ? raw.pending : null;
      if (!pending && raw.version !== entry.version) return null;
      const run = { id: raw.id, setId: entry.id, version: raw.version, target: validTarget(raw.target) ? raw.target : entry.threshold,
        pending, recoverable: true, answers: {} };
      for (const id of entry.items) {
        const item = catalog.questions[id];
        const value = raw.answers?.[id];
        if (item.type === 'open' ? safeText(value, 4000) :
          Array.isArray(value) && value.every(key => item.options.some(option => option.id === key))) run.answers[id] = value;
      }
      owner.runs.set(entry.id, run);
      return run;
    } catch { return null; }
  }
  function fresh(entry) {
    return { id: crypto.randomUUID(), setId: entry.id, version: entry.version, answers: {}, target: entry.threshold };
  }

  function addText(target, tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    target.append(node);
    return node;
  }
  function drawChart(fieldset, chart) {
    const fig = document.createElement('figure');
    fig.className = 'assessment-chart';
    addText(fig, 'figcaption', chart.caption);
    const plot = document.createElement('ol');
    for (const band of chart.bands) addText(plot, 'li', band);
    fig.append(plot);
    fieldset.append(fig);
  }

  const progress = document.createElement('div');
  progress.className = 'assessment-progress';
  const count = addText(progress, 'span', '');
  const meter = document.createElement('progress');
  meter.setAttribute('aria-label', 'Questions answered');
  progress.append(meter);
  get('items').before(progress);

  function updateProgress(answers) {
    let answered = 0;
    for (const field of get('items').children) {
      const answer = answers[field.dataset.question];
      if (typeof answer === 'string' ? answer.trim() : answer?.length) {
        answered++;
        const error = field.querySelector('[data-question-error]');
        if (error.textContent) {
          error.textContent = '';
          if (status.textContent === INCOMPLETE) status.textContent = '';
        }
      }
    }
    meter.max = set.items.length;
    meter.value = answered;
    count.textContent = answered + ' of ' + set.items.length + ' answered';
  }

  function renderForm(run) {
    get('result').hidden = true;
    form.hidden = false;
    get('return').hidden = true;
    submit.disabled = false;
    threshold.value = run.target;
    get('items').replaceChildren(...set.items.map((id, index) => {
      const item = catalog.questions[id], fieldset = document.createElement('fieldset');
      fieldset.dataset.question = id;
      addText(fieldset, 'legend', (index + 1) + '. ' + item.text);
      addText(fieldset, 'small', types[item.type] + ' · ' + item.difficulty + ' · ' + item.conceptTitle);
      if (item.chart) drawChart(fieldset, item.chart);
      if (item.type === 'open') {
        const label = addText(fieldset, 'label', 'Written response');
        const textarea = document.createElement('textarea');
        textarea.name = id;
        textarea.maxLength = 4000;
        textarea.rows = 4;
        textarea.value = run.answers[id] || '';
        label.append(textarea);
      } else {
        for (const option of item.options) {
          const label = document.createElement('label'), input = document.createElement('input');
          input.type = item.type === 'multiple' ? 'checkbox' : 'radio';
          input.name = id;
          input.value = option.id;
          input.checked = run.answers[id]?.includes(option.id) || false;
          label.append(input, ' ', option.text);
          fieldset.append(label);
        }
      }
      const error = addText(fieldset, 'p', '');
      error.className = 'assessment-error';
      error.dataset.questionError = '';
      error.id = 'assessment-error-' + index;
      for (const control of fieldset.querySelectorAll('input, textarea')) control.setAttribute('aria-describedby', error.id);
      return fieldset;
    }));
    updateProgress(run.answers);
  }

  function showReview(attempt, persisted) {
    form.hidden = true;
    get('result').hidden = false;
    get('retake').hidden = !persisted;
    get('return').hidden = !persisted || !active || active.pending || !Object.keys(active.answers).length;
    const score = attempt.score === null ? 'No deterministic score.' : pct(attempt.score) + ' · ' +
      attempt.correctCount + ' of ' + attempt.questionCount + ' graded questions. Target ' + attempt.threshold + '%. ' +
      (attempt.score >= attempt.threshold ? 'Target met.' : 'Below target. Review the explanations before your next attempt.');
    get('score').textContent = score;
    get('review').replaceChildren(...attempt.items.map((item, i) => {
      const answer = attempt.review[i], section = document.createElement('section');
      const optionTexts = ids => item.options.filter(option => ids.includes(option.id)).map(option => option.text).join(' · ');
      addText(section, 'h3', (i + 1) + '. ' + item.text);
      if (item.chart) drawChart(section, item.chart);
      addText(section, 'p', answer.correct === null ? 'Awaiting manual review.' : answer.correct ? 'Correct.' : 'Incorrect.');
      addText(section, 'p', 'Your answer: ' + (answer.correct === null ? answer.answer : optionTexts(answer.answer)));
      if (answer.correct !== null) addText(section, 'p', 'Expected: ' + optionTexts(item.correct));
      addText(section, 'p', item.explanation);
      const link = addText(section, 'a', 'Review source material');
      link.href = item.source;
      return section;
    }));
  }

  function history() {
    const rows = [...session.rows.values()].filter(row => row.value.setId === set.id);
    const stats = assessmentStats(rows.map(row => ({ ...row.value, id: row.id })));
    for (const name of ['best', 'latest', 'average']) get(name).textContent = pct(stats[name]);
    get('weak').replaceChildren();
    for (const gap of stats.gaps.slice(0, 8)) addText(get('weak'), 'li', gap.label + ' · ' + gap.missed + ' missed');
    if (!stats.gaps.length) addText(get('weak'), 'li', rows.length ? 'No recorded missed topics.' : 'Complete an assessment to see review topics.');
    get('history').replaceChildren(...stats.sorted.slice(0, pageSize).map(row => {
      const li = document.createElement('li');
      const label = new Date(row.submittedAt).toLocaleString() + ' · ' + (row.score === null ? 'Awaiting review' : pct(row.score));
      const button = addText(li, 'button', label);
      button.type = 'button';
      button.dataset.attempt = row.id;
      button.disabled = !!active?.pending;
      addText(li, 'small', 'Question set ' + row.version);
      return li;
    }));
    get('more').hidden = stats.sorted.length <= pageSize;
    return stats.sorted;
  }

  function choose(entry) {
    if (!current()) return;
    set = entry;
    pageSize = PAGE_SIZE;
    picker.value = set.id;
    const url = new URL(location.href);
    url.searchParams.set('set', set.id);
    window.history.replaceState(window.history.state, '', url);
    const lesson = get('lesson');
    lesson.hidden = !set.lesson;
    if (set.lesson) lesson.href = '/ict-futures/academy/' + set.lesson + '.html#study-section-18';
    else lesson.removeAttribute('href');
    retry.hidden = true;
    status.textContent = 'Assessment history is stored for this learner on this device.';
    get('title').textContent = set.title;
    active = draftFor(session, set);
    if (active && session.rows.has(active.id)) {
      forgetDraft(session, active);
      active = null;
    }
    const rows = history();
    if (active?.pending) {
      showReview(active.pending, false);
      persist(session, active);
    } else if (active) renderForm(active);
    else if (rows.length) showReview(rows[0], true);
    else { active = fresh(set); renderForm(active); }
  }

  async function database(owner) {
    if (!owner.opening && !owner.db) owner.opening = openLearningRecords(owner.owner).then(db => {
      if (!current(owner)) { db.close(); throw new Error('Session changed'); }
      owner.db = db;
      return db;
    }).finally(() => { owner.opening = null; });
    return owner.db || owner.opening;
  }

  async function persist(owner, run) {
    if (!current(owner) || run.busy || !run.pending) return;
    run.busy = true;
    saveDraft(owner, run);
    if (active === run) {
      retry.hidden = true;
      status.textContent = 'Saving assessment result.';
    }
    try {
      const db = await database(owner);
      if (!current(owner)) return;
      const result = await db.save({ kind: KIND, id: run.id, opId: run.id, revision: 0, value: run.pending });
      if (!current(owner)) return;
      if (result.status !== 'saved') throw new Error('Assessment attempt was not saved');
      owner.rows.set(result.record.id, result.record);
      forgetDraft(owner, run);
      if (active === run) {
        active = null;
        showReview(result.record.value, true);
        status.textContent = 'Saved on this device.';
        history();
      } else if (set.id === run.setId) history();
    } catch {
      if (current(owner) && active === run) {
        status.textContent = 'Could not save the result. Retry the same attempt before starting a retake.';
        retry.textContent = 'Retry saving attempt';
        retryMode = 'save';
        retry.hidden = false;
      }
    } finally { run.busy = false; }
  }

  async function load() {
    clear();
    const token = sessionToken();
    const controller = new AbortController();
    request = controller;
    status.textContent = 'Checking your assessment history.';
    let ownerId;
    const timeout = setTimeout(() => controller.abort(), 8000);
    try { ownerId = await ownerFor(token, controller.signal); }
    catch {
      if (request === controller && token === sessionToken()) {
        status.textContent = 'Assessments unavailable. Check your account session and retry.';
        retry.textContent = 'Retry loading assessments';
        retryMode = 'load';
        retry.hidden = false;
      }
      return;
    } finally { clearTimeout(timeout); }
    if (request !== controller || token !== sessionToken()) return;
    const owner = session = { owner: ownerId, token, rows: new Map(), runs: new Map() };
    let unavailable = false;
    try {
      const db = await database(owner);
      const rows = await db.list(KIND);
      if (!current(owner)) return;
      for (const row of rows) if (validAttempt(row.value)) owner.rows.set(row.id, row);
    } catch { unavailable = true; }
    if (!current(owner)) return;
    get('ui').hidden = false;
    choose(set);
    if (unavailable && !active?.pending) {
      status.textContent = 'Saved history is unavailable. You can answer questions and retry saving.';
    }
  }
  function clear() {
    request?.abort();
    request = null;
    session?.db?.close();
    session = active = null;
    retry.hidden = get('ui').hidden = true;
    for (const field of ['items', 'review', 'score', 'history', 'weak', 'best', 'latest', 'average']) get(field).replaceChildren();
  }

  function capture() {
    if (!current() || !active || active.pending || form.hidden) return;
    const data = new FormData(form);
    const answers = Object.fromEntries(set.items.flatMap(id => {
      const items = data.getAll(id);
      if (!items.length) return [];
      return [[id, catalog.questions[id].type === 'open' ? items[0] : items]];
    }));
    active.answers = answers;
    updateProgress(answers);
    active.target = validTarget(threshold.valueAsNumber) ? threshold.valueAsNumber : set.threshold;
    saveDraft(session, active);
  }

  form.addEventListener('input', capture);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!current() || !active || active.pending) return;
    capture();
    for (const error of form.querySelectorAll('[data-question-error]')) error.textContent = '';
    if (!validTarget(threshold.valueAsNumber)) { status.textContent = 'Choose a whole-number target from 0 to 100.'; threshold.focus(); return; }
    const items = set.items.map(id => catalog.questions[id]);
    const grade = gradeAssessment(items, active.answers);
    if (grade.invalid) {
      const field = [...get('items').children].find(node => node.dataset.question === grade.invalid);
      field.querySelector('[data-question-error]').textContent = 'Answer this question before submitting.';
      field.querySelector('input, textarea').focus();
      status.textContent = INCOMPLETE;
      return;
    }
    active.pending = { ...grade, setId: set.id, version: set.version, threshold: active.target,
      submittedAt: new Date().toISOString(), items: structuredClone(items) };
    submit.disabled = true;
    showReview(active.pending, false);
    history();
    persist(session, active);
  });
  picker.addEventListener('change', () => { if (sets.has(picker.value)) choose(sets.get(picker.value)); });
  retry.addEventListener('click', () => { if (retryMode === 'save' && active?.pending) persist(session, active); else load(); });
  get('history').addEventListener('click', event => {
    const id = event.target.closest('[data-attempt]')?.dataset.attempt;
    const row = current() && session.rows.get(id);
    if (row && !active?.pending) showReview(row.value, true);
  });
  get('more').addEventListener('click', () => { if (current()) { pageSize += PAGE_SIZE; history(); } });
  get('return').addEventListener('click', () => { if (current() && active && !active.pending) renderForm(active); });
  get('retake').addEventListener('click', () => {
    if (!current()) return;
    if (active && Object.keys(active.answers).length && !window.confirm('Replace your unfinished draft with a new retake?')) return;
    if (active) forgetDraft(session, active);
    active = fresh(set);
    status.textContent = 'New retake ready. Prior attempts remain in history.';
    renderForm(active);
    get('items').querySelector('input, textarea')?.focus();
  });
  window.addEventListener('storage', event => { if (!event.key || event.key === SESSION) load(); });
  window.addEventListener('pageshow', event => { if (event.persisted) load(); });
  window.addEventListener('pagehide', () => { capture(); clear(); });
  window.addEventListener('beforeunload', event => {
    if (!current() || ![...session.runs.values()].some(run => !run.recoverable && (run.pending || Object.keys(run.answers).length))) return;
    event.preventDefault();
    event.returnValue = '';
  });
  load();
}
