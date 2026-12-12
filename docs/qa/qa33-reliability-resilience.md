# QA33 — Reliability, resilience and failure recovery

Finance Intelligence OS `main` baseline [`a39690cff4724e6f699ae32c8b851d7bb090a47c`](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/commit/a39690cff4724e6f699ae32c8b851d7bb090a47c), tested 12 December 2026. QA32's merged load findings established the low-concurrency fixture baseline. QA30's backup and offline browser checks were repeated for this workstream.

## Verified defect

[P2 issue #330](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/330) tracks overlapping snapshot polls on `/news/`. A queued GDELT fixture held the first response past the next polling interval. Chromium observed two follow-up requests when only one should have been in flight. The asynchronous interval in `assets/news-page.js` started the second callback before settlement. The fetch also lacked a deadline.

The fix applies a 10-second deadline through response-body parsing, waits five seconds between settled poll attempts, and limits the refresh to eight follow-up attempts. The saved selection remains visible while waiting. The UI unlocks on success or exhaustion, and exhaustion labels retained data stale. The generated route uses the built `/assets/news-page.js`; the source file owns polling behavior. The Playwright check reproduces the failure on the baseline and verifies timeout, recovery, bounded attempts and isolation of the official feed on the candidate. The quality workflow runs that check in both build modes.

## Case ledger

| Case | Fault and expected behavior | Observed outcome | Status |
| --- | --- | --- | --- |
| 33.1 Temporary HTTP 500 | Adapter may retry once after the configured backoff. | `[500, 200]`; one retry after 250 ms and a valid result. | PASS |
| 33.2 HTTP 429 | Honor `Retry-After` within the wait budget and stop if it exceeds the budget. | Both adapter checks passed; an over-budget delay caused one request. The discovery route also respected persisted cooldown. | PASS |
| 33.3 Cache expiry | The last usable discovery snapshot may remain stale until its 72-hour retention boundary. | One millisecond before expiry was `stale`; at expiry the route returned `unavailable` with an empty list. | PASS |
| 33.4 HTTP 503 and recovery | BLS returns the saved schedule and suppresses refresh until retry time. A valid response clears the stale state. | `stale → stale → fresh → fresh` with two upstream calls. The scheduled retry became eligible after five minutes. | PASS |
| 33.5 Network disconnection | A cached public shell and device notes survive offline use and reconnect. | Existing offline browser fixture reloaded Settings through the service worker and preserved the offline note. | PASS |
| 33.6 Slow network and API timeout | One pending News poll, deadline and automatic recovery. Stop after the attempt budget. | Baseline observed 2 concurrent polls. Candidate aborted the stalled poll at 10 seconds, accepted the next valid snapshot and stopped. Eight repeated 503s left the last headline intact and re-enabled the control. | FIXED |
| 33.7 Invalid provider response | Malformed JSON fails without an automatic retry. | HTTP 200 carrying HTML returned `invalid-json` after one request. | PASS |
| 33.8 Missing provider response | An empty success response must not supply fabricated observations. | HTTP 204 returned `invalid-json` after one request. | PASS |
| 33.9 Cache failure | A dropped KV read on the Apple filings path must preserve the EDGAR reference fallback. | Worker returned structured HTTP 503, `unavailable` and zero filings against a throwing KV fixture. | PASS |
| 33.10 Database unavailability | Failed Account sync should show an error, preserve the signed-in workspace and allow a permitted repeat. | Mocked REST 503 displayed in the sync banner. REST recovery restored the normal synced state. | PASS |
| 33.11 Expired authorization | Refresh once when permitted; return to sign-in and clear the session when refresh is rejected. | One request per expiry; the rejected case cleared session state and removed the workspace. | PASS |
| 33.12 JavaScript module failure | Charts should offer recovery without losing route context when the private chart module fails. | Aborted the module, observed the recovery control, restored the module and retained market `es` and interval `60` on reload. | PASS |
| 33.13 Interrupted save | A rejected pre-commit write must preserve inputs and allow a single committed retry. | The interrupted trade POST wrote nothing. The permitted save created exactly one trade. | PASS |
| 33.14 Interrupted upload | Failed second attachment should clean up partial uploads and leave the committed trade available to retry. | First uploaded object was cleaned up, no attachment link committed, and repeat attached both files to the same trade ID. | PASS |
| 33.15 Failed synchronization | A write with a lost acknowledgement must replay the same operation and avoid duplicate writes. | Existing two-profile learning sync fixture saw identical replay payloads and preserved one logical operation across reload. | PASS |
| 33.16 Failed import | Reject a malformed backup without modifying restored records. | Existing browser fixture reported unreadable JSON; the prior records still matched the valid export. | PASS |
| 33.17 Partial data and widget isolation | Official feed failure must leave independent discovery available. | `/news/` displayed the official feed fallback and independently recovered the discovery headline. | PASS |
| 33.18 Reload during an operation | Reload with a pending sync or uncommitted restore must retain only the intended state. | Reload recovered the pending synchronization receipt. An abandoned backup preview left the receiving store empty. | PASS |
| 33.19 Hosted two-owner recovery | Repeat private recovery journeys with verified disposable staging identities and isolated bindings. | Staging owner sessions were unavailable for verification. Hosted Supabase, Cloudflare and Vercel failure behavior remains unverified. | BLOCKED |

**Totals** 17 PASS, 1 FIXED and 1 BLOCKED. One confirmed P2. GitHub searches for News polling and refresh found #196, which concerns an unavailable contract-news count on a different entry point. No duplicate report was filed. There were no migrations or changes to content IDs, route ownership or public data schemas.

## Verification and evidence

- `python scripts/build_site.py` and `python scripts/validate.py` in each `ICT_TERMINAL_CUTOVER` mode. Both built 474 routes and passed 187 validations.
- `node --test tests/test_provider_http.mjs` on the baseline passed 7/7. The adjacent candidate suite passed 44/44.
- `node scripts/check_news_refresh.mjs <Playwright package directory>` failed on the baseline with `2 !== 1` at the overlapping-poll assertion and passed in both candidate builds.
- Local environment was Windows with Python 3.12.10, Node 26.13.1 and Chromium 149.0.7827.55. Replay used loopback or in-process dependency stubs. The News fixture fixed the browser clock at 12 December 2026, 12:00 UTC and used a 1280 × 900 viewport. Repository CI provides the Linux verification.
- The initial existing Account smoke launcher hit a local pointer-target timeout on the signup toggle. A separate keyboard-driven Account fixture verified the requested database, save, upload and authorization cases. The existing Account smoke remains part of CI.

[Commands and revision-bound results](qa33-reliability-evidence.json) · [Recovered News screenshot](qa33-news-recovery.png)

Roll back by reverting the PR commit. The deployment and merge remain maintainer actions.
