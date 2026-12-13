# QA34 — Cloudflare Worker, KV and gateway verification

Baseline `main` at [`ffda91035fdc7a1a30ecee78332f570a1ddc5f28`](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/commit/ffda91035fdc7a1a30ecee78332f570a1ddc5f28), tested 13 December 2026. QA33 was already merged. The local gateway used a disposable in-memory KV binding and synthetic observations. The generated `/macro/` route exercised the candidate Worker handler with browser network interception on loopback.

## Defect and fix

[Issue #332](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/332) covers economic snapshots whose fresh HTTP response can be reused beyond the underlying snapshot’s freshness window. `GET /api/v1/economic/ecb` advertised five minutes of caching even when the snapshot had 12.4 seconds left. At the Worker boundary, the same snapshot became `stale` at six hours, so an intermediary could still serve the earlier response as `fresh`.

`cloudflare/src/index.js` now caps browser and shared-cache freshness at the number of whole seconds left, up to the existing 300 seconds. Within the last partial second the header is `no-store`. Cacheable responses require revalidation after expiry. The existing stale retention window, provider identity, observation timestamps and response schema are preserved.

| Controlled clock and route | Baseline | Candidate |
| --- | --- | --- |
| New ECB snapshot | `fresh`; HTTP cache 300 s | `fresh`; HTTP cache 300 s |
| ECB, 12.4 s before the fresh boundary | `fresh`; HTTP cache 300 s | `fresh`; browser and shared cache 12 s |
| ECB, 1 ms before the fresh boundary | `fresh`; HTTP cache 300 s | `fresh`; `no-store` |
| ECB at the six-hour fresh boundary | `stale`; `no-store` | `stale`; `no-store`; same observation and source |
| Treasury at the same clock instant | Fresh within its 12-hour window | `fresh`; same source and observation |
| ECB reaches its 12-hour retention boundary | `unavailable` | HTTP 503, `unavailable`, ECB provider ID, empty observations |

## Case ledger

| Case | Result | Evidence |
| --- | --- | --- |
| 34.1 Binding and gateway fixture | PASS | `/health` reported storage configured. `economic:ecb:v1` returned the seeded record through the Worker. The generated Macro page rendered the synthetic ECB and Treasury cards. |
| 34.2 Missing binding | PASS | Health remained readable and marked storage false. `/api/v1/events` returned HTTP 503, `not-configured`, zero events, `no-store` and a storage diagnostic. No provider read ran. |
| 34.3 Same-key boundary | PASS | The ECB fixture stayed fresh before six hours, became stale at the boundary and returned unavailable at retention expiry. |
| 34.4 Two-data-set cross-check | PASS | ECB changed to stale while Treasury remained fresh. Separate keys, source URLs and observation dates matched their fixtures. The Macro browser rendered the same independent states. |
| 34.5 HTTP cache window | FIXED | At 12.4 seconds remaining the baseline regression failed on `max-age=300, s-maxage=300`. The candidate returned `12` for both ages and `no-store` at the final millisecond. |
| 34.6 Routing, HTTP and validation | PASS | The existing Worker and smoke suites passed, including route version, malformed input, empty or unavailable responses and market-data status. Local status-only smoke passed all six checks through the real Worker handler. |
| 34.7 Provider failures, rate limits and retries | PASS | Existing deterministic fixture tests covered adapter handling, bounded retry and delay, persisted cooldown, missing data, upstream errors and stale responses. |
| 34.8 Scheduled execution and Cron | PASS | Scheduled dispatch tests passed. Repository and deployed Cloudflare metadata both reported `*/30 * * * *`. |
| 34.9 CORS | PASS | Local smoke accepted the allowed origin and omitted the allow-origin header for an unknown origin. No live CORS conclusion was drawn. |
| 34.10 Entitlement and public secret handling | PASS | Existing fixtures exercised entitled observation filtering and unavailable/disabled paths. The local provider setup projection contained only the allowed status fields with `no-store`. |
| 34.11 Deployed bindings, logs and redaction settings | PASS | Read-only Cloudflare API verified `SNAPSHOTS` matches the configured namespace, compatibility date `2026-11-08`, persistent invocation logs enabled and `redact_query_string: true`. A service-filtered telemetry count returned a positive aggregate. The query exported no log rows. Per-request redaction could not be correlated with the blocked live smoke. |
| 34.12 Bundle and deployment compatibility | PASS on baseline | The pinned baseline’s Linux Quality Gates job passed `Bundle Worker without deploying`. This checkout’s `npm ci` hit `ENOTFOUND` for the registry and then `ENOTCACHED` offline. The PR repeats the lockfile install and dry run in Linux CI. |
| 34.13 Deployed status-only smoke | BLOCKED | The established CLI command could not reach the public Worker endpoints from the execution host. Public browser access and workflow dispatch were unavailable during this run. Cloudflare deployment metadata independently showed UUID `9d25d09f-d340-44a7-b41e-e6ad60762d12` receiving 100% of traffic. Live HTTP status, CORS and service version remain unverified. |
| 34.14 Isolated hosted integration | BLOCKED | QA used disposable local bindings. An isolated QA34 Worker and KV target were not established for hosted fixture writes. |

**Totals** 11 PASS, 1 FIXED, 2 BLOCKED. One P2; the stale cache issue is distinct from #102 and #196. This PR has no schema migration or binding changes. Hosting and production data remained outside the test fixture.

## Commands and evidence

- `python scripts/build_site.py` and `python scripts/validate.py` in both candidate modes exited 0, with 474 routes and 187/187 validations each.
- `node --test tests/worker-smoke.test.mjs tests/test_worker_news_routes.mjs tests/test_provider_schedule.mjs tests/test_provider_http.mjs tests/test_provider_health.mjs tests/test_economic_calendar.mjs tests/sec-edgar.test.mjs` exited 0 on the baseline, 77/77. The candidate reran this suite with `tests/test_worker_gateway_kv.mjs` for 80/80. The new suite alone exited 1 on the baseline, with two passes and the cache assertion failure above.
- Local loopback runner `node ../qa34-gateway-browser.mjs <Playwright package directory>` exited 0. Chromium 149.0.7827.55, 1280 × 900, Windows, Node 26.13.1, Python 3.12.10. Fixture clock starts at `2026-12-13T09:00:00.000Z`; the recorded browser observations are at T+6h−12.4s and T+6h. [ECB stale-state screenshot](qa34-macro-stale.png)
- `npm ci --no-audit --no-fund` exited 1 on local DNS. The offline invocation exited 1 because a pinned tarball was absent. The [baseline Linux workflow](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/actions/runs/48950975512) completed the lockfile install and Wrangler dry run.
- `FINANCE_OS_STATUS_ONLY=1 npm run smoke:worker -- https://finance-intelligence-os-edge.finance-intelligence-os.workers.dev` exited 1 because no public endpoint response was reachable. The local instance passed the same six checks without scheduling refreshes.

Use the PR’s verified head SHA and checks for candidate CI. Roll back by reverting the PR commit. Merge and any production promotion remain separate maintainer actions.
