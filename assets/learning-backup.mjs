import { openLearningRecords } from './learning-records.mjs';
import { ownerFor, SESSION, sessionToken } from './academy-dashboard.mjs';
import { BACKUP_LIMIT, exportCsv, exportMarkdown } from './learning-backup-format.mjs';

const panel = document.querySelector('[data-device-backup]');
if (panel) {
  const find = name => panel.querySelector('[data-backup-' + name + ']');
  const actions = find('actions'), status = find('status'), preview = find('preview');
  const recovery = find('recovery'), file = find('file');
  let scope, staged, busy = false;

  const say = message => { status.textContent = message; };
  const current = state => state === scope && !state.controller.signal.aborted && state.token === sessionToken();
  function clear() {
    const previous = scope;
    scope = staged = undefined;
    previous?.controller.abort();
    previous?.db?.close();
    busy = false;
    actions.disabled = true;
    preview.hidden = recovery.hidden = true;
    status.textContent = '';
    find('queue').textContent = '';
    find('counts').textContent = '';
    find('recovery-counts').textContent = '';
    find('conflicts').hidden = true;
    file.value = '';
  }
  function availability() {
    find('offline').textContent = navigator.onLine === false
      ? 'Offline. Device storage remains separate from cloud sync.'
      : 'Online. Backups are handled by this browser.';
  }
  function context(data) {
    scope.restoreId = data.recovery?.id;
    recovery.hidden = !data.recovery;
    if (data.recovery) find('recovery-counts').textContent = data.recovery.count + ' restored records · ' +
      data.recovery.conflicts + ' conflicts retained. Verify the records before releasing the prior snapshot.';
    find('conflicts').hidden = !data.conflicts.length;
    find('queue').textContent = data.backup.pending.length
      ? data.backup.pending.length + ' pending synchronization operations in this profile.'
      : 'No pending synchronization operations in this backup scope.';
  }
  async function open() {
    clear();
    availability();
    const state = scope = {token: sessionToken(), controller: new AbortController()};
    say('Checking the active device profile.');
    try {
      if (state.token && navigator.onLine === false) {
        say('Connect to verify this account. Its device records remain stored.');
        return;
      }
      const owner = await ownerFor(state.token, state.controller.signal);
      if (!current(state)) return;
      const db = await openLearningRecords(owner);
      if (!current(state)) { db.close(); return; }
      state.db = db;
      const data = await db.backupSnapshot();
      if (!current(state)) return;
      actions.disabled = false;
      context(data);
      say((owner === 'guest' ? 'Guest device profile.' : 'Signed-in account device profile.') +
        ' ' + data.backup.records.length + ' saved records.' +
        (data.excluded ? ' ' + data.excluded + ' unreadable or unsupported records were left in storage.' : ''));
    } catch {
      if (current(state)) say('Could not open this device profile. Check your connection or storage and retry.');
    }
  }

  function download(payload, type, extension, stem = 'academy-device') {
    const blob = new Blob([payload], {type});
    if (blob.size > BACKUP_LIMIT && extension === 'json') throw Error('This backup exceeds the file size limit.');
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = stem + '.' + extension;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function failure(error) {
    return error?.name === 'QuotaExceededError'
      ? 'Device storage is full. Nothing was restored. Free space and try again.'
      : 'The device operation did not finish. Existing records and recovery data were kept.';
  }
  async function perform(work) {
    const state = scope;
    if (!state?.db || !current(state) || busy) return;
    busy = actions.disabled = true;
    try { await work(state); }
    catch (error) { if (current(state)) say(failure(error)); }
    finally { if (current(state)) busy = actions.disabled = false; }
  }

  find('retry').addEventListener('click', () => { if (!busy) open(); });
  find('exports').addEventListener('click', event => {
    const format = event.target.closest('button')?.value;
    if (!format) return;
    perform(async state => {
      const data = await state.db.backupSnapshot();
      if (!current(state)) return;
      const rows = data.backup.records;
      if (format === 'json') {
        const payload = JSON.stringify(data.backup, null, 2);
        if (new Blob([payload]).size > BACKUP_LIMIT || rows.length > 3000 || data.backup.pending.length > 3000) {
          say('This profile exceeds the JSON backup limit. Existing records are unchanged.');
          return;
        }
        download(payload,'application/json','json');
      } else if (format === 'csv') download(exportCsv(rows),'text/csv;charset=utf-8','csv');
      else download(exportMarkdown(rows),'text/markdown;charset=utf-8','md');
      say('Download requested for ' + rows.length + ' saved device records.' +
        (data.excluded ? ' ' + data.excluded + ' unreadable or unsupported records were excluded.' : ''));
    });
  });
  file.addEventListener('change', () => {
    staged = undefined;
    preview.hidden = true;
    const selected = file.files[0];
    if (!selected) return;
    perform(async state => {
      if (!selected.size || selected.size > BACKUP_LIMIT) {
        say('Choose a JSON device backup up to 8 MB.');
        return;
      }
      let input;
      try { input = JSON.parse(await selected.text()); }
      catch { if (current(state)) say('This file is not readable JSON. No records changed.'); return; }
      if (!current(state)) return;
      const plan = await state.db.previewRestore(input);
      if (!current(state)) return;
      if (plan.error) { say(plan.error + ' No records changed.'); return; }
      const counts = plan.counts;
      find('counts').textContent = counts.new + ' new · ' + counts.identical + ' identical · ' +
        counts.conflicting + ' conflicts · ' + counts.rejected + ' rejected.';
      preview.hidden = false;
      find('confirm').hidden = Boolean(counts.rejected || !counts.new && !counts.conflicting);
      if (!counts.rejected) staged = {input, baseline: plan.baseline};
      say(counts.rejected ? 'The file contains invalid records. No records changed.' :
        counts.new || counts.conflicting ? 'Preview ready. Existing records stay in place. Confirm to stage the restore.' :
          'All records in this backup are already present.');
    });
  });
  find('confirm').addEventListener('click', () => perform(async state => {
    const candidate = staged;
    if (!candidate) return;
    const result = await state.db.commitRestore(candidate.input, candidate.baseline);
    if (!current(state)) return;
    const messages = {
      recovery: 'Finish or undo the earlier restore before importing again.',
      changed: 'Device records changed after the preview. Choose the file again to review.',
      invalid: 'The backup or its operations could not be accepted. No records changed.',
      unchanged: 'These records are already on this device.',
      committed: 'Saved on this device. The previous snapshot is retained until verification.',
    };
    say(messages[result]);
    staged = undefined;
    preview.hidden = true;
    file.value = '';
    const data = await state.db.backupSnapshot();
    if (current(state)) {
      context(data);
      if (result === 'committed') recovery.focus();
    }
  }));
  function refreshRequired() {
    recovery.hidden = find('conflicts').hidden = true;
    find('queue').textContent = '';
    say('The restore changed in another tab. Check device storage to review the latest records. No changes were made here.');
    find('status').focus();
  }
  for (const [name, undo] of [['verify', false], ['undo', true]]) {
    find(name).addEventListener('click', () => perform(async state => {
      const result = await state.db.verifyRestore(undo, state.restoreId);
      if (!current(state)) return;
      if (result === 'replaced' || result === 'missing') { refreshRequired(); return; }
      say(result === 'verified' ? 'Restore verified. Records are saved on this device.'
        : result === 'undone' ? 'Restore undone. Prior device records were preserved.'
          : 'Recovery could not be completed. The snapshot and stored records remain intact.');
      const data = await state.db.backupSnapshot();
      if (current(state)) { context(data); find('status').focus(); }
    }));
  }
  find('conflicts').addEventListener('click', () => perform(async state => {
    const data = await state.db.backupSnapshot();
    if (!current(state)) return;
    if (data.recovery?.id !== state.restoreId || !data.conflicts.length) { refreshRequired(); return; }
    download(JSON.stringify({format:'finance-os-academy-conflict-review', version:1, conflicts:data.conflicts},null,2),
      'application/json','json','academy-restore-conflicts');
    say('Download requested for both versions of each restore conflict.');
  }));

  window.addEventListener('storage', event => { if (!event.key || event.key === SESSION) open(); });
  window.addEventListener('online', () => { availability(); if (!scope?.db) open(); });
  window.addEventListener('offline', availability);
  window.addEventListener('pagehide', clear);
  window.addEventListener('pageshow', event => { if (event.persisted) open(); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  open();
}
