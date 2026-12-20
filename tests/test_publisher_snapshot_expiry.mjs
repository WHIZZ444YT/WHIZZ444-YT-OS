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

for (const [route, cacheKey] of [
  ["boc", "schedule:boc:policy-rate:v1"],
  ["rba", "schedule:rba:monetary-policy-board:v1"],
]) {
  test(`${route} refresh failure preserves the original eight-hour deadline across idle gaps`, async t => {
    const start = Date.now();
    t.mock.timers.enable({ apis: ["Date"], now: start });
    const upstream = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 503 }));
    let cached = fixture(hour);
    const retrieved = cached.retrieved_at;
    let expires = start + 7 * hour;
    const kv = {
      async get(name) {
        assert.equal(name, cacheKey);
        return Date.now() < expires ? cached : null;
      },
      async put(name, value, options) {
        assert.equal(name, cacheKey);
        cached = JSON.parse(value);
        expires = Date.now() + options.expirationTtl * 1000;
      },
    };
    const request = () => worker.fetch(new Request(endpoint + "/" + route), { SNAPSHOTS: kv }, {});
    const first = await request();
    assert.equal(first.status, 200);
    assert.equal(first.headers.get("retry-after"), "300");
    const attempts = upstream.mock.callCount();
    assert.ok(attempts > 0);
    assert.equal((await (await request()).json()).status, "stale");
    assert.equal(upstream.mock.callCount(), attempts);

    t.mock.timers.setTime(start + 2 * hour);
    const later = await request();
    assert.equal(later.status, 200);
    assert.equal(later.headers.get("cache-control"), "no-store");
    const body = await later.json();
    assert.equal(body.status, "stale");
    assert.equal(body.retrieved_at, retrieved);
    assert.equal(body.events[0].event_id, "retained");
    assert.equal(expires, start + 7 * hour);

    t.mock.timers.setTime(expires);
    const expired = await request();
    assert.equal(expired.status, 502);
    assert.deepEqual((await expired.json()).events, []);
  });
}
