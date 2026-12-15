import { isLearningUser, openLearningRecords } from './learning-records.mjs';

const SESSION = 'finance-os-supabase-session-v1';
const PAGE = 50;
const WRITE_LIMIT = 100;
const SUPPORTED = new Set([
  'learning-note', 'lesson-draft', 'learning-reflection', 'video-checkpoint', 'assessment-attempt',
  'assignment-draft', 'assignment-submission', 'assignment-self-review', 'practice-attempt', 'chart-practice',
  'scenario-attempt', 'strategy-learning-review', 'roadmap-goals', 'library-resource',
  'personal-workspace', 'model-study', 'resume', 'study-interval',
]);
const IMMUTABLE = new Set(['assessment-attempt', 'assignment-submission', 'assignment-self-review', 'study-interval']);

function sessionRecord() {
  try { return JSON.parse(localStorage.getItem(SESSION) || sessionStorage.getItem(SESSION) || 'null'); }
  catch { return null; }
}

function adapt(row, owner) {
  const type = row?.payload?.type;
  if (row?.user_id !== owner || !isLearningUser(row.id) || !isLearningUser(row.last_op_id) ||
      row.schema_version !== 1 || !SUPPORTED.has(type) || !Number.isSafeInteger(row.revision) || row.revision < 1 ||
      !Number.isFinite(Date.parse(row.updated_at)) || !row.payload.value ||
      typeof row.payload.value !== 'object' || Array.isArray(row.payload.value)) return null;
  return { owner, id: row.id, kind: type, schemaVersion: 1, opId: row.last_op_id,
    updatedAt: row.updated_at, revision: row.revision, value: row.deleted_at ? null : row.payload.value,
    ...(row.deleted_at ? { tombstone: true } : {}) };
}

export function learningRequest(row) {
  return {
    record_id: row.id, operation_id: row.opId, expected_revision: row.revision - 1,
    record_type: row.kind, record_schema: row.schemaVersion,
    record_value: row.tombstone ? null : row.kind === 'video-checkpoint' ? { version: 1, ...row.value } : row.value,
    remove_record: Boolean(row.tombstone),
  };
}

export function syncBackoff(attempt, random = Math.random()) {
  return Math.round(Math.min(60000, 1000 * 2 ** Math.min(attempt, 8)) * (0.5 + random * 0.5));
}

