import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../assets/volume-open-interest.js', import.meta.url), 'utf8');

test('exchange history distinguishes fractional lots, zero, unavailable and expired observations', async () => {
  const fields = new Map();
  const getElementById = id => {
    if (!fields.has(id)) fields.set(id, { value: '', addEventListener() {} });
    return fields.get(id);
  };
  const volume = [0.25, '0.0000001', 0, null, false, '', 77].map((value, index) => ({
    observation_type: 'daily_volume', volume_unit: 'lots', volume: value,
    observed_at: '2026-11-0' + (index + 1),
    public_display_valid_until: value === 77 ? '2000-01-01T00:00:00Z' : '2099-01-01T00:00:00Z',
  }));
  const fetch = async url => {
    const type = new URL(url).searchParams.get('type');
    const observations = type === 'daily_volume' ? volume : type === 'open_interest'
      ? [{ observation_type: type, open_interest: 0, public_display_valid_until: '2099-01-01T00:00:00Z' }] : [];
    return { ok: true, json: async () => ({ status: 'fresh', observations }) };
  };
  vm.runInNewContext(source, {
    window: { FINANCE_OS_CONFIG: { apiBase: 'https://fixture.invalid' } },
    document: { getElementById }, fetch, URL, URLSearchParams, AbortSignal, clearTimeout, setTimeout() {},
  });
  await new Promise(resolve => setImmediate(resolve));
  const table = getElementById('exchangeObservationRows').innerHTML;
  assert.match(table, /<td>0\.25 lots<\/td>/);
  assert.match(table, /<td>0\.0000001 lots<\/td>/);
  assert.equal(table.match(/<td>0 lots<\/td>/g)?.length, 1);
  assert.equal(table.match(/<td>0 contracts<\/td>/g)?.length, 1);
  assert.doesNotMatch(table, /77 lots/);
});
