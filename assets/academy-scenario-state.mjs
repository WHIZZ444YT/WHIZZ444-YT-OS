export const SCENARIO_KIND = 'scenario-attempt';
export const FIELDS = {
  concept: ['Liquidity sweep', 'Structure shift', 'Displacement', 'Fair value gap', 'Failed setup', 'Event risk'],
  bias: ['Neutral', 'Bullish', 'Bearish'],
  confirmation: ['Closed displacement', 'Retracement holds', 'Ranges normalize'],
  invalidation: ['Beyond the sweep extreme', 'Reclaim of broken structure', 'Close through the gap', 'Volatility remains elevated'],
  decision: ['Wait', 'No trade', 'Proceed hypothetically'],
};
const date = input => typeof input === 'string' && Number.isFinite(Date.parse(input));
const note = input => typeof input === 'string' && input.trim().length > 0 && input.length <= 1200;

export function newScenarioAttempt(scenario, attemptId) {
  return { attemptId, scenarioId: scenario.id, scenarioVersion: scenario.version, responses: [], skippedAt: null, outcome: null };
}

export function scenarioView(scenario, attempt) {
  const index = attempt.responses.length;
  const source = attempt.skippedAt ? null : scenario.stages[index];
  const stage = source ? { id: source.id, name: source.name, context: source.context,
    competing: source.competing, boundary: source.boundary } : null;
  const observations = scenario.stages.slice(0, index + 1)
    .map(({ observation }) => observation);
  const boundary = stage?.boundary ?? (attempt.skippedAt ? scenario.stages[index]?.boundary : scenario.bars.length);
  const bars = scenario.bars.slice(0, boundary);
  return { stage, observations, bars, debrief: !stage && !attempt.skippedAt ? scenario.debrief : null };
}

export function recordResponse(scenario, attempt, form, at) {
  const view = scenarioView(scenario, attempt);
  if (!view.stage || !date(at)) throw new Error('This attempt has no open decision stage.');
  const picks = Object.fromEntries(Object.entries(FIELDS).map(([key, options]) => {
    if (!options.includes(form[key])) throw new Error('Complete each decision field.');
    return [key, form[key]];
  }));
  const cited = view.observations.find(observation => observation.id === form.evidenceId);
  if (!cited || !note(form.rationale)) throw new Error('Choose visible evidence and explain your rationale in up to 1,200 characters.');
  const response = { ...picks, stageId: view.stage.id, visibleBoundary: view.bars.at(-1).time,
    evidenceId: cited.id, evidence: cited.text, rationale: form.rationale.trim(), at };
  return { ...attempt, responses: [...attempt.responses, response] };
}

export function reviewScenario(scenario, attempt) {
  if (attempt.skippedAt || attempt.responses.length !== scenario.stages.length) return null;
  return attempt.responses.map((response, index) => {
    const stage = scenario.stages[index];
    const rubric = { ...stage.rubric, evidenceId: stage.observation.id };
    return { name: stage.name, matches: Object.entries(rubric).filter(([key, expected]) => response[key] === expected).length,
      total: Object.keys(rubric).length, rubric };
  });
}

export function finishScenario(scenario, attempt, text, at) {
  if (!reviewScenario(scenario, attempt) || attempt.outcome || !note(text) || !date(at)) {
    throw new Error('Record a learning outcome in up to 1,200 characters.');
  }
  return { ...attempt, outcome: { text: text.trim(), at } };
}

export function skipScenario(scenario, attempt, at) {
  if (!scenarioView(scenario, attempt).stage || !date(at)) throw new Error('There is no open stage to skip.');
  return { ...attempt, skippedAt: at, outcome: null };
}

export function validScenarioRow(scenario, row) {
  const value = row?.value;
  if (!value || row.id !== value.attemptId || value.scenarioId !== scenario.id ||
    value.scenarioVersion !== scenario.version || !Array.isArray(value.responses) ||
    value.responses.length > scenario.stages.length) return false;
  try {
    let current = newScenarioAttempt(scenario, row.id);
    for (const response of value.responses) {
      current = recordResponse(scenario, current, response, response.at);
      const rebuilt = current.responses.at(-1);
      if (Object.entries(rebuilt).some(([key, expected]) => response[key] !== expected)) return false;
    }
    if (value.skippedAt) current = skipScenario(scenario, current, value.skippedAt);
    if (value.outcome) finishScenario(scenario, current, value.outcome.text, value.outcome.at);
    return true;
  } catch { return false; }
}

export function scenarioMutation(attempt, revision, opId) {
  return { kind: SCENARIO_KIND, id: attempt.attemptId, revision, opId, value: attempt };
}

export function scenarioPracticeEvents(catalog, rows) {
  const cases = new Map(catalog.map(scenario => [scenario.id, scenario]));
  return rows.flatMap(row => {
    const scenario = cases.get(row.value?.scenarioId);
    if (!scenario || !validScenarioRow(scenario, row)) return [];
    return row.value.responses.map(({ at }) => ({ id: row.id, at, title: scenario.title,
      href: '/academy/practice/scenarios/?case=' + encodeURIComponent(scenario.id) }));
  });
}
