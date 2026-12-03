import { SCENARIO_CASES } from './academy-scenario-cases.mjs';
import { validScenarioRow } from './academy-scenario-state.mjs';
import { parseMoneyMicros } from './futures-risk-engine.mjs';

const classroomContracts = { NQ: 'NQH26', ES: 'ESH26', GC: 'GCJ26', CL: 'CLH26' };
const sampleExpiry = '2026-03-02';
const sampleDate = '2026-01-14';

export function studyReference(row) {
  const scenario = SCENARIO_CASES.find(item => item.id === row?.value?.scenarioId);
  if (!scenario || !validScenarioRow(scenario, row) || !row.value.outcome) return null;
  return { scenario, attemptId: row.id, id: scenario.id, version: scenario.version };
}

export function studyUrl(tool, caseId, attemptId) {
  const query = new URLSearchParams({ case: caseId, attempt: attemptId });
  return '/' + tool + '/?' + query + '#academy-tool-study';
}

export function studyInputs(reference, market) {
  if (market?.id !== reference.scenario.symbol.toLowerCase()) throw new Error('The matching contract profile is unavailable.');
  const tick = parseMoneyMicros(market.tickSize, { label: 'Tick size' });
  const tickValue = parseMoneyMicros(market.tickValue, { label: 'Tick value' });
  if (tick <= 0n || tickValue <= 0n) throw new Error('Tick size and tick value must be positive.');
  const stage = reference.scenario.stages.at(-1);
  const bar = reference.scenario.bars[stage.boundary - 1];
  const range = parseMoneyMicros(bar.high) - parseMoneyMicros(bar.low);
  const stop = Number(range / tick);
  if (range % tick || !Number.isSafeInteger(stop) || stop < 1) throw new Error('The synthetic case is off the reference tick grid.');
  return { balance: '10000', riskPercent: '1', tickSize: String(market.tickSize),
    tickValue: String(market.tickValue), stopTicks: String(stop), targetTicks: String(stop * 2),
    targetRR: '2', maxContracts: '2', costSource: 'Classroom cost assumption', costAsOf: sampleDate,
    commissionPerContract: '4', commissionPerSide: '2', spreadTicks: '0', slippageTicks: '2',
    exactContract: classroomContracts[reference.scenario.symbol], expiry: sampleExpiry };
}

export function studyCsv(reference, profile) {
  const { bars } = reference.scenario;
  if (bars.some((bar, i) => i > 0 && bar.time - bars[i - 1].time !== 300)) throw new Error('Unexpected fixture interval.');
  const header = 'timestamp,open,high,low,close,signal,contract,expiry';
  const rows = Array.from({ length: bars.length * 4 }, (_, index) => {
    const bar = bars[index % bars.length];
    const previous = index ? bars[(index - 1) % bars.length] : null;
    const signal = previous && bar.close > previous.high ? 'LONG' : previous && bar.close < previous.low ? 'SHORT' : 'FLAT';
    return [new Date((bars[0].time + index * 300) * 1000).toISOString(), bar.open, bar.high, bar.low, bar.close,
      signal, profile.exactContract, profile.expiry].join(',');
  });
  return [header, ...rows].join('\n');
}
