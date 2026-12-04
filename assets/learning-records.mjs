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
      const receipt = pending.get([owner, opId]);
      receipt.onsuccess = () => {
        if (receipt.result) { finish(receipt.result.result); return; }
        const lookup = records.get([owner, id]);
        lookup.onsuccess = () => {
          const current = lookup.result;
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

  return {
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
        cloudReceipts(tx, entries => {
          const dirty = new Set(entries.map(entry => entry.result.record.id));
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
        });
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
