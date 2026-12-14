# QA39 — Full system acceptance and UAT

Tested 14 December 2026 against default branch `main` at [`3b2dd9ec5cdc8072140266d2451419cf382b298f`](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/commit/3b2dd9ec5cdc8072140266d2451419cf382b298f). This includes QA38 [#342](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/342) and the Notebook smoke synchronization change [#343](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/343). The Linux [quality run](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/actions/runs/49232302934) and [database contracts](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/actions/runs/49232302923) passed at this revision. The [browser screenshot bundle](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/actions/runs/49232302934/artifacts/16726042870) includes the reopened learner note and strategy fixtures.

## Acceptance decisions

| Case | Result | Expected and observed |
| --- | --- | --- |
| 39.1 Learner and journal persistence | PASS, disposable fixtures | Learner opened the Liquidity checkpoint, saved a guest note, went back to the checkpoint and reopened the note. Original note ID and body returned and exactly one local record existed. A separate journal context signed in to a loopback stub, entered a synthetic ESZ6 trade with expiry 2026-12-18, retried an interrupted save and attachment batch, then reloaded and reopened the same trade ID with both attachments. |
| 39.2 Human review omitted | PASS, negative case | Both learner and journal human decisions remain PENDING. The baseline record contains no human approval. Strict readiness exited 1 with `ready: false`; attempting to use the historical record against the fresh artifact exited 2. |
| 39.3 Candidate versus staging | PASS, boundary case | The [revision-bound record](qa39-acceptance-baseline.json) validated as four candidate gates passed, seven staging gates blocked and seven production gates blocked. |
| 39.4 Independent human walkthroughs | BLOCKED | Two independent automated contexts produced observations in 39.1. The learner and journal reviewer fields below remain unassigned. Hosted execution requires two independently authorized disposable owners and an isolated environment. |

Three case passes and one blocked case. One P2 product defect reproduced. The journal ledger headers measured 2.12:1 in both themes. [Issue #344](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/344) tracks the focused CSS and browser regression change. Existing #288 covered labels and captions. The Notebook control retained its prior canonical issue [#340](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/340). The journal's simulated interruption recovered the same synthetic trade and did not reintroduce a duplicate. The Windows parallel attempt hit intermittent loopback fetch errors. An isolated repeat reached all 474 generated HTML routes. Firefox installed locally exited at startup, so Firefox evidence comes from the pinned Linux Playwright 1.56.1 run at 320px and 1440px.

## Persona and scope matrix

| Persona | Entry point and owning source | Observed candidate result | Remaining hosted or human observation |
| --- | --- | --- | --- |
| New user | `/` and `/academy/`, shared shell and Academy generators | Keyboard entry, primary headings, navigation and status labels passed. The 320px and desktop views showed the same available destinations. | First-use usability review |
| Returning user | `/academy/notes/?lesson=liquidity`, `assets/academy-notebook.mjs` | Saved note survived reload, Back and re-entry. Search and direct entry maintained landing context. | Review with an independent profile |
| Guest | `/academy/` and `/account/`, learning records and Account shell | Guest progress, explicit sign-in boundary, and browser storage and export recovery passed in fixtures. | Isolated hosted public journeys |
| Authenticated user | `/account/`, `assets/account.js`, browser auth fixture | Synthetic sign-in, refresh, logout, session rejection and two profiles passed. Database contracts passed in Linux. | Authorized hosted sessions, owner isolation and cloud sync |
| ICT beginner | `/academy/` and a clean lesson URL, `assets/academy-learning.js` | Start, Resume and completion persisted once. Lesson objectives and references rendered. | Independent learner review |
| Advanced learner | `/academy/videos/C_0Jh7HwCUI/` and `/ict-futures/academy/liquidity.html`, video checkpoints and lesson workspace | Saved checkpoint response, exact video offset, Practice link and one retained Notebook note. Offline backup fixture covered selected-note reload and reconnect. | Hosted lesson sync and independent learner review |
| Futures researcher | `/futures-intelligence/`, `/research/reports/`, `/data-health/`, Desk and provider gateway | Contract selection, chart and report navigation, source status and graceful missing data in fixtures. | Live provider, Worker version and CORS confirmation |
| Strategy tester | `/strategy-lab/`, Strategy Lab browser module and engine | Synthetic runs produced results and preserved execution assumptions. Malformed prices and an over-limit stop override were rejected. Failed final save stayed out of confirmed history. | Hosted cloud history |
| Trading Journal user | `/account/` Journal, `assets/account.js` and journal model/view | Retry, attachment cleanup, reload, one retained ID and exact expiry passed on stub-backed data. [Synthetic journal ledger at baseline](qa39-journal-reload.png). | Authorized owner sessions and human journal review |
| Mobile user | Shared header, Dashboard, Desk, Academy and Account | Linux phone-sized checks and accessibility checks passed. Local navigation was observed at 320px and 1440px. CI captured lab LCP/CLS samples. | Device, assistive-technology and real-user performance review |

The generated route manifest contains 474 routes. Financial acceptance used synthetic values and preserved contract expiry, decimal tick/stop behavior and source status. No trade was sent to a broker. Database integrity evidence combines automated database contracts and a separate client recovery fixture. Browser tests used intercepted disposable requests and local records. Reports, Academy sources and content identities were checked through the build and Linux quality evidence.

## Hosted prerequisites and handoff

- The public Vercel origin `https://finance-intelligence-os-whizz444yt-7353.vercel.app` served HTTP 200 for the manifest with 474 routes and this baseline SHA. [Deployment record](https://vercel.com/whizz444yt-7353/finance-intelligence-os/3MM7GJ7oGPFYXTDwnuLS8uGGjLfV).
- Supabase listed staging project `onicknrmotzikdopdxqw` as INACTIVE. No isolated staging frontend and Worker/KV version was confirmed. The production Worker's read-only health endpoint could not be observed from this execution environment. Live provider status and staging isolation remain blocked. No hosted account, release or migration settings were changed.
- In a clean learner profile, open Academy, start or resume a lesson, complete practice, save a Notebook note, and reopen it after reload and Back. Record pass or blocker, reviewer name, revision, viewport and time.
- In a separate clean journal profile, sign in through the approved staging method, save one synthetic trade and an attachment, reopen it after reload, and verify its owner and values. Record pass or blocker, reviewer name, revision, viewport and time. Use a second authorized disposable owner for the independent owner-isolation check. Recheck sign-out and the blocked/recovery states.
- Learner human acceptance: **PENDING**, reviewer unassigned. Journal human acceptance: **PENDING**, reviewer unassigned. Release owner approval: **PENDING**.

## Commands and rollback

Ran `python scripts/build_site.py`, `python -m unittest discover -s tests -p 'test_release_acceptance.py' -v`, and `python scripts/validate.py`. Six focused tests and 187 structural checks passed. Local evidence used Python 3.12.10, Chromium 149 and an independent journal fixture on loopback. The Linux workflow ran the pinned browser suite, Worker dry-run and database contracts. The strict acceptance command was `python scripts/check_release_acceptance.py docs/qa/qa39-acceptance-baseline.json --require-ready` from the matching artifact root.

This PR adds the ledger, baseline acceptance record and a synthetic journal screenshot. It does not change application code, migrations or deployed data. Revert the documentation commit to remove the evidence. The PR remains open for manual review, separately from any later release authorization.

