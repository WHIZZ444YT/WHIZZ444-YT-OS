import { ownerFor, SESSION, sessionToken } from './academy-dashboard.mjs';
import { openLearningRecords } from './learning-records.mjs';

const KIND = 'video-checkpoint';
const allowedProgress = ['not-started', 'in-progress', 'complete'];
const validSecond = value => value === null || Number.isInteger(value) && value >= 0 && value <= 35999999;

async function recordId(key) {
  const input = new TextEncoder().encode('fios:academy:video-checkpoint:' + key);
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', input));
  return Array.from(bytes.slice(0, 16), (byte, i) =>
    ([4, 6, 8, 10].includes(i) ? '-' : '') + byte.toString(16).padStart(2, '0')).join('');
}

function positionLabel(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const pad = value => String(value).padStart(2, '0');
  return (hours ? hours + ':' + pad(minutes) : minutes) + ':' + pad(seconds % 60);
}

function recordPanel(section, identity, watch) {
  const prompt = section.dataset.videoRecord;
  const key = { ...identity, prompt };
  const editor = section.querySelector('[data-video-editor]');
  const status = section.querySelector('[data-video-status]');
  const retry = section.querySelector('[data-video-retry]');
  const conflict = section.querySelector('[data-video-conflict]');
  const otherText = section.querySelector('[data-video-other]');
  const resume = editor.querySelector('[data-video-resume]');
  const seconds = editor.querySelector('[name="seconds"]');
  const response = editor.querySelector('[name="response"]');
  const progress = editor.querySelector('[name="progress"]');
  const bookmark = editor.querySelector('[name="bookmark"]');
  const blank = progress ? { progress: 'not-started', bookmark: false, seconds: null } : { response: '', seconds: null };
  let state, timer;
  const active = entry => state === entry && entry.session.current();
  const values = () => ({
    ...(progress ? { progress: progress.value, bookmark: bookmark.checked } : { response: response.value }),
    seconds: seconds.validity.badInput ? NaN : seconds.value === '' ? null : seconds.valueAsNumber,
  });
  const same = (a, b) => a.seconds === b.seconds && (progress
    ? a.progress === b.progress && a.bookmark === b.bookmark : a.response === b.response);
  const dirty = () => state && (state.busy || !same(values(), state.saved));

  function decode(record) {
    if (!record || record.kind === KIND && record.tombstone) return blank;
    const v = record.value;
    if (record.kind !== KIND || v?.video !== key.video || v.lesson !== key.lesson || v.prompt !== key.prompt ||
        !validSecond(v.seconds) || (progress ? !allowedProgress.includes(v.progress) || typeof v.bookmark !== 'boolean'
          : typeof v.response !== 'string' || v.response.length > 8000)) throw new Error('Invalid saved checkpoint');
    return v;
  }

  function show(value) {
    seconds.value = value.seconds ?? '';
    if (progress) {
      progress.value = value.progress;
      bookmark.checked = value.bookmark;
    } else response.value = value.response;
    showResume(value);
  }

  function showResume(value) {
    resume.hidden = value.seconds === null;
    if (resume.hidden) {
      resume.removeAttribute('href');
      resume.textContent = '';
      return;
    }
    resume.textContent = (progress ? 'Resume on YouTube at ' : 'Open note on YouTube at ') +
      positionLabel(value.seconds);
    const url = new URL(watch.href);
    url.hash = '';
    url.searchParams.delete('start');
    url.searchParams.set('t', String(value.seconds) + 's');
    resume.href = url.toString();
    resume.target = '_blank';
    resume.rel = 'noopener noreferrer';
  }

  function clear() {
    clearTimeout(timer);
    state = null;
    show(blank);
    editor.hidden = conflict.hidden = retry.hidden = true;
    otherText.textContent = '';
    status.textContent = 'Open the study panel to load saved work.';
  }

  async function load(session) {
    status.textContent = 'Checking saved work.';
    const id = await recordId([key.video, key.lesson, key.prompt].join(':'));
    const record = await session.db.get(id);
    if (!session.current()) return;
    const saved = decode(record);
    state = { session, id, saved, revision: record?.revision ?? 0 };
    show(saved);
    editor.hidden = false;
    retry.hidden = true;
    status.textContent = record ? 'Saved on this device.' : 'No saved work yet.';
  }

  function failed() {
    clear();
    status.textContent = 'Saved work unavailable. Retry loading or continue with the verified video.';
    retry.hidden = false;
  }

  async function save() {
    clearTimeout(timer);
    const entry = state;
    if (!entry || !active(entry) || entry.busy || entry.other) return;
    const value = values();
    if (!validSecond(value.seconds)) {
      status.textContent = 'Enter a whole number of seconds at or above zero, or leave the position empty.';
      return;
    }
    if (same(value, entry.saved)) return;
    if (!entry.mutation || !same(value, entry.mutation.value)) {
      entry.mutation = { id: entry.id, kind: KIND, revision: entry.revision, opId: crypto.randomUUID(), value: { ...key, ...value } };
    }
    entry.busy = true;
    status.textContent = 'Saving on this device.';
    let committed = false;
    try {
      const result = await entry.session.db.save(entry.mutation);
      if (!active(entry)) return;
      entry.mutation = null;
      if (result.status === 'conflict') {
        const saved = decode(result.current);
        entry.other = { saved, revision: result.current?.revision ?? 0 };
        otherText.textContent = progress
          ? [saved.progress, saved.bookmark ? 'Bookmarked' : 'Not bookmarked', saved.seconds ?? 'No position'].join(' · ')
          : saved.response + (saved.seconds === null ? '' : '\nPosition: ' + saved.seconds + ' seconds');
        conflict.hidden = false;
        status.textContent = 'Review the saved and edited versions.';
        return;
      }
      entry.saved = value;
      entry.revision = result.record.revision;
      showResume(value);
      status.textContent = 'Saved on this device.';
      committed = true;
    } catch {
      if (active(entry)) status.textContent = 'Could not save. Your edits are still here. Try Save again.';
    } finally {
      entry.busy = false;
      if (committed && active(entry) && dirty()) save();
    }
  }

  function resolve(useSaved) {
    if (!state?.other || !active(state)) return;
    const { saved, revision } = state.other;
    state.other = null;
    state.saved = saved;
    state.revision = revision;
    otherText.textContent = '';
    conflict.hidden = true;
    if (useSaved) show(saved);
    else { showResume(saved); save(); }
    if (useSaved || !dirty()) status.textContent = 'Saved on this device.';
  }

  section.querySelector('[data-video-use-saved]').addEventListener('click', () => resolve(true));
  section.querySelector('[data-video-use-mine]').addEventListener('click', () => resolve(false));
  section.querySelector('[data-video-save]').addEventListener('click', save);
  editor.addEventListener('input', () => {
    if (!state || state.other || !active(state)) return;
    clearTimeout(timer);
    status.textContent = dirty() ? 'Edits pending.' : 'Saved on this device.';
    timer = setTimeout(save, 450);
  });
  return { load, clear, save, dirty, failed, retry };
}