function mount(panel) {
  const config = window.FINANCE_OS_CONFIG || {};
  const status = panel.querySelector('[data-learning-cloud-status]');
  const retry = panel.querySelector('[data-learning-cloud-retry]');
  const conflicts = panel.querySelector('[data-learning-cloud-conflicts]');
  const signIn = panel.querySelector('[data-learning-cloud-sign-in]');
  const details = panel.querySelector('[data-learning-cloud-detail]');
  const more = panel.querySelector('[data-learning-cloud-more]');
  let active, timer, limit = 5, dismiss = false;

  function visible(state) {
    return state === active && !state.controller.signal.aborted && state.token === sessionRecord()?.access_token;
  }
  function stop() {
    clearTimeout(timer);
    const state = active;
    active = undefined;
    state?.controller.abort();
    state?.db?.close();
    conflicts.replaceChildren();
    status.textContent = '';
    details.hidden = true;
    signIn.hidden = true;
    more.hidden = true;
  }
  function tell(message) { status.textContent = message; }

  async function request(state, path, body, token = state.token) {
    const headers = { apikey: config.supabaseAnonKey };
    if (token) headers.Authorization = 'Bearer ' + token;
    if (body) headers['Content-Type'] = 'application/json';
    const response = await fetch(config.supabaseUrl.replace(/\/$/, '') + path, {
      headers, cache: 'no-store', signal: state.controller.signal,
      ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}),
    });
    if (!response.ok) {
      const error = new Error('Learning service request failed');
      error.status = response.status;
      throw error;
    }
    return response.json();
  }
  async function authenticated(state, path, body) {
    try { return await request(state, path, body); }
    catch (error) {
      if (error.status !== 401 || state.refreshed || !visible(state)) throw error;
      const previous = sessionRecord();
      if (!previous?.refresh_token) throw error;
      state.refreshed = true;
      const refreshed = await request(state, '/auth/v1/token?grant_type=refresh_token', {
        refresh_token: previous.refresh_token,
      }, null).catch(() => { throw error; });
      if (!visible(state) || typeof refreshed?.access_token !== 'string') throw error;
      const identity = await request(state, '/auth/v1/user', null, refreshed.access_token);
      if (!visible(state) || !isLearningUser(identity?.id) || state.owner && identity.id !== state.owner ||
          previous.user?.id && identity.id !== previous.user.id) throw error;
      const updated = { ...refreshed, expires_at: refreshed.expires_at || Math.floor(Date.now() / 1000) + Number(refreshed.expires_in || 0) };
      localStorage.setItem(SESSION, JSON.stringify(updated));
      sessionStorage.setItem(SESSION, JSON.stringify(updated));
      state.token = updated.access_token;
      return request(state, path, body);
    }
  }

  function renderConflicts(state) {
    const items = [...state.conflicts.values()];
    details.hidden = !items.length;
    more.hidden = items.length <= limit;
    conflicts.replaceChildren();
    for (const item of items.slice(0, limit)) {
      const li = document.createElement('li');
      const heading = document.createElement('strong');
      heading.textContent = item.local.kind + ' · device revision ' + item.local.revision + ' · cloud revision ' + item.remote.revision;
      li.append(heading);
      for (const [label, row] of [['Device version', item.local], ['Cloud version', item.remote]]) {
        const box = document.createElement('details');
        const summary = document.createElement('summary');
        const text = document.createElement('pre');
        summary.textContent = label;
        text.textContent = row.tombstone ? 'Deleted' : JSON.stringify(row.value, null, 2);
        box.append(summary, text);
        li.append(box);
      }
      for (const [label, keep] of [['Use cloud version', false], ['Keep device version', true]]) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = label;
        button.disabled = keep && item.local.kind !== item.remote.kind ||
          keep && !item.local.tombstone && (item.remote.tombstone || IMMUTABLE.has(item.remote.kind) ||
            item.remote.kind === 'practice-attempt' && item.remote.value?.status === 'submitted');
        button.addEventListener('click', async () => {
          if (!visible(state) || state.running || dismiss) return;
          dismiss = true;
          try {
            const ok = await state.db.reconcileCloud(item.remote, item.local.opId, keep ? crypto.randomUUID() : null);
            if (!visible(state)) return;
            if (ok) {
              state.conflicts.delete(item.local.id);
              state.cursor = null;
              if (!keep) state.restored = true;
            }
            retry.focus();
            schedule();
          } catch { if (visible(state)) tell('Could not resolve the conflict. Both versions are still available.'); }
          finally { dismiss = false; }
        });
        li.append(button);
      }
      conflicts.append(li);
    }
  }

  async function pass(state) {
    if (!visible(state)) return;
    if (!state.owner) {
      const who = await authenticated(state, '/auth/v1/user');
      if (!visible(state)) return;
      if (!isLearningUser(who?.id)) throw new Error('Unverified learning owner');
      const db = await openLearningRecords(who.id);
      if (!visible(state)) { db.close(); return; }
      state.owner = who.id;
      state.db = db;
    }

    const queued = (await state.db.cloudPending()).filter(row => SUPPORTED.has(row.kind))
      .sort((a, b) => a.id.localeCompare(b.id) || a.revision - b.revision);
    if (!visible(state)) return;
    const blocked = new Set();
    const newConflicts = new Map();
    let attempted = 0, deferred = 0, rejected = 0;
    for (const row of queued) {
      if (!visible(state)) return;
      if (blocked.has(row.id)) continue;
      if (attempted >= WRITE_LIMIT) { deferred++; continue; }
      attempted++;
      let reply;
      try {
        reply = await authenticated(state, '/rest/v1/rpc/apply_learning_mutation', learningRequest(row));
      } catch (error) {
        if (error.status === 400 || error.status === 409) {
          rejected++;
          blocked.add(row.id);
          continue;
        }
        throw error;
      }
      if (!visible(state)) return;
      if (reply.status === 'saved' && reply.revision === row.revision && Number.isFinite(Date.parse(reply.updated_at))) {
        await state.db.acknowledgeCloud(row.opId);
      } else if (reply.status === 'conflict') {
        blocked.add(row.id);
        const remote = adapt(reply.record, state.owner);
        const local = await state.db.get(row.id);
        if (!visible(state)) return;
        if (remote?.id === row.id && local) newConflicts.set(row.id, { remote, local });
        else rejected++;
      } else throw new Error('Invalid learning acknowledgement');
    }
    state.conflicts = newConflicts;
    renderConflicts(state);

    // Use the exact server timestamp rather than rounding it through JS Date.
    for (let page = 0; page < 10 && visible(state); page++) {
      const query = new URLSearchParams({
        select: 'user_id,id,schema_version,revision,payload,updated_at,deleted_at,last_op_id',
        order: 'updated_at.asc,id.asc', limit: String(PAGE),
      });
      if (state.cursor) {
        const { updated_at: stamp, id } = state.cursor;
        query.set('or', '(updated_at.gt.' + stamp + ',and(updated_at.eq.' + stamp + ',id.gt.' + id + '))');
      }
      const payload = await authenticated(state, '/rest/v1/learning_records?' + query);
      if (!visible(state)) return;
      if (!Array.isArray(payload)) throw new Error('Invalid learning page');
      const restored = await state.db.mergeCloud(payload.map(row => adapt(row, state.owner)).filter(Boolean));
      if (!visible(state)) return;
      state.restored ||= Boolean(restored);
      if (payload.length) {
        const last = payload.at(-1);
        if (!isLearningUser(last.id) || !Number.isFinite(Date.parse(last.updated_at)) || !/^[0-9T:.+Z-]+$/.test(last.updated_at)) {
          throw new Error('Invalid learning cursor');
        }
        state.cursor = last;
      }
      if (payload.length < PAGE) break;
      if (page === 9) deferred++;
    }
    const pending = (await state.db.cloudPending()).filter(row => SUPPORTED.has(row.kind)).length;
    if (!visible(state)) return;
    if (deferred) state.again = true;
    tell(pending || deferred ? pending + ' device changes pending.' +
      (newConflicts.size ? ' Review the conflicting revisions below.' : '') +
      (rejected ? ' Some device records need review before upload.' : '') :
      'Synced.' + (state.restored ? ' Reload the editor to view changes restored from the cloud.' : ''));
  }

  async function run() {
    if (!config.learningCloudSync || !config.supabaseUrl || !config.supabaseAnonKey) {
      const backup = panel.querySelector('[data-learning-backup-link]');
      if (backup) backup.hidden = false;
      tell('Academy cloud sync is unavailable. Use device backup to keep a copy of local records.');
      return;
    }
    const token = sessionRecord()?.access_token;
    if (!token) { stop(); tell('Guest learning records stay on this device.'); signIn.hidden = false; return; }
    if (active?.token !== token) {
      stop();
      active = { token, controller: new AbortController(), cursor: null, conflicts: new Map() };
    }
    const state = active;
    if (state.running) { state.again = true; return; }
    if (state.retryAt > Date.now()) { schedule(); return; }
    retry.hidden = false;
    signIn.hidden = true;
    if (navigator.onLine === false) { tell('Offline. Device changes will retry when online.'); return; }
    state.running = true;
    state.refreshed = false;
    tell('Checking your Academy device changes.');
    try {
      if (navigator.locks) {
        await navigator.locks.request('fios-academy-cloud', { signal: state.controller.signal }, () => pass(state));
      } else await pass(state);
      state.failures = 0;
      state.retryAt = 0;
    } catch (error) {
      if (!visible(state)) return;
      if (error.status === 401 || error.status === 403) {
        stop();
        tell('Sign in again to sync. Your pending device changes are retained.');
        signIn.hidden = false;
      } else if (error instanceof TypeError || error.status === 408 || error.status === 429 || error.status >= 500) {
        state.retryAt = Date.now() + syncBackoff(state.failures || 0);
        state.failures = (state.failures || 0) + 1;
        state.again = true;
        tell('Synchronization failed. Pending changes remain on this device. Automatic retry is scheduled.');
      } else tell('Synchronization failed. Pending changes stay on this device. Use Sync now to retry.');
    } finally {
      if (visible(state)) {
        state.running = false;
        if (state.again) { state.again = false; schedule(); }
      }
    }
  }
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(run, Math.max(400, (active?.retryAt || 0) - Date.now()));
  }
  retry.addEventListener('click', () => { if (active) active.retryAt = 0; clearTimeout(timer); run(); });
  more.addEventListener('click', () => { limit += 5; if (active && visible(active)) renderConflicts(active); });
  for (const name of ['online', 'focus', 'pageshow', 'learning-device-write']) {
    window.addEventListener(name, schedule);
  }
  window.addEventListener('learning-session-change', () => { if (active?.token !== sessionRecord()?.access_token) stop(); schedule(); });
  window.addEventListener('storage', event => {
    if (!event.key || event.key === SESSION) { stop(); schedule(); }
  });
  window.addEventListener('learning-device-restore', () => {
    if (active) active.cursor = null;
    schedule();
  });
  window.addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) schedule();
  });
  run();
}

if (typeof document !== 'undefined') {
  const panel = document.querySelector('[data-learning-cloud]');
  if (panel) mount(panel);
}
