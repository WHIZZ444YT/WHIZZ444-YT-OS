import assert from 'node:assert/strict';
import test from 'node:test';
import { parseCandlePreview } from '../assets/private-candles-worker.mjs';

const header = 'timestamp,open,high,low,close,signal,contract,expiry';
const rows = Array.from({ length: 40 }, (_, index) =>
  new Date(Date.UTC(2026, 2, 2, 14, index)).toISOString() + ',100,102,99,101,FLAT,ESH6,2026-03-20');

test('chart preview retains only visible candles with full import metadata', () => {
  const data = parseCandlePreview([header, ...rows].join('\n'), 10);
  assert.equal(data.count, 40);
  assert.equal(data.contract, 'ESH6');
  assert.equal(data.lastTimestamp, rows.at(-1).split(',')[0]);
  assert.equal(data.bars.length, 10);
  assert.deepEqual(data.bars[0], { time: Date.UTC(2026, 2, 2, 14, 30) / 1000,
    open: 100, high: 102, low: 99, close: 101 });
});

test('chart preview validates rows outside the visible candle window', () => {
  const fractional = rows[0].replace('.000Z', '.001Z');
  assert.throws(() => parseCandlePreview([header, fractional, ...rows.slice(1)].join('\n'), 10), /whole-second/);
  assert.throws(() => parseCandlePreview([header, rows[1], ...rows.slice(1)].join('\n'), 10), /duplicate or out-of-order/);
});
