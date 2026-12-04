import test from 'node:test';
import assert from 'node:assert/strict';
import { matchesJournalFilters, summarizeTrades, tradeClass, tradeOutcome, utcReviewWindow } from '../assets/trade-journal-model.mjs';

const makeTrade = (exit, overrides = {}) => ({
  id: 'test', side: 'long', entry_price: '100.00', exit_price: exit, quantity: 1, tick_size: '.25',
  closed_at: '2026-11-30T12:00:00Z', market_id: 'MNQZ6', session_name: 'NY AM', model_id: 'sweep',
  evidence: { journalReview: { version: 1, classification: 'actual', currency: 'USD', tickValue: '12.50',
    fees: '0', slippageMode: 'in-fills', slippage: '30', plannedRisk: '50', ...overrides } },
});

test('realized outcome uses integer ticks and counts slippage only once', () => {
  assert.deepEqual(tradeOutcome(makeTrade('102')), { gross: 100, net: 100, r: 2 });
  assert.deepEqual(tradeOutcome(makeTrade('102', { fees:'5.5', slippageMode:'modeled', slippage:'2.5' })),
    { gross: 100, net: 92, r: 1.84 });
  assert.deepEqual(tradeOutcome({ ...makeTrade('98'), side:'short' }), { gross:100, net:100, r:2 });
  assert.deepEqual(tradeOutcome({ ...makeTrade(0.006501, {tickValue:'6.25'}), entry_price:0.0065, tick_size:5e-7 }),
    { gross:12.5, net:12.5, r:0.25 });
  assert.equal(tradeOutcome(makeTrade('100.1')).net, null);
  assert.deepEqual(tradeOutcome(makeTrade('102', { fees:null })), { gross:100, net:null, r:null });
  assert.equal(tradeOutcome(makeTrade('102', { slippageMode:'unknown' })).net, null);
  assert.equal(tradeOutcome(makeTrade('102', { plannedRisk:'0' })).r, null);
});

test('closed trade metrics include breakevens, exclude unknown net and tie-break drawdown by ID', () => {
  const rows = [
    { ...makeTrade('99', { mistake:'Late entry' }), id:'b', rule_adherence:false },
    { ...makeTrade('102'), id:'a', rule_adherence:true },
    { ...makeTrade('100'), id:'c' },
    { ...makeTrade('104', { fees:null }), id:'d', rule_adherence:true },
    { ...makeTrade(null), id:'e', closed_at:null },
  ];
  assert.deepEqual(summarizeTrades(rows), { eligible:3, excluded:1, open:1, rCount:3,evaluated:3,
    net:50,drawdown:50,winRate:1/3,averageWin:100,averageLoss:-50,profitFactor:2,expectancy:50/3,
    averageR:1/3,adherence:2/3,mistakes:[['Late entry',1]] });
  assert.equal(summarizeTrades([]).net,null);
  assert.equal(summarizeTrades(rows.slice(1,2)).profitFactor,null);
});

test('filters separate trade classification, currency and UTC review dates', () => {
  const row = makeTrade('102', { classification:'simulated', currency:'EUR' });
  assert.equal(matchesJournalFilters(row, {classification:'actual'}),false);
  assert.equal(matchesJournalFilters(row, {currency:'USD'}),false);
  assert.equal(matchesJournalFilters(row, {classification:'simulated',currency:'EUR',from:'2026-11-30',to:'2026-11-30',
    model:'sweep',session:'NY AM',market:'MNQZ6',instrument:'MNQ'}),true);
  assert.equal(matchesJournalFilters({...row, market_id:'MNQH27'}, {instrument:'MNQ'}),true);
  assert.equal(matchesJournalFilters({...row, market_id:'MNQH27'}, {market:'MNQZ6'}),false);
  assert.equal(tradeClass({ source_backtest_id:'legacy', net_pnl:'4' }),'hypothetical');
  assert.equal(tradeClass({ net_pnl:'4' }),'unclassified');
  assert.equal(tradeOutcome({ closed_at:row.closed_at, fees:null, net_pnl:'4' }).net,null);
  assert.deepEqual(utcReviewWindow('week',new Date('2026-12-02T03:00:00Z')), {from:'2026-11-30',to:'2026-12-06'});
  assert.deepEqual(utcReviewWindow('month',new Date('2026-12-02T03:00:00Z')), {from:'2026-12-01',to:'2026-12-31'});
});
