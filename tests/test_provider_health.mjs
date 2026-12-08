import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const window = {};
vm.runInNewContext(readFileSync(new URL('../assets/provider-presentation.js', import.meta.url), 'utf8'), { window });
const { healthState } = window.FinanceProviderPresentation;

test('provider health keeps snapshot freshness and attempt outcome independent', () => {
  const lastSuccessAt = '2026-11-24T00:00:00Z';
  const lastAttemptAt = '2026-11-26T00:00:00Z';
  const expired = healthState({ status: 'fresh', lastSuccessAt, lastAttemptAt }, {
    ttlSeconds: 3600, now: Date.parse(lastAttemptAt)
  });
  assert.equal(expired.status, 'stale');
  assert.equal(expired.outcome, 'Succeeded');
  const stale = healthState({ status: 'stale', lastAttemptAt, lastSuccessAt, lastError: 'internal detail' });
  assert.equal(stale.successAt, lastSuccessAt);
  assert.equal(stale.outcome, 'Request failed');
  assert.equal(stale.freshness, 'stale');
  assert.equal(healthState({ status: 'fresh', eventCount: 0 }).freshness, 'empty');
  assert.equal(healthState({ status: 'fresh', eventCount: 1, lastSuccessAt }).freshness, 'fresh');
});

test('a claimed snapshot needs a successful fetch timestamp to verify freshness', () => {
  const now = Date.parse('2026-12-08T10:00:00Z');
  for (const retrievedAt of [undefined, 'invalid', '2026-12-08', '2026-12-08T10:00:01Z']) {
    for (const status of ['fresh', 'partial']) {
      const state = healthState({ status, retrievedAt, dataAsOf: '2026-12-07' }, { now, ttlSeconds: 3600 });
      assert.equal(state.freshness, 'unknown');
      assert.equal(state.asOf, '2026-12-07');
    }
  }
});

test('expiry uses each snapshot fetch clock and preserves the publisher date', () => {
  const value = { status: 'fresh', dataAsOf: '2026-12-07', retrievedAt: '2026-12-08T09:00:00Z' };
  const boundary = Date.parse('2026-12-08T10:00:00Z');
  assert.equal(healthState(value, { now: boundary - 1, ttlSeconds: 3600 }).freshness, 'fresh');
  const expired = healthState(value, { now: boundary, ttlSeconds: 3600 });
  assert.equal(expired.freshness, 'stale');
  assert.equal(expired.asOf, value.dataAsOf);
  assert.equal(healthState({ ...value, retrievedAt: '2026-12-08T09:05:00Z' }, {
    now: boundary, ttlSeconds: 3600
  }).freshness, 'fresh');
});
test('public access, blocked status and configuration do not imply a successful snapshot', () => {
  const onDemand = healthState({ status: 'available-on-demand' });
  assert.equal(onDemand.successAt, null);
  assert.equal(onDemand.freshness, 'unknown');
  assert.equal(onDemand.attemptAt, null);
  const blocked = healthState({ status: 'not-configured' }, { decision: 'entitlement-missing' });
  assert.equal(blocked.authorization, 'Public display entitlement missing');
  assert.equal(blocked.configuration, 'Not configured');
  assert.equal(healthState({ status: 'rate-limited' }).status, 'limited');
  assert.equal(healthState({ status: 'blocked' }).status, 'blocked');
  assert.equal(healthState({ status: 'unauthorized' }).status, 'denied');
  assert.equal(healthState({ status: 'unexpected payload' }).status, 'unknown');
});
