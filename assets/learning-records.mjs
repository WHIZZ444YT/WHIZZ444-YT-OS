import { canonical, deviceFingerprint, exportBackup, planRestore } from './learning-backup-format.mjs';

const RESTORE = 'device-restore-v1';
const CONFLICTS = 'device-restore-conflicts-v1';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isLearningUser = value => typeof value === 'string' && uuid.test(value);

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('fios-learning-records', 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      const records = db.createObjectStore('records', { keyPath: ['owner', 'id'] });
      records.createIndex('owner', 'owner');
      db.createObjectStore('pending', { keyPath: ['owner', 'opId'] });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function openLearningRecords(owner) {
  if (owner !== 'guest' && !isLearningUser(owner)) throw new TypeError('Invalid learning owner');
  const db = await openDatabase();
  const valid = row => row?.owner === owner && row.schemaVersion === 1 &&
    uuid.test(row.id) && uuid.test(row.opId) && Number.isInteger(row.revision) &&
    row.revision >= 1 && Number.isFinite(Date.parse(row.updatedAt));
  function run(stores, mode, work) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(stores, mode);
      let result;
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(tx.error || new Error('Learning storage transaction aborted'));
      work(tx, value => { result = value; });
    });
  }
  function mutate(id, revision, opId, kind, value, tombstone) {
    if (!isLearningUser(id) || !isLearningUser(opId) || !Number.isInteger(revision) || revision < 0 ||
        typeof kind !== 'string' || !/^[a-z][a-z-]{0,39}$/.test(kind) ||
        (!tombstone && (!value || typeof value !== 'object' || Array.isArray(value)))) {
      throw new TypeError('Invalid learning mutation');
    }
    const saved = run(['records', 'pending'], 'readwrite', (tx, finish) => {
      const records = tx.objectStore('records'), pending = tx.objectStore('pending');
      restoreCheck(tx, staged => {
        const receipt = pending.get([owner, opId]);
        receipt.onsuccess = () => {
          if (receipt.result) { finish(receipt.result.result); return; }
          const lookup = records.get([owner, id]);
          lookup.onsuccess = () => {
            const current = lookup.result;
            if (staged?.additions.some(row => row.id === id)) {
              finish({status:'conflict', current});
              return;
            }
            const proposed = { id, owner, kind, value, revision: revision + 1, schemaVersion: 1,
              opId, updatedAt: new Date().toISOString(), ...(tombstone ? { tombstone: true } : {}) };
            const result = (current && (!valid(current) || current.kind !== kind)) ||
                (current?.revision ?? 0) !== revision
              ? { status: 'conflict', current, proposed }
              : { status: 'saved', record: proposed };
            if (result.status === 'saved') records.put(proposed);
            pending.add({ owner, opId, result });
            finish(result);
          };
        };
      });
    });
    return saved.then(result => {
      if (owner !== 'guest' && result.status === 'saved') {
        globalThis.dispatchEvent?.(new Event('learning-device-write'));
      }
      return result;
    });
  }
  function cloudReceipts(tx, next) {
    const request = tx.objectStore('pending').getAll(IDBKeyRange.bound([owner, ''], [owner, '\uffff']));
    request.onsuccess = () => next(request.result.filter(entry =>
      !entry.cloudAcknowledged && entry.result?.status === 'saved' && valid(entry.result.record)));
  }
  function reconcileCloud(remote, expectedOp, replacementOp) {
    return run(['records', 'pending'], 'readwrite', (tx, finish) => {
      const records = tx.objectStore('records'), pending = tx.objectStore('pending');
      const lookup = records.get([owner, remote.id]);
      lookup.onsuccess = () => {
        const local = lookup.result;
        if (!valid(local) || local.opId !== expectedOp || local.kind !== remote.kind) { finish(false); return; }
        cloudReceipts(tx, receipts => {
          for (const entry of receipts) {
            if (entry.result.record.id === remote.id) pending.put({ ...entry, cloudAcknowledged: true });
          }
          if (replacementOp) {
            const record = { ...local, revision: remote.revision + 1, opId: replacementOp, updatedAt: new Date().toISOString() };
            records.put(record);
            pending.put({ owner, opId: replacementOp, result: { status: 'saved', record } });
          } else records.put(remote);
          finish(true);
        });
      };
    });
  }

  function backupState(tx, next) {
    const records = tx.objectStore('records').index('owner').getAll(owner);
    const pending = tx.objectStore('pending').getAll(IDBKeyRange.bound([owner, ''], [owner, '\uffff']));
    pending.onsuccess = () => next(records.result, pending.result);
  }

  function restoreCheck(tx, next) {
    const lookup = tx.objectStore('pending').get([owner, RESTORE]);
    lookup.onsuccess = () => next(lookup.result);
  }

  function verifyRestore(undo, expectedId) {
    return run(['records','pending'], 'readwrite', (tx, finish) => {
      backupState(tx, (rows, receipts) => {
        const recovery = receipts.find(entry => entry.opId === RESTORE);
        if (!recovery) { finish('missing'); return; }
        // Check the displayed restore inside the same transaction as its writes.
        // Older staged backups have no ID and are represented explicitly by null.
        if ((recovery.restoreId ?? null) !== expectedId) { finish('replaced'); return; }
        const lookup = new Map(rows.map(row => [row.id, row]));
        const touched = recovery.additions.some(row => canonical(lookup.get(row.id)) !== canonical(row));
        if (touched) { finish('changed'); return; }
        const records = tx.objectStore('records'), pending = tx.objectStore('pending');
        if (undo) {
          for (const row of recovery.additions) records.delete([owner, row.id]);
        } else {
          for (const row of recovery.pending) pending.add({ owner, opId: row.opId, result: { status: 'saved', record: row } });
          if (recovery.conflicts.length) {
            const previous = receipts.find(entry => entry.opId === CONFLICTS)?.conflicts || [];
            const conflicts = [...new Map([...previous, ...recovery.conflicts].map(pair => [canonical(pair), pair])).values()];
            pending.put({owner, opId: CONFLICTS, conflicts});
          }
        }
        pending.delete([owner, RESTORE]);
        finish(undo ? 'undone' : 'verified');
      });
    }).then(result => {
      if (result === 'verified' && owner !== 'guest') globalThis.dispatchEvent?.(new Event('learning-device-restore'));
      return result;
    });
  }

  return {
    backupSnapshot() {
      return run(['records','pending'], 'readonly', (tx, finish) => backupState(tx, (rows, receipts) => {
        const backup = exportBackup(owner, rows, owner === 'guest' ? [] : receipts.filter(entry =>
          !entry.cloudAcknowledged && entry.result?.status === 'saved').map(entry => entry.result.record));
        const recovery = receipts.find(entry => entry.opId === RESTORE);
        const conflicts = receipts.find(entry => entry.opId === CONFLICTS)?.conflicts || [];
        finish({backup, excluded: rows.length - backup.records.length,
          recovery: recovery && { id: recovery.restoreId ?? null, count: recovery.additions.length, conflicts: recovery.conflicts.length },
          conflicts: [...conflicts, ...(recovery?.conflicts || [])]});
      }));
    },
    previewRestore(input) {
      return run(['records'], 'readonly', (tx, finish) => {
        const request = tx.objectStore('records').index('owner').getAll(owner);
        request.onsuccess = () => {
          try {
            const plan = planRestore(input, owner, request.result);
            finish({counts: plan.counts, baseline: deviceFingerprint(request.result, owner)});
          } catch (error) { finish({error: error.message}); }
        };
      });
    },
    commitRestore(input, baseline) {
      return run(['records','pending'], 'readwrite', (tx, finish) => {
        backupState(tx, (rows, receipts) => {
          if (receipts.some(entry => entry.opId === RESTORE)) { finish('recovery'); return; }
          if (deviceFingerprint(rows, owner) !== baseline) { finish('changed'); return; }
          let plan;
          try { plan = planRestore(input, owner, rows); } catch { finish('invalid'); return; }
          const operationIds = new Set(receipts.map(entry => entry.opId));
          if (plan.counts.rejected || plan.pending.some(row => operationIds.has(row.opId))) {
            finish('invalid'); return;
          }
          if (!plan.additions.length && !plan.conflicts.length) { finish('unchanged'); return; }
          const records = tx.objectStore('records');
          for (const row of plan.additions) records.add(row);
          tx.objectStore('pending').add({owner, opId: RESTORE, restoreId: crypto.randomUUID(), before: rows,
            additions: plan.additions, pending: plan.pending, conflicts: plan.conflicts});
          finish('committed');
        });
      });
    },
    verifyRestore,
    cloudPending() {
      return run(['pending'], 'readonly', (tx, finish) => cloudReceipts(tx, entries =>
        finish(entries.map(entry => entry.result.record))));
    },
    acknowledgeCloud(opId) {
      return run(['pending'], 'readwrite', (tx, finish) => {
        const store = tx.objectStore('pending');
        const request = store.get([owner, opId]);
        request.onsuccess = () => {
          if (request.result) store.put({ ...request.result, cloudAcknowledged: true });
          finish();
        };
      });
    },
    mergeCloud(remote) {
      return run(['records', 'pending'], 'readwrite', (tx, finish) => {
        const records = tx.objectStore('records');
        restoreCheck(tx, staged => cloudReceipts(tx, entries => {
          const dirty = new Set([...entries.map(entry => entry.result.record.id), ...(staged?.additions || []).map(row => row.id)]);
          let changed = 0;
          for (const row of remote) {
            if (!valid(row) || dirty.has(row.id)) continue;
            const request = records.get([owner, row.id]);
            request.onsuccess = () => {
              const before = request.result;
              if (!before || before.kind === row.kind && before.revision < row.revision) {
                records.put(row);
                changed++;
                finish(changed);
              }
            };
          }
          finish(changed);
        }));
      });
    },
    reconcileCloud,
    get(id) {
      if (!isLearningUser(id)) throw new TypeError('Invalid learning ID');
      return run(['records'], 'readonly', (tx, finish) => {
        const get = tx.objectStore('records').get([owner, id]);
        get.onsuccess = () => finish(valid(get.result) ? get.result : undefined);
      });
    },
    list(kind) {
      return run(['records'], 'readonly', (tx, finish) => {
        const get = tx.objectStore('records').index('owner').getAll(owner);
        get.onsuccess = () => finish(get.result.filter(row => valid(row) && !row.tombstone && row.kind === kind));
      });
    },
    listKinds(kinds) {
      return run(['records'], 'readonly', (tx, finish) => {
        const get = tx.objectStore('records').index('owner').getAll(owner);
        get.onsuccess = () => {
          const groups = new Map(kinds.map(kind=>[kind,[]]));
          for (const row of get.result) {
            if (valid(row) && !row.tombstone) groups.get(row.kind)?.push(row);
          }
          finish(groups);
        };
      });
    },
    save({ id, revision, opId, kind, value }) { return mutate(id, revision, opId, kind, value, false); },
    remove({ id, revision, opId, kind }) { return mutate(id, revision, opId, kind, null, true); },
    close() { db.close(); },
  };
}
