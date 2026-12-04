import { openLearningRecords } from './learning-records.mjs';

const kind = 'trade-review-draft';
const newTradeDraft = '9a42a8ba-4272-46f4-88c3-2be1114f2073';

export function attachTradeDraft(form, { row, owner, active, onRestore }) {
  const id = row.id || newTradeDraft;
  const recordVersion = row.updated_at ?? null;
  const banner = form.querySelector('[data-trade-draft]');
  const fields = [...form.elements].filter(field => field.id && field.type !== 'file');
  let timer, pending, stopped = false, load;
  let queue = Promise.resolve();
  const ready = () => load ||= openLearningRecords(owner).then(async adapter => ({ adapter, current: await adapter.get(id) }));
  function enqueue(work) {
    queue = queue.then(async () => {
      if (!active()) return;
      await work(await ready());
    }).catch(() => {
      if (form.isConnected && active()) banner.textContent = 'Device draft could not be saved or restored. The cloud save is still available.';
    });
    return queue;
  }
  function flush() {
    clearTimeout(timer);
    if (!pending || stopped) return queue;
    const value = pending;
    pending = null;
    return enqueue(async state => {
      if (stopped || !active()) return;
      const result = await state.adapter.save({ id, kind, value, revision:state.current?.revision ?? 0, opId:crypto.randomUUID() });
      if (result.status !== 'saved') {
        if (form.isConnected) banner.textContent = 'This device draft changed in another tab. Your edits remain in the form.';
        return;
      }
      state.current = result.record;
      if (form.isConnected && active()) banner.textContent = 'Draft saved on this device.';
    });
  }
  form.addEventListener('input', () => {
    if (stopped) return;
    pending = { recordVersion, fields: Object.fromEntries(fields.map(field => [field.id, field.value])) };
    clearTimeout(timer);
    timer = setTimeout(flush, 400);
  });
  enqueue(({ current }) => {
    if (current?.tombstone || !current?.value?.fields || !form.isConnected || pending) return;
    if (current.value.recordVersion !== recordVersion) {
      banner.textContent = 'This device draft was based on an earlier version of the trade.';
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'mini-action';
    button.textContent = 'Restore device draft for review';
    banner.append(' ', button);
    button.addEventListener('click', () => {
      if (!active()) return;
      for (const field of fields) {
        const value = current.value.fields[field.id];
        if (typeof value === 'string' && value.length <= 5000) field.value = value;
      }
      form.dataset.unsaved = 'true';
      banner.textContent = 'Device draft restored. Review the fields before saving to your account.';
      onRestore();
    });
  });
  return {
    flush,
    async clear() {
      stopped = true;
      clearTimeout(timer);
      pending = null;
      await enqueue(async state => {
        if (!active() || !state.current || state.current.tombstone) return;
        await state.adapter.remove({ id, kind, revision:state.current.revision, opId:crypto.randomUUID() });
      });
    },
  };
}
