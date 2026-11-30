import test from "node:test";
import assert from "node:assert/strict";
import worker from "../cloudflare/src/index.js";

const key = "schedule:bls:ics:v1";
const endpoint = "https://edge.example/api/v1/events";
const hour = 60 * 60 * 1000;
const fixture = (age, retry = false) => ({
  status:"fresh",
  retrieved_at:new Date(Date.now()-age).toISOString(),
  events:[{event_id:"retained"}],
  ...(retry ? {retry_at:new Date(Date.now()+300_000).toISOString()} : {})
});

function storage(previous) {
  const writes = [];
  return {
    writes,
    async get(name) { assert.equal(name,key); return previous; },
    async put(name,value,options) { writes.push({name,value:JSON.parse(value),...options}); }
  };
}

test("BLS schedule honors freshness, cooldown and expiry through its public route", async t => {
  const upstream = t.mock.method(globalThis,"fetch",async () => new Response(null,{status:503}));
  const request = kv => worker.fetch(new Request(endpoint),{SNAPSHOTS:kv},{});

  const fresh = await request(storage(fixture(10_000)));
  assert.equal(fresh.status,200);
  assert.match(fresh.headers.get("cache-control"),/^public/);
  assert.equal(upstream.mock.callCount(),0);

  const kv = storage(fixture(7.75*hour));
  const stale = await request(kv);
  assert.equal(stale.status,200);
  assert.equal(stale.headers.get("cache-control"),"no-store");
  assert.equal((await stale.json()).events[0].event_id,"retained");
  assert.equal(kv.writes.length,1);
  assert.ok(kv.writes[0].expirationTtl >= 890 && kv.writes[0].expirationTtl <= 900);
  assert.equal(kv.writes[0].value.status,"stale");

  const expired = await request(storage(fixture(8.1*hour,true)));
  assert.equal(expired.status,502);
  assert.equal(expired.headers.get("cache-control"),"no-store");
  assert.ok(Number(expired.headers.get("retry-after")) > 0);
  assert.deepEqual((await expired.json()).events,[]);
  assert.equal(upstream.mock.callCount(),1);
});
