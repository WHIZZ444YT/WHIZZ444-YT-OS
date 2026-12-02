# Academy and Account audit evidence

Reviewed `main` at `6d619cd971a1e693f2b9764ef25cf73ef3348cd5` on 2 December 2026. The verified Git tree contained 719 file entries. The historical planning baseline was `3d21118dd3fa95e82b99d7d40d8d812443813a80`. There are no phase prerequisites. The reference was `data_consulting_academy (1).html`, read through its closing HTML tag.

## Verified fix

Open `/account/` signed out and activate **Reset password** with Enter. The baseline updates the submit action to **Send reset email** and sets `hidden` on the password label. The shared `.account-form label` grid declaration overrides the browser's hidden presentation, so the password input remains visible and can still receive focus. The scoped rule in `assets/site-shell.css` restores hidden presentation. Chromium verified that reset shows email only, the reset response reaches the status region, and returning to sign-in restores the password control. The browser check in `scripts/check_public_ui.mjs` reproduces the visibility transition with a disposable configuration.

## Generated inventory

Both modes emitted 466 HTML routes and 544 artifact files. The route manifest is authoritative for route paths, indexability, bookmark mappings and element IDs. The audit also parses canonical tags and anchor destinations for 442 routes, including the 19 destinations from `public_navigation_groups()`, both entry points and the relevant compatibility surfaces.

| Route or identity family | Inventory and access | Source owner |
|---|---|---|
| `/academy/` and children | 228 public pages including the dashboard, catalog, practice, crosswalk and 127 video detail IDs. `/academy/learn/` canonicals point to `/academy/`. | `scripts/build_ict_lab.py` and `scripts/build_site.py` |
| `/ict-lab/` | 101 public compatibility pages. Legacy query dispatch maps 56 concepts, 10 playbooks, 6 practice IDs, 11 podcasts and 10 mentors. The catalog's 10 modules are groupings. | `scripts/build_ict_lab.py`, `ict-lab/catalog.json` and the legacy dispatcher |
| `/ict-futures/academy/` | 82 public concept IDs, 10 curriculum tracks and 9 tutorial IDs. These concept IDs have a separate scope from Lab IDs. | `scripts/build_academy.py` and `ict-futures/data/ict-academy.json` |
| `/ict-futures/` and bookmarks | Public compatibility entry. The standard build serves the terminal with the separate bookmark dispatcher. Cutover replaces the terminal with the bookmark page. | `scripts/build_site.py`, using the terminal template and `scripts/build_public_futures.py` |
| `/account/` | Public HTML shell with `noindex,nofollow`, excluded from the sitemap and public search directory. Private records depend on an authenticated session and owner policies. | `scripts/build_site.py`, `assets/account.js` and `supabase/migrations/` |

The cutover changed the manifest anchors and emitted link destinations for `/ict-futures/` only. The dispatcher moves from `/ict-futures/bookmarks/` to `/ict-futures/`, and all 19 terminal fragment mappings remain available. Both modes have the same route set, canonical tags in the audited scope and educational ID sets. The comparison recorded 101 routes with an alternate canonical target in that scope and zero duplicate element IDs. Alias examples include `/ict-lab/learn/` → `/academy/` and `/ict-lab/learn/c01/` → `/academy/learn/c01/`. These are compatible public entry points. The internal-link audit resolved 17,932 links in standard and 17,930 in cutover with zero findings in either artifact.

The raw Academy dataset declares `conceptCount: 76` and contains 82 concept records. Reproduce by comparing `conceptCount` and the length of `concepts` in the built `/ict-futures/data/ict-academy.json`. `build_site.py` copies this file as-is. Its `futures_terminal_bundle()` computes the correct count from the concept array, and `build_academy.py` emits 82 search records. Raw catalog consumers can see the stale value. This finding is independent of cutover.

## Reference-to-product mapping

| Reference and expectation | Finance OS observation and implementation baseline |
|---|---|
| Consulting dashboard and a resumable overview | `/academy/` offers the public Academy overview, learning paths and progress summary. Reference `dashboard()` counts manually completed days across a fixed plan. Keep the product's progress tied to content records. |
| 30-day roadmap and direct destinations | `/academy/` links to flexible learning paths and stable detail URLs. Keyboard activation reached `/academy/learn/c01/` and reload retained the detail. Reference `go()` keeps selection in memory and `roadmap()` renders 30 array-indexed days. |
| My Notes and protected lesson drafts | Account has general research notes and the Academy has saved progress. A lesson-specific notebook and draft recovery across lesson routes are gaps. Reference `saveNotes()` stores text per day and `renderDay()` replaces unsaved markup. |
| Learning Journal and reflection history | `/academy/practice/16/` has local journaling and `/account/` has a private trade journal. Versioned learning reflections are a gap. Reference `journal()` replaces one saved string. |
| Practice Studio and chart evidence | `/academy/practice/13/` offers blind replay and local practice. `assets/ict-practice-state.mjs` already protects concurrent decisions. Persisted annotation overlays remain a planned capability. |
| Client simulations and domain scenarios | Academy examples and practice fixtures cover ICT decisions. The futures scenario experience has its own roadmap phase. Hosted scenario workflows were untested. |
| Daily MCQs and retained retakes | Canonical lessons have concept checks, feedback and answer state, guarded by checklist and correct-answer completion. The current record stores the latest answer vector. Reference `submitQuiz()` stores one score per day and `resetQuiz()` removes it. Immutable graded attempts remain a gap. |
| Weekly tests and module assessments | Existing module groupings and guided tutorials support review. Durable graded module assessments and periodic history are planned. |
| Practical assignment and completion evidence | Canonical lessons have chart exercises and review criteria. Chromium verified that one checked item survives reload without certifying completion. Reference `saveAssignment()` persists the day response and title. Durable chart submissions are planned. |
| Progress analytics and careful interpretation | Academy client uses versioned progress and optional authenticated sync. Reference `analytics()` flags scores below 60. Account P&L summaries are a separate trading domain. Learning attempt trends and structured reflection analytics remain gaps. |
| Resource Library and traceable sources | `/academy/videos/` and linked podcast and mentor routes provide public resources. Source and exact watch-URL checks cover the retained records. External playback and publisher availability were untested. |

