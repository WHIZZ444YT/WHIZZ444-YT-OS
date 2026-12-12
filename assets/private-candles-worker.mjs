import { parseSignalCsv } from './strategy-backtest-engine.mjs';

export function parseCandlePreview(text, limit) {
  const { bars, quality } = parseSignalCsv(text);
  if (bars.some(row => row.epoch % 1000 !== 0)) {
    throw new Error('Use timestamps with whole-second precision.');
  }
  return {
    contract: quality.contract,
    count: quality.rows,
    lastTimestamp: quality.lastTimestamp,
    bars: bars.slice(-limit).map(({ epoch, open, high, low, close }) =>
      ({ time: epoch / 1000, open, high, low, close })),
  };
}

if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope) {
  globalThis.onmessage = async ({ data: { file, limit } }) => {
    try { globalThis.postMessage({ result: parseCandlePreview(await file.text(), limit) }); }
    catch (error) { globalThis.postMessage({ error: error.message || 'Unable to preview this CSV.' }); }
  };
}
