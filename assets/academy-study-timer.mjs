import { openLearningRecords } from './learning-records.mjs';

const idleAfter = 60_000;

export function installStudyTimer(panel, ownerFor, sessionToken, sessionKey) {
  const button = document.createElement('button');
  const status = document.createElement('p');
  button.type = 'button';
  button.className = 'primary-button';
  button.textContent = 'Start study timer';
  status.setAttribute('role', 'status');
  status.textContent = 'The timer saves active time on this device when stopped, when you leave the lesson, or after a minute without input.';
  const controls = document.createElement('div');
  controls.className = 'academy-study-timer';
  const timer = document.createElement('span');
  timer.setAttribute('role', 'timer');
  timer.setAttribute('aria-label', 'Elapsed study time');
  timer.hidden = true;
  controls.append(button, timer);
  panel.prepend(controls, status);

  let entry;
  let busy = false;
  let idle;
  let tick;

  function elapsedMs(current) {
    return Math.floor(Math.min(performance.now(), current.lastInput + idleAfter) - current.started);
  }

  function refresh() {
    if (!entry || entry.operation) return;
    const seconds = Math.floor(elapsedMs(entry) / 1000);
    timer.textContent = [Math.floor(seconds / 60), seconds % 60]
      .map(part => String(part).padStart(2, '0')).join(':');
  }

  function reset(message = 'Study timer stopped because the session changed.') {
    clearInterval(tick);
    timer.hidden = true;
    timer.textContent = '';
    status.textContent = message;
    clearTimeout(idle);
    entry?.store.close();
    entry = undefined;
    button.textContent = 'Start study timer';
  }

  function activity() {
    if (!entry || entry.operation || !document.hasFocus() || document.hidden) return;
    if (sessionToken() !== entry.token) { reset(); return; }
    const now = performance.now();
    if (now - entry.lastInput >= idleAfter) { stop(); return; }
    entry.lastInput = now;
    clearTimeout(idle);
    idle = setTimeout(stop, idleAfter);
  }

  async function stop() {
    if (!entry || busy) return;
    if (sessionToken() !== entry.token) { reset(); return; }
    clearTimeout(idle);
    const current = entry;
    if (!current.operation) {
      clearInterval(tick);
      refresh();
      const elapsed = elapsedMs(current);
      if (elapsed <= 0) { reset('No study time recorded.'); return; }
      const id = crypto.randomUUID();
      current.operation = {
        id, opId: id, kind: 'study-interval', revision: 0, value: {
          active: true,
          startedAt: new Date(current.wallTime).toISOString(),
          endedAt: new Date(current.wallTime + elapsed).toISOString(),
        },
      };
    }
    busy = button.disabled = true;
    try {
      const result = await current.store.save(current.operation);
      if (entry !== current || sessionToken() !== current.token) return;
      if (result.status !== 'saved') throw new Error('Study interval could not be saved');
      reset('Study time saved on this device.');
    } catch {
      if (entry !== current || sessionToken() !== current.token) return;
      button.textContent = 'Retry saving study time';
      status.textContent = 'Study time could not be saved. Retry while this page remains open.';
    } finally {
      busy = button.disabled = false;
    }
  }

  button.addEventListener('click', async () => {
    if (entry) { await stop(); return; }
    busy = button.disabled = true;
    const token = sessionToken();
    let store;
    try {
      const owner = await ownerFor(token, AbortSignal.timeout(8000));
      if (sessionToken() !== token || document.hidden || !document.hasFocus()) return;
      store = await openLearningRecords(owner);
      if (sessionToken() !== token || document.hidden || !document.hasFocus()) { store.close(); return; }
      const started = performance.now();
      entry = { token, store, started, lastInput: started, wallTime: Date.now() };
      activity();
      refresh();
      timer.hidden = false;
      tick = setInterval(refresh, 1000);
      button.textContent = 'Stop study timer';
      status.textContent = 'Study timer running.';
    } catch {
      store?.close();
      status.textContent = 'The timer could not start. Check your session and try again.';
    } finally {
      busy = button.disabled = false;
    }
  });
  for (const event of ['pointerdown', 'keydown', 'scroll']) {
    window.addEventListener(event, activity, { passive: true });
  }
  window.addEventListener('blur', stop);
  window.addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('storage', event => {
    if ((event.key === sessionKey || !event.key) && entry && sessionToken() !== entry.token) {
      reset();
    }
  });
}