const studies = [...document.querySelectorAll('[data-video-study]')].map(container => {
  const watch = container.querySelector('[data-video-watch]');
  const identity = { lesson: container.dataset.videoLesson, video: container.dataset.videoId,
    version: Number(container.dataset.lessonVersion || 1) };
  const records = [...container.querySelectorAll('[data-video-record]')].map(section => recordPanel(section, identity, watch));
  return { container, records, loaded: false };
});
if (studies.length) {
  let connection, controller;
  function reset() {
    controller?.abort();
    controller = null;
    connection?.db.close();
    connection = null;
    for (const study of studies) {
      study.loaded = false;
      for (const record of study.records) record.clear();
    }
  }
  async function open(study) {
    if (study.loaded || !study.container.open) return;
    study.loaded = true;
    const token = sessionToken();
    if (!controller) {
      const request = new AbortController();
      controller = request;
      const timer = setTimeout(() => request.abort(), 8000);
      connection = { current: () => controller === request && token === sessionToken() };
      const attempt = connection;
      attempt.ready = (async () => {
        const owner = await ownerFor(token, request.signal);
        const db = await openLearningRecords(owner);
        if (!attempt.current() || request.signal.aborted) {
          db.close();
          throw new Error('Learning session changed');
        }
        attempt.db = db;
      })().finally(() => clearTimeout(timer));
    }
    const attempt = connection;
    try {
      await attempt.ready;
      if (attempt.current()) await Promise.all(study.records.map(record => loadRecord(record, attempt)));
    } catch {
      if (attempt.current()) {
        study.loaded = false;
        for (const record of study.records) record.failed();
      }
    }
  }
  async function loadRecord(record, attempt) {
    try { await record.load(attempt); }
    catch { if (attempt.current()) record.failed(); }
  }
  const flush = () => studies.forEach(study => study.records.forEach(record => record.save()));
  const reopen = () => studies.forEach(open);
  for (const study of studies) {
    study.container.addEventListener('toggle', () => study.container.open ? open(study) : study.records.forEach(record => record.save()));
    study.container.addEventListener('click', event => {
      if (event.target.closest('[data-video-watch], [data-video-resume]')) flush();
    });
    for (const record of study.records) record.retry.addEventListener('click', () => {
      if (!connection?.db) { reset(); reopen(); }
      else loadRecord(record, connection);
    });
  }
  window.addEventListener('storage', event => { if (!event.key || event.key === SESSION) { reset(); reopen(); } });
  window.addEventListener('pageshow', event => { if (event.persisted) reopen(); });
  window.addEventListener('pagehide', () => { flush(); reset(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  window.addEventListener('beforeunload', event => {
    if (connection?.current() && studies.some(study => study.records.some(record => record.dirty()))) {
      flush();
      event.preventDefault();
      event.returnValue = '';
    }
  });
  reopen();
}
