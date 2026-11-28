# Data architecture and caching

Defines the proposed cache, schema and ingestion approach.

[Documentation index](README.md)

## Contracts and cadence

**Request flow:** publisher adapter → bounded verification/normalization → eligible KV last-good snapshot → existing Worker public GET → current page. Persist approved historical observations, provider grants and private user data in Supabase when the feature needs relational queries, history or row ownership. Keep proposed additions under existing gateway and schema conventions.

| Contract | Proposed behavior |
|---|---|
| Snapshot | providerId, datasetId, schemaVersion, sourceUrl, sourceTimestamp (nullable), receivedAt UTC, publishedAt UTC (nullable), dataAsOf, expiresAt, unit, field provenance, delaySeconds (nullable), status, attribution and normalized rows. |
| Calendar | publisherId, eventId, title, scheduledUtc or dateOnly, originalTimezone, revision, sourceUrl, null optional actual/forecast/previous/impact with independent provenance if supplied. |
| Candles | venue, product, instrumentId, contractMonth where applicable, startAt, interval, OHLC, base/quote volume as supplied, complete flag, adjustment and source provenance. Store no market ticks by default. |
| entitlement | provider, venue, dataset, display mode, audience/geography, allowed fetch/display/cache/persist/export, attribution, evidence and expiry. Recheck on reads before returning cached or persisted licensed content. |
| Company facts | CIK, taxonomy, concept, unit, period start/end, accession, form, filedAt and value. Track revisions without overwriting point-in-time input. |
| Normalization safety | Validate types, UTC and venue clocks; finite values and realistic OHLC invariants; bounded rows and response sizes; exact allowlists; sanitize source links and display text; timeout, rate-limit handling, bounded backoff/jitter and last-known-good fallback. |

Reuse current KV keys such as snapshot:gdelt:news:v1, provider:gdelt:state:v1, schedule:bls:ics:v1, news:official:fed-monetary:v1 and the scheduled dispatch keys. Proposed additions use snapshot:sec:filings:v1, snapshot:youtube:channel:<id>:v1 and snapshot:crypto:<venue>:markets:v1 if the rights grant permits storage. No cache read bypasses entitlement expiration. Reuse existing ingestion_runs, source_registry and futures_market_observations plus approved history tables and private workspace tables. Confirm all pending production migrations before extending schema.

**Schedule defaults.** Continue 30-minute dispatcher and run eligible jobs only. Respect existing economic defaults of 6h for BEA/EIA/FRED/ECB, 12h for Treasury and 24h World Bank unless publisher release windows justify shorter checks. Fed RSS current refresh target 4h and max age 24h. Refresh CFTC near publisher-indicated releases and tolerate holidays; use position date freshness appropriate to cadence. For SEC official filings, begin with hourly bounded issuer list checks and daily facts refresh. Begin YouTube channel discovery once daily, with approvals before publishing. For crypto approved browser WS, lazy connect only on visible view, one deduplicated connection per venue/tab, unsubscribe on navigation, exponential backoff, sequence/resync checks and prominent disconnected state. Use REST bootstrap, with a slow snapshot fallback that is clearly timestamped. Don’t persist every update. Locking that requires global atomicity must use an appropriate store and measured budget.

## Illustrative API envelope

This is a **proposed** normalized snapshot example. Existing COT responses retain their own fields during compatibility migration.

```json
{
  "providerId": "cftc",
  "datasetId": "gpe5-46if",
  "schemaVersion": 1,
  "sourceUrl": "https://publicreporting.cftc.gov/Commitments-of-Traders/TFF-Futures-Only/gpe5-46if",
  "dataAsOf": null,
  "sourceTimestamp": null,
  "receivedAt": null,
  "publishedAt": null,
  "expiresAt": null,
  "unit": "contracts",
  "delaySeconds": null,
  "status": "unavailable",
  "rows": []
}
```

Use UTC internally, preserve publisher timezones and date-only semantics, and expose IST or chosen local time on display.

## Adapter and cache implementation checklist

1. Define an allowlisted provider + dataset + variant key and query bounds. Implement fetch → parse → validate → normalize. Keep provider transport data separate from UI state and preserve nulls/units.
2. Return existing response shape for existing handlers. New endpoints can use the example envelope above with optional details for retryAt and error code. Use typed states fresh, stale, partial, unavailable, not-configured, delayed, rate-limited or reference-only according to the existing route contract. Distinguish observedAt/effective date, publishedAt and receivedAt. Never substitute receivedAt for publication.
3. Save normalized last-good and health state through SNAPSHOTS with scoped keys. Preserve a valid older value during an outage only within declared age and permissions. Set public HTTP cache headers appropriate to each dataset. Private routes and responses with privileged context use no shared cache. Do not rely on KV for strict concurrency.
4. Keep cron bounded and release-aware. Record fetch count, write count, retryAt and affected dataset in sanitized state. Test schema mismatch, expired grant, duplicate cron, stale tab switch, rate-limits and last-good expiry. Track values through actual Worker response, browser rendering and Data Health.
5. For optional streaming, align venue socket snapshots with REST bootstrap, keep socket lifecycle in browser scope, cap visible traffic, and verify resync. Keep live/lagged/disconnected state distinct from server snapshot freshness.

## Limitations and verification status

Illustrative contracts require schema compatibility tests. Research baseline is 28 November 2026 (IST).

## Related documents

[Free infrastructure architecture](15-free-infrastructure-architecture.md) · [Security, licensing and compliance](19-security-licensing-compliance.md) · [Free-tier limits and capacity](20-free-tier-limits-and-capacity.md)
