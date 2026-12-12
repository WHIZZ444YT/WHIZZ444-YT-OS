# QA32 — Load, stress, spike and endurance

Tested 12 December 2026 on `WHIZZ444YT/WHIZZ444-YT-OS` `main` at [`12547e8358f582277600acd9a1ba7607e274626f`](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/commit/12547e8358f582277600acd9a1ba7607e274626f). The review branch adds evidence only. No product defect reproduced within the tested scope.

## Case ledger

| Case | Expected and observed | Result |
| --- | --- | --- |
| 32.1 Fixed low concurrency | Benchmark the real provider HTTP adapter against a deterministic, one-filing loopback stub. The one-client control completed 24 requests and the two-client step completed 48 with zero unexpected errors. Both stayed within the declared latency and resource budgets. | PASS |
| 32.2 Queue rejection and recovery | At the fixture limit of one admitted operation, two excess operations received HTTP 503 with `Retry-After: 1`. The admitted operation completed with intact data. After the queue cleared, the next request succeeded. The simulated admission limit exercises the adapter's rejection and recovery behavior. | PASS |
| 32.3 Capped spike and recovery | Four concurrent clients for five seconds produced 16 successes at p95 29.824 ms. The following two-minute single-client sample produced 96 successes at p95 28.909 ms, inside the 69.602 ms threshold. | PASS |
| 32.4 Independent control repeat | Returned to one client and the original single-filing payload for 30 seconds. The repeat completed 24 requests at p95 17.737 ms without triggering a stop condition. | PASS |
| 32.5 Local workspace volume | Fresh IndexedDB profiles restored 30, 1,500 and 30 mixed records through `/academy/settings/`. Compared every stored row with its source. Every profile rejected 3,001 rows and preserved the previously verified state. | PASS |
| 32.6 Reports and cache | The generated `/research/reports/` page went from unavailable to populated to disabled through the actual Worker handler with synthetic storage. A separate cache check observed cold HTTP 503, four warm HTTP 200 results and one fixture fetch across two scheduled refresh calls. | PASS |
| 32.7 Hosted database and owner isolation | Hosted query plans, database utilization under load and two-owner behavior require an isolated preview and authorized disposable sessions. The QA environment did not supply verified sessions. IndexedDB measurements apply to device storage. | BLOCKED |
| 32.8 Production and third-party stress | Workload scope permits loopback and isolated fixtures. | N/A |

**Disposition:** 6 PASS, 1 BLOCKED, 1 N/A. Zero confirmed defects, fixes, new issues, migrations or new CI assertions. The hosted database gate remains open. GitHub searches covered `provider-http`, `Retry-After`, `endurance`, the QA32 branch name and backup volume. Existing search-layout and revision-archive results concerned different behavior.

## Load and resource measurements

| Phase | Clients | Seconds | Requests | Requests/s | p50 ms | p95 ms | Peak RSS MiB | CPU ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Control | 1 | 30.007 | 24 | 0.800 | 17.664 | 34.801 | 62.52 | 140 |
| Load | 2 | 30.025 | 48 | 1.599 | 16.532 | 20.704 | 63.16 | 32 |
| Spike | 4 | 5.022 | 16 | 3.186 | 17.068 | 29.824 | 60.82 | 15 |
| Endurance and recovery | 1 | 120.015 | 96 | 0.800 | 17.486 | 28.909 | 62.18 | 282 |
| Independent repeat | 1 | 30.001 | 24 | 0.800 | 16.977 | 17.737 | 57.89 | 156 |

Each client was paced at one attempt per 1,250 ms. The fixed fixture served 186 bytes of JSON after a nominal 12 ms wait. Recovery tolerance was declared before execution as the greater of twice control p95 or control p95 plus 25 ms. Abort conditions were unexpected egress, invalid payload, more than 5% unexpected failures, RSS above 256 MiB, or four consecutive samples above initial RSS by 64 MiB. The loopback handler and adapter shared one Node process, so the CPU and RSS rows include both. The timed harness and its queue/cache checks completed 219 bounded operations and 213 HTTP requests, including two intentional HTTP 503 responses. Peak concurrency was four, with zero observed external egress and zero unexpected failures. The Reports browser cross-check made three additional in-process Worker calls and used a single in-memory provider response. Throughput reflects the configured pacing. Worker and Supabase capacity and multi-hour memory behavior remain unmeasured.

## Workspace volume and normal entry points

The 1,500-row fixture contained 500 journal reflections, 500 notes and 500 practice attempts in a 3,009,342-byte backup. The preview took 452 ms, confirmation through verification took 946 ms and reading the committed IndexedDB snapshot took 58 ms. Preview left the store empty until confirmation. The 3,001-row rejection left every restored row unchanged. Each control and volume sample started in a fresh, disposable guest profile. The larger fixture and repeated control ran independently of provider concurrency. The browser used Chromium 149.0.7827.55 at 1280 × 900. All app resources came from the local build, with browser networking restricted to intercepted requests for the loopback origin.

The Reports endpoint was `/api/v1/sec/filings?cik=0000320193`, implemented in `cloudflare/src/index.js` through `cloudflare/src/sec-edgar.mjs`. Refresh calls use `cloudflare/src/provider-http.mjs`. The site route manifest included `/research/reports/` and `/academy/settings/`; the browser exercised both from the generated artifact. The filing and screenshots are synthetic; the displayed official-form URL was compared as a string, without navigating to SEC.

## Verification and evidence

| Check | Result |
| --- | --- |
| `python scripts/build_site.py` with `ICT_TERMINAL_CUTOVER=0` and `1` | Exit 0 in both modes; 474 routes per build |
| `python scripts/validate.py` after each build | Exit 0; 187/187 checks in both modes |
| `node --test tests/test_provider_http.mjs` | Exit 0; 7/7 baseline adapter tests |
| `node --test tests/test_provider_http.mjs tests/sec-edgar.test.mjs tests/test_learning_backup.mjs tests/test_academy_journal.mjs tests/test_academy_notebook.mjs tests/test_practice_studio.mjs` | Exit 0; 22/22 combined tests |
| Local one-off fixture runners, `node work/qa32-load.mjs` and `node work/qa32-volume.mjs <Playwright package.json> <Chromium executable>` | Both exited 0 on Windows with Python 3.12.10 and Node 26.13.1. Linux CI covers the repository workflow. |

The pinned source was materialized from a clean tracked Git archive plus the 11 changes listed in GitHub's revision comparison. All 11 replacement blob hashes matched GitHub. The generated build was disposable.

- [Raw timings, fixture clocks and counts](qa32-load-samples.json)
- [Synthetic Reports snapshot screenshot](qa32-reports-fixture.png)
- [1,500-record restore preview screenshot](qa32-volume-fixture.png)

The PR changes the four evidence files listed here and leaves merge to the maintainer. Rollback consists of reverting the evidence commit and carries no data or deployment action.
