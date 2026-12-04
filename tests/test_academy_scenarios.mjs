import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SCENARIO_CASES } from '../assets/academy-scenario-cases.mjs';
import { finishScenario, newScenarioAttempt, recordResponse, reviewScenario,
  scenarioMutation, scenarioPracticeEvents, scenarioView, skipScenario, validScenarioRow } from '../assets/academy-scenario-state.mjs';

const at = '2026-12-03T14:00:00Z';
const answer = (stage, overrides = {}) => ({ ...stage.rubric, evidenceId: stage.observation.id,
  rationale: 'The closed candles justify this process decision.', ...overrides });

test('scenario activity uses saved decisions and excludes empty or invalid attempts', () => {
  const [scenario] = SCENARIO_CASES;
  const blank = newScenarioAttempt(scenario, 'blank');
  const attempt = newScenarioAttempt(scenario, 'attempt');
  const saved = recordResponse(scenario, attempt, answer(scenario.stages[0]), at);
  const events = scenarioPracticeEvents(SCENARIO_CASES, [
    { id: 'blank', value: skipScenario(scenario, blank, at) },
    { id: 'attempt', value: saved },
    { id: 'wrong-id', value: saved },
  ]);
  assert.deepEqual(events, [{ id: 'attempt', at, title: scenario.title,
    href: '/academy/practice/scenarios/?case=' + scenario.id }]);
});

test('each scenario reveals only the committed prefix and rehydrates deterministically', () => {
  assert.deepEqual(SCENARIO_CASES.map(item => item.symbol), ['NQ', 'ES', 'GC', 'CL']);
  for (const scenario of SCENARIO_CASES) {
    let attempt = newScenarioAttempt(scenario, 'attempt');
    for (const [index, stage] of scenario.stages.entries()) {
      const prior = scenarioView(scenario, attempt);
      assert.equal(prior.bars.length, 4 + 2 * index);
      assert.equal(prior.observations.length, index + 1);
      assert.equal(prior.debrief, null);
      if (index < 2) {
        const future = scenario.stages[index + 1].observation;
        assert.ok(!JSON.stringify(prior).includes(future.text));
        assert.throws(() => recordResponse(scenario, attempt, answer(stage, { evidenceId: future.id }), at), /visible evidence/);
      }
      const next = recordResponse(scenario, attempt, answer(stage), at);
      assert.equal(next.responses.at(-1).visibleBoundary, prior.bars.at(-1).time);
      assert.deepEqual(scenarioView(scenario, attempt), prior);
      const mutation = scenarioMutation(next, index, 'same-operation');
      const restored = JSON.parse(JSON.stringify(mutation));
      assert.equal(validScenarioRow(scenario, restored), true);
      attempt = restored.value;
    }
    assert.equal(scenarioView(scenario, attempt).bars.length, 10);
    assert.ok(scenarioView(scenario, attempt).debrief);
    assert.ok(reviewScenario(scenario, attempt).every(row => row.matches === row.total));
    assert.equal(finishScenario(scenario, attempt, 'Wait for confirmation.', at).outcome.text, 'Wait for confirmation.');
  }
});

test('skip leaves the case boundary intact and records no rubric score or debrief', () => {
  const [scenario] = SCENARIO_CASES;
  const first = newScenarioAttempt(scenario, 'attempt');
  const next = recordResponse(scenario, first, answer(scenario.stages[0]), at);
  const skipped = skipScenario(scenario, next, at);
  assert.equal(scenarioView(scenario, skipped).bars.length, 6);
  assert.equal(scenarioView(scenario, skipped).observations.length, 2);
  assert.equal(scenarioView(scenario, skipped).debrief, null);
  assert.equal(reviewScenario(scenario, skipped), null);
  assert.equal(validScenarioRow(scenario, { id: 'attempt', value: skipped }), true);
  const corrupted = structuredClone(skipped);
  corrupted.responses[0].visibleBoundary += 300;
  assert.equal(validScenarioRow(scenario, { id: 'attempt', value: corrupted }), false);
});
