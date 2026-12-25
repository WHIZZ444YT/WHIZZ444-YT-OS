import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../cloudflare/src/index.js';

const request = new Request('https://worker.example/api/v1/macro?refresh=1');
for (const status of [429, 502, 200]) {
  test('BLS manual refresh preserves monthly history on provider status ' + status, async t => {
    const previous = {status:'fresh', retrievedAt:new Date().toISOString(), series:[{id:'old', observations:[{year:'2026',period:'M10',value:0}]}]};
    let saved = previous, calls = 0;
    const env = {SNAPSHOTS:{
      get:async () => saved,
      delete:async () => { saved = null; },
      put:async (_, value) => { saved = JSON.parse(value); }
    }};
    t.mock.method(globalThis, 'fetch', async () => {
      calls++;
      return Response.json({status:'REQUEST_SUCCEEDED', Results:{series:[{seriesID:'CUSR0000SA0',data:[
        {year:'2026',period:'M13',value:'99'}, {year:'2026',period:'M12',value:'0'}
      ]}]}}, {status});
    });
    const response = await worker.fetch(request, env);
    assert.equal(response.status, 200);
    const result = await response.json();
    if (status === 200) {
      assert.equal(result.series[0].observations.length, 1);
      assert.equal(result.series[0].observations[0].value, 0);
      assert.equal(saved.status, 'fresh');
    } else {
      assert.equal(result.status, 'stale');
      assert.deepEqual(saved.series, previous.series);
      assert.equal(result.retrievedAt, previous.retrievedAt);
      if (status === 429) {
        await worker.fetch(request, env);
        assert.equal(calls, 1);
      }
    }
  });
}
