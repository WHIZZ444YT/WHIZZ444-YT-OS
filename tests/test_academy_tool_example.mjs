import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { SCENARIO_CASES } from '../assets/academy-scenario-cases.mjs';
import { finishScenario, newScenarioAttempt, recordResponse } from '../assets/academy-scenario-state.mjs';
import { studyCsv, studyInputs, studyReference } from '../assets/academy-tool-example.mjs';
import { calculateFuturesPosition } from '../assets/futures-risk-engine.mjs';
import { labRisk } from '../assets/ict-practice-state.mjs';
import { runExperiment } from '../assets/strategy-backtest-engine.mjs';

const markets = JSON.parse(readFileSync(new URL('../ict-futures/data/market-universe.json', import.meta.url))).markets;
const now = '2026-01-14T14:00:00Z';

function completed(scenario) {
  let attempt = newScenarioAttempt(scenario, 'study');
  for (const stage of scenario.stages) attempt = recordResponse(scenario, attempt,
    { ...stage.rubric, evidenceId: stage.observation.id, rationale: 'Compare observed bars.' }, now);
  assert.equal(studyReference({ id: 'study', value: attempt }), null);
  return studyReference({ id: 'study', value: finishScenario(scenario, attempt, 'Review risk boundaries.', now) });
}

test('case presets preserve sizing parity with the existing practice engine', () => {
  for (const scenario of SCENARIO_CASES) {
    const market = markets.find(item => item.id === scenario.symbol.toLowerCase());
    const input = studyInputs(completed(scenario), market);
    const entry = market.tickSize * 2000;
    const risk = labRisk({ entry: String(entry), stop: (entry - market.tickSize * Number(input.stopTicks)).toFixed(6),
      side: 'Long', budget: '100', remaining: '', fees: input.commissionPerContract,
      spread: input.spreadTicks, slip: input.slippageTicks, max: input.maxContracts }, market);
    const app = calculateFuturesPosition({ ...input, targetTicks: input.stopTicks, dailyLossRemaining: '', drawdownRemaining: '' });
    for (const field of ['quantity', 'effectiveBudgetMicros', 'allInRiskPerContractMicros', 'totalRiskMicros',
      'grossTargetMicros', 'estimatedNetTargetMicros', 'netRewardRisk']) assert.equal(app[field], risk[field], field);
    // Normalize the capital and allowance conventions used by Lab 15 for exact engine parity.
    assert.deepEqual(calculateFuturesPosition({ ...input, balance: '100', riskPercent: '100',
      targetTicks: input.stopTicks, dailyLossRemaining: '100', drawdownRemaining: '' }), risk);
    assert.throws(() => calculateFuturesPosition({ ...input, stopTicks: '0', dailyLossRemaining: '', drawdownRemaining: '' }));
  }
});

test('generated cases run through the normal Strategy Lab engine with rights and provenance', async () => {
  for (const scenario of SCENARIO_CASES) {
    const reference = completed(scenario);
    const input = studyInputs(reference, markets.find(item => item.id === scenario.symbol.toLowerCase()));
    const csv = studyCsv(reference, input);
    const config = { ...input, startingCapital: input.balance, marketSymbol: input.exactContract,
      trainPercent: 60, validationPercent: 20, maxBarsInTrade: 4, timeframe: '5m', timezone: 'UTC',
      dataSource: 'Synthetic Academy fixture', datasetId: scenario.id + '-v1-repeated-fixture',
      downloadDate: input.costAsOf, sessionCalendar: 'Synthetic UTC grid',
      rights: { research: true, reference: scenario.id, persist: false, export: false } };
    await assert.rejects(runExperiment(csv, { ...config, rights: { ...config.rights, research: false } }, 'study.csv'), /permission/);
    const first = await runExperiment(csv, config, 'study.csv');
    const second = await runExperiment(csv, config, 'study.csv');
    assert.equal(first.manifest.runFingerprint, second.manifest.runFingerprint);
    assert.deepEqual(first.splits, second.splits);
    assert.equal(first.manifest.dataset.rows, 40);
  }
});
