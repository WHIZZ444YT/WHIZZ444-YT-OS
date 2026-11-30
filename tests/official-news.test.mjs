import assert from "node:assert/strict";
import test from "node:test";
import { officialNewsSnapshot, refreshOfficialNews } from "../cloudflare/src/official-news.mjs";

const hour = 60 * 60 * 1000;
const now = Date.parse("2026-11-30T08:00:00Z");
const link = "https://www.federalreserve.gov/newsevents/pressreleases/monetary20261127a.htm";
const item = `<item><title>FOMC &amp; markets</title><link>${link}</link><pubDate>Fri, 27 Nov 2026 15:00:00 GMT</pubDate></item>`;
const feed = items => `<rss version="2.0"><channel>${items}</channel></rss>`;
const rss = body => new Response(body,{headers:{"Content-Type":"application/rss+xml",ETag:'"abc"'}});
function storage() {
  let snapshot;
  const ttls = [];
  return {
    ttls,
    async get() { return snapshot; },
    async put(_key, value, options) {
      snapshot = JSON.parse(value);
      ttls.push(options.expirationTtl);
    }
  };
}

test("scheduled RSS refresh deduplicates links and preserves retrieval age across 304", async () => {
  const kv = storage();
  await refreshOfficialNews(kv, async () => rss(feed(item + item)), now);
  const first = await officialNewsSnapshot(kv, now);
  assert.equal(first.status, "fresh");
  assert.equal(first.releases.length, 1);
  assert.equal(first.releases[0].title, "FOMC & markets");
  assert.equal(first.releases[0].url, link);
  await refreshOfficialNews(kv, async (_url, options) => {
    assert.equal(options.headers.get("If-None-Match"), '"abc"');
    return new Response(null,{status:304});
  }, now + 4 * hour);
  const stale = await officialNewsSnapshot(kv, now + 4 * hour);
  assert.equal(stale.status, "stale");
  assert.equal(stale.retrieved_at, first.retrieved_at);
  assert.deepEqual(stale.releases, first.releases);
  assert.deepEqual(kv.ttls, [86400, 72000]);
  await refreshOfficialNews(kv, () => assert.fail("Repeated conditional request"), now + 5 * hour);
  assert.deepEqual((await officialNewsSnapshot(kv, now + 24 * hour)).releases, []);
});

test("invalid RSS cannot replace the last good snapshot", async () => {
  const kv = storage();
  await refreshOfficialNews(kv, async () => rss(feed(item)), now);
  for (const bad of [feed(""), feed(item.replace("Fri, 27 Nov 2026 15:00:00 GMT","unknown")), "<!DOCTYPE rss>" + feed(item), feed("<item>")]) {
    await assert.rejects(refreshOfficialNews(kv, async () => rss(bad), now + 4 * hour));
  }
  await assert.rejects(refreshOfficialNews(kv, async () => new Response(feed(item)), now + 4 * hour), /media type/);
  assert.deepEqual(kv.ttls, [86400]);
  assert.equal((await officialNewsSnapshot(kv, now + 4 * hour)).releases.length, 1);
});