Reference `exportData()` and `exportReport()` export JSON and CSV. `loadState()` handles parse errors and `save()` writes local storage without quota recovery. Use stable content IDs, draft recovery, bounded sync and append-only attempt and reflection history in the phases that implement those contracts.

## Entry-point observations

| Audit area | Expected and observed |
|---|---|
| Reusable components and visual hierarchy | Expect a primary heading and a clear next action. Both routes share the generated shell, sidebar, skip link and theme controls. Academy leads with its curriculum, Account with its private workspace heading and authentication actions. Reference evidence and product details use different source owners. |
| Design consistency, icons and navigation | Academy and Account use the shared sidebar. The Academy curriculum and legacy lesson header use separate navigation templates. Scoped link comparison found no duplicate element IDs or unexpected alternate destinations between cutover modes. A full icon equivalence and screen-reader announcement matrix was untested. |
| Broken links and control behavior | Both link audits passed. The orphan regression checks a valid legacy link, then adds `/academy/missing/` and requires `account/index.html missing /academy/missing/` with exit 1. Account reset was the reproduced CSS defect. Rejected fixture credentials return a recoverable Auth status. |
| Mobile, keyboard and recovery | At 320×900 and 1440×900 in Chromium, both entry points matched their viewport width. Tab exposed the Academy skip link, Enter focused main content, and keyboard activation opened a lesson. Reload and Back restored the lesson and the Academy entry respectively. Both modes exercised the Account reset and failed sign-in states. Device rotation and assistive-technology output were untested. |
| Loading, restricted and empty states | Account emits a loading shell, renders sign-in when restricted, and made zero private-table requests while signed out in the browser fixture. Auth failure appeared in the status region. Empty authenticated lists and failed authenticated reads were inspected in `assets/account.js`. Hosted empty, expired-session and multi-user journeys were untested. |
| Storage, synchronization and offline | Academy checklist progress survives local reload. Versioned progress and retry logic use `lesson_progress` when signed in. Account records have owner-scoped source policies. The service worker allowlist caches the public home and three public assets. Offline deep-link loading and hosted cross-device sync were untested. |
| Performance | Academy's document and catalog/search assets are a larger cold-start cost than the signed-out Account shell. Standard mode DOMContentLoaded at 320px measured 134 → 185 ms for Academy and 34 → 114 ms for Account. At 1440px the readings were 136 → 244 ms and 25 → 107 ms respectively. Each was one intercepted Chromium navigation, with other checks running during the candidate run. Timing comparisons need repeat samples under isolated load. The stylesheet adds 42 bytes in each build. Real-network and field measurements were untested. |

## Reproduce and roll back

Use the CI `SITE_URL` consistently across both builds and runs. Set `GITHUB_SHA` to the revision under test when generating a manifest for smoke testing.

```sh
scratch="$(mktemp -d)"
ICT_TERMINAL_CUTOVER=0 python3 scripts/build_site.py
cp -R dist "$scratch/standard"
ICT_TERMINAL_CUTOVER=1 python3 scripts/build_site.py
python3 scripts/check_release_parity.py "$scratch/standard/route-manifest.json" dist/route-manifest.json
python3 scripts/audit_academy_account.py "$scratch/standard" dist --inventory > "$scratch/academy-account.json"
python3 scripts/audit_internal_links.py --dist "$scratch/standard"
python3 scripts/audit_internal_links.py
python3 -m unittest discover -s tests -p test_internal_links.py -v
```

Both candidate modes returned exit 0 for the build, 91 Python tests, 202 Node tests, all 186 structural checks, internal links, the exact ICT watch URL audit and clean artifact verification. The watch URL audit checks all 100 supplied variants and offsets. Both parity commands returned exit 0. Local Chromium used generated HTML with route interception and disposable Auth responses. The workflow's HTTP-runner invocation returned exit 1 because localhost connections were denied. Local `npm ci` returned exit 1 on registry DNS and `npm run worker:dry-run` returned exit 1 with Wrangler unavailable.

Read-only staging catalog checks found RLS enabled on the 12 private tables used by the Account backup and Academy sync. Each has four policies referencing `auth.uid()`. The attachment bucket is private and has four object policies referencing the user ID. Staging migration history ends at `20261129133016` (source migration `20261129123000_index_journal_trade_source_backtest`). These are catalog observations.

Hosted frontend and Worker smoke require a reviewed origin pair serving the tested SHA. Hosted owner isolation requires two disposable authenticated sessions. These runtime checks remain untested.

The candidate and baseline artifacts differed only in `assets/site-shell.css` for each corresponding mode when built with the same manifest SHA. Revert the scoped commit or restore the preceding static artifact to roll back. No record translation or database rollback is required.
