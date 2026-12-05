# Finance Intelligence OS · QA and bug-fix roadmap

Use the numbered workstreams to verify the public research site, ICT learning experience and private trading workspace. Each linked document is a standalone assignment with source mappings, cases, commands, acceptance criteria and a manual-review PR handoff. This package establishes the test plan. The initial status of all 40 assignments is **NOT RUN**.

## Repository and evidence baseline

The default branch was `main` at [8ea0ff6106e6c1e1dbde6227a627d9e645c82bdf](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/commit/8ea0ff6106e6c1e1dbde6227a627d9e645c82bdf) on 5 December 2026. The complete recursive Git inventory returned 944 entries, including 857 blobs, with no truncation. The most recent merge at inspection was PR [#254](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/254) for Apple EDGAR staging diagnostics. GitHub returned zero open issues and zero open pull requests at inventory time, before this documentation PR.

The project uses Python site and catalog generators, browser JavaScript and ES modules, a Cloudflare Worker with KV, Supabase/PostgreSQL with owner-scoped records, Vercel static hosting, and GitHub Actions. Package version 1.1.0 pins Wrangler 4.164.0. Start with the [implementation roadmap](../professional-workspace-improvements/00-MASTER-IMPLEMENTATION-ROADMAP.md) to trace the 30 implementation assignments. Academy, assessment, practice, journal and sync modules are present. The release record attributes implementation completion to an earlier revision.

| Top-level area | Tracked files |
|---|---:|
| (root files) | 19 |
| .github | 7 |
| assets | 105 |
| cloudflare | 15 |
| data | 5 |
| dist | 231 |
| docs | 200 |
| futures-intelligence | 1 |
| ict-futures | 106 |
| ict-lab | 10 |
| integrations | 2 |
| legacy | 21 |
| scripts | 49 |
| supabase | 24 |
| tests | 62 |

Treat `scripts/`, `assets/`, `cloudflare/src/` and `supabase/migrations/` as owners of generated behavior. Establish provenance for root HTML, vendored libraries, fixtures, documentation and checked-in output separately. Build `dist/route-manifest.json` at the tested revision to enumerate routes. A tracked HTML count underestimates generated routes.

## Existing QA infrastructure and gaps

| Workflow | Responsibility |
|---|---|
| [.github/workflows/database-contracts.yml](../../.github/workflows/database-contracts.yml) | Disposable PostgreSQL 17 schema, grants and concurrency evidence |
| [.github/workflows/link-audit.yml](../../.github/workflows/link-audit.yml) | Internal link audit |
| [.github/workflows/quality.yml](../../.github/workflows/quality.yml) | Two cutover modes, reproducibility, Chromium, Firefox and content identity |
| [.github/workflows/release.yml](../../.github/workflows/release.yml) | Release publication and acceptance prerequisites |
| [.github/workflows/worker-live-smoke.yml](../../.github/workflows/worker-live-smoke.yml) | Operator-selected Worker status and deployed frontend revision |

GitHub recorded successful baseline runs for [Finance OS database contracts](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/actions/runs/47485009657) and [Finance OS quality gates](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/actions/runs/47485009638). Those results belong to that commit. Record later workstream results separately.

The [release acceptance record](../release-acceptance.json) refers to `d7105f3bed6381c8f4ac2f84cf70aac6016704f1`. Its earlier candidate evidence reports 474 routes, 22,485 internal links, 104 Python tests and 239 Node tests. Its staging gates record outstanding candidate identity, owner sessions, public/private/provider journeys and human accessibility evidence. Production gates record outstanding authorization, runtime identity, migration parity, journey checks and rollback targets. Reconcile these older entries against the revision being tested before deciding current status. The task names the alpha Vercel alias while quality CI uses a different SITE_URL. Verify alias, runtime manifest and expected SHA before attributing any hosted result.

| Evidence gap to close | Verification owner | Evidence needed |
|---|---|---|
| Requirement-to-user-journey coverage and nested link-only panels | 02, 08, 16 | Requirement mapping plus actual interaction for every expected panel |
| Visual, keyboard, device and usability coverage beyond browser smoke | 11–15, 39 | Comparable screenshots, keyboard traces, actual device and human observations |
| Source timeliness, futures calendar and money calculations | 21–25 | Dated first-party fixtures, units, independent arithmetic and expiry boundaries |
| Owner sessions, schema rollout and conflicts on isolated hosting | 26–30 | Catalog, two disposable sessions and revision-bound results |
| Performance, recovery, infrastructure parity | 31–36 | Repeated controlled measurements, bounded local failure tests, deployment identifiers |
| Acceptance and post-deployment behavior | 37–40 | Matched revision, human decisions, reviewed rollback and independent read-only smoke |

## Coverage matrix, sequence and tracker

Execute in ascending order. Dependencies refer to evidence inputs. Recheck any input whose source or environment changed after an earlier PR. Workstream 38 reconciles findings, 39 adjudicates user journeys, and 40 owns final release evidence. Keep one canonical issue and one owner per root cause across overlapping journeys.

| Workstream | Dependencies | Lead evidence case | Documentation | Execution |
|---|---|---|---|---|
| [01 REPOSITORY AUDIT AND TEST INVENTORY](01-foundation/01-REPOSITORY-AUDIT-AND-TEST-INVENTORY.md) | — | Reconcile tracked generators with built route owners | Created | NOT RUN |
| [02 REQUIREMENTS AND COVERAGE VALIDATION](01-foundation/02-REQUIREMENTS-AND-COVERAGE-VALIDATION.md) | 01 | Trace one roadmap requirement to a rendered Academy lesson and its assertion | Created | NOT RUN |
| [03 STATIC CODE ANALYSIS AND CODE QUALITY](01-foundation/03-STATIC-CODE-ANALYSIS-AND-CODE-QUALITY.md) | 01 | Resolve shared shell imports in both cutover builds | Created | NOT RUN |
| [04 BUILD COMPILATION AND DEPENDENCY TESTING](01-foundation/04-BUILD-COMPILATION-AND-DEPENDENCY-TESTING.md) | 01 | Build a clean checkout twice and compare route IDs | Created | NOT RUN |
| [05 UNIT AND COMPONENT TESTING](01-foundation/05-UNIT-AND-COMPONENT-TESTING.md) | 02–04 | Complete one eligible lesson and inspect its derived progress | Created | NOT RUN |
| [06 FUNCTIONAL AND BUSINESS LOGIC TESTING](02-functional/06-FUNCTIONAL-AND-BUSINESS-LOGIC-TESTING.md) | 02, 05 | Compare one valid futures position to hand-calculated tick exposure | Created | NOT RUN |
| [07 INTEGRATION TESTING](02-functional/07-INTEGRATION-TESTING.md) | 04–06 | Render a valid Apple filings fixture through Reports | Created | NOT RUN |
| [08 SYSTEM AND END TO END TESTING](02-functional/08-SYSTEM-AND-END-TO-END-TESTING.md) | 06–07 | Create a disposable note through Academy then reopen it after refresh | Created | NOT RUN |
| [09 NEGATIVE BOUNDARY AND EDGE CASE TESTING](02-functional/09-NEGATIVE-BOUNDARY-AND-EDGE-CASE-TESTING.md) | 05–08 | Run a deterministic ordered candle fixture twice | Created | NOT RUN |
| [10 SMOKE SANITY AND REGRESSION TESTING](02-functional/10-SMOKE-SANITY-AND-REGRESSION-TESTING.md) | 04–09 | Open Dashboard then Futures Desk and activate a real control | Created | NOT RUN |
| [11 UI VISUAL AND DESIGN SYSTEM TESTING](03-frontend-ui-ux/11-UI-VISUAL-AND-DESIGN-SYSTEM-TESTING.md) | 04, 08 | Compare hero, filter and evidence card computed styles to Futures Desk | Created | NOT RUN |
| [12 UX AND EXPLORATORY USABILITY TESTING](03-frontend-ui-ux/12-UX-AND-EXPLORATORY-USABILITY-TESTING.md) | 08, 11 | Find the journal from Account and return with browser Back | Created | NOT RUN |
| [13 RESPONSIVE LAYOUT AND MOBILE TESTING](03-frontend-ui-ux/13-RESPONSIVE-LAYOUT-AND-MOBILE-TESTING.md) | 11–12 | Complete navigation and a filter at each specified viewport | Created | NOT RUN |
| [14 ACCESSIBILITY AND KEYBOARD TESTING](03-frontend-ui-ux/14-ACCESSIBILITY-AND-KEYBOARD-TESTING.md) | 11–13 | Open the command dialog from keyboard and restore focus on Escape | Created | NOT RUN |
| [15 CROSS BROWSER AND DEVICE COMPATIBILITY](03-frontend-ui-ux/15-CROSS-BROWSER-AND-DEVICE-COMPATIBILITY.md) | 13–14 | Repeat the same navigation journey in Chromium and Firefox | Created | NOT RUN |
| [16 ALL TABS AND ALL ROUTES TESTING](04-website-content/16-ALL-TABS-AND-ALL-ROUTES-TESTING.md) | 01, 08, 15 | Visit every manifest route and operate visible top-level and nested tabs | Created | NOT RUN |
| [17 NAVIGATION LINKS SEARCH AND SEO TESTING](04-website-content/17-NAVIGATION-LINKS-SEARCH-AND-SEO-TESTING.md) | 16 | Search for a known lesson and follow its canonical result | Created | NOT RUN |
| [18 ICT ACADEMY CONTENT AND CURRICULUM TESTING](04-website-content/18-ICT-ACADEMY-CONTENT-AND-CURRICULUM-TESTING.md) | 02, 16–17 | Trace one lesson attribution and watch URL back to its catalog ID | Created | NOT RUN |
| [19 LEARNING WORKSPACE AND ASSESSMENT TESTING](04-website-content/19-LEARNING-WORKSPACE-AND-ASSESSMENT-TESTING.md) | 18 | Complete an assessment and compare score and progress after reload | Created | NOT RUN |
| [20 CHARTS PRACTICE REPLAY AND SIMULATION TESTING](04-website-content/20-CHARTS-PRACTICE-REPLAY-AND-SIMULATION-TESTING.md) | 18–19 | Advance a deterministic replay one bar and record visible candle time | Created | NOT RUN |
| [21 API CONTRACT AND BACKEND TESTING](05-data-and-financial/21-API-CONTRACT-AND-BACKEND-TESTING.md) | 04, 07 | Compare a successful provider fixture with gateway response and UI | Created | NOT RUN |
| [22 FINANCIAL DATA ACCURACY AND PROVENANCE TESTING](05-data-and-financial/22-FINANCIAL-DATA-ACCURACY-AND-PROVENANCE-TESTING.md) | 21 | Compare one displayed observation with a dated source fixture including units | Created | NOT RUN |
| [23 FUTURES CONTRACTS SESSIONS AND CALENDAR TESTING](05-data-and-financial/23-FUTURES-CONTRACTS-SESSIONS-AND-CALENDAR-TESTING.md) | 21–22 | Compare session open and close to a dated exchange calendar fixture | Created | NOT RUN |
| [24 STRATEGY LAB AND FINANCIAL CALCULATION TESTING](05-data-and-financial/24-STRATEGY-LAB-AND-FINANCIAL-CALCULATION-TESTING.md) | 05, 22–23 | Check long and short fixture P&L against independent tick arithmetic | Created | NOT RUN |
| [25 PERSONAL WORKSPACE JOURNAL AND ANALYTICS TESTING](05-data-and-financial/25-PERSONAL-WORKSPACE-JOURNAL-AND-ANALYTICS-TESTING.md) | 08, 24 | Create two fixture trades and reconcile summary totals by hand | Created | NOT RUN |
| [26 SUPABASE DATABASE SCHEMA AND RLS TESTING](06-database-and-security/26-SUPABASE-DATABASE-SCHEMA-AND-RLS-TESTING.md) | 01, 04 | Check intended owner read and update in disposable SQL fixtures | Created | NOT RUN |
| [27 AUTHENTICATION AUTHORIZATION AND SESSION TESTING](06-database-and-security/27-AUTHENTICATION-AUTHORIZATION-AND-SESSION-TESTING.md) | 26 | Sign in and sign out with the supported disposable staging flow | Created | NOT RUN |
| [28 DATA PERSISTENCE SYNC AND CONCURRENCY TESTING](06-database-and-security/28-DATA-PERSISTENCE-SYNC-AND-CONCURRENCY-TESTING.md) | 25–27 | Sync a fixture record and compare revision on a second session of its owner | Created | NOT RUN |
| [29 SECURITY VULNERABILITY AND PRIVACY TESTING](06-database-and-security/29-SECURITY-VULNERABILITY-AND-PRIVACY-TESTING.md) | 03, 21, 26–28 | Trace note rendering to allowed DOM operations and inspect plain-text rendering | Created | NOT RUN |
| [30 OFFLINE PWA BACKUP AND RECOVERY TESTING](06-database-and-security/30-OFFLINE-PWA-BACKUP-AND-RECOVERY-TESTING.md) | 27–29 | Export disposable notes then restore into an empty profile and compare IDs | Created | NOT RUN |
| [31 FRONTEND PERFORMANCE AND RESOURCE TESTING](07-performance-and-infrastructure/31-FRONTEND-PERFORMANCE-AND-RESOURCE-TESTING.md) | 10, 13, 15 | Measure cold and warm navigation to Charts with identical hardware and fixtures | Created | NOT RUN |
| [32 LOAD STRESS SPIKE AND ENDURANCE TESTING](07-performance-and-infrastructure/32-LOAD-STRESS-SPIKE-AND-ENDURANCE-TESTING.md) | 21, 31 | Measure fixed low concurrency against a local deterministic provider stub | Created | NOT RUN |
| [33 RELIABILITY RESILIENCE AND FAILURE TESTING](07-performance-and-infrastructure/33-RELIABILITY-RESILIENCE-AND-FAILURE-TESTING.md) | 21, 30–32 | Recover from one temporary fixture failure on a subsequent permitted attempt | Created | NOT RUN |
| [34 CLOUDFLARE WORKERS KV AND GATEWAY TESTING](07-performance-and-infrastructure/34-CLOUDFLARE-WORKERS-KV-AND-GATEWAY-TESTING.md) | 21, 33 | Verify Worker bindings and render a known fixture through the gateway | Created | NOT RUN |
| [35 VERCEL DEPLOYMENT AND ENVIRONMENT TESTING](07-performance-and-infrastructure/35-VERCEL-DEPLOYMENT-AND-ENVIRONMENT-TESTING.md) | 04, 34 | Compare a preview manifest revision with the expected commit | Created | NOT RUN |
| [36 GITHUB ACTIONS CICD AND TEST AUTOMATION](08-delivery-and-production/36-GITHUB-ACTIONS-CICD-AND-TEST-AUTOMATION.md) | 04, 10, 35 | Match both cutover jobs to their revision-bound artifacts | Created | NOT RUN |
| [37 DOCUMENTATION CONFIGURATION AND CONTENT PRESERVATION](08-delivery-and-production/37-DOCUMENTATION-CONFIGURATION-AND-CONTENT-PRESERVATION.md) | 02, 18, 36 | Compare baseline and candidate learning ID sets | Created | NOT RUN |
| [38 REPOSITORY WIDE BUG TRIAGE AND FIX VERIFICATION](08-delivery-and-production/38-REPOSITORY-WIDE-BUG-TRIAGE-AND-FIX-VERIFICATION.md) | 01–37 | Replay one verified historical defect on the affected entry point | Created | NOT RUN |
| [39 FULL SYSTEM ACCEPTANCE AND UAT](08-delivery-and-production/39-FULL-SYSTEM-ACCEPTANCE-AND-UAT.md) | 01–38 | Complete a learner and a journal user journey using disposable data | Created | NOT RUN |
| [40 FINAL PRODUCTION VERIFICATION AND RELEASE QA](08-delivery-and-production/40-FINAL-PRODUCTION-VERIFICATION-AND-RELEASE-QA.md) | 01–39 | Match deployed revision and route manifest to the reviewed release | Created | NOT RUN |

For each row, record dated events separately: documentation created, testing started, testing completed, bugs identified, bugs fixed, fixes verified, PR opened, PR merged, production verified. Attach issue numbers and counts to findings, before/after SHA to verification, and deployed version to production. Initialize event fields as pending until evidence exists. Zero findings is valid only for an executed scope.

## Environments, methods and risk

1. On a clean Linux checkout, pin the base and preserve standard and cutover builds separately. Use Python unittest, Node tests, structural validation and the existing GitHub workflow before adding tools. Use stable clocks and synthetic datasets. Save evidence outside build inputs.
2. Use PostgreSQL 17 disposable fixtures for migration, grant, concurrency and recovery assertions. Hosted authentication needs two ordinary disposable sessions, separate browser profiles and a verified staging project, Worker/KV and frontend origin. Keep test inbox access and secrets outside reports.
3. Use black-box journeys for user-visible outcomes, white-box review for generators and calculations, and gray-box contracts for API, persistence and sync. Exercise positive, negative, boundary, equivalence-class, decision-table and state-transition cases. Pair automated regression with exploratory passes at normal entry points.
4. Prioritize private data isolation, irreversible data changes and incorrect financial results, then broken journeys, accessibility, stale data and visual defects. Define input units and a reference result before calculating. Use local stubs for upstream failures and bounded performance work. Use defensive source review, policy assertions and benign synthetic fixtures for security controls. Follow [the private reporting process](../../SECURITY.md) for sensitive findings.
5. Keep all work within existing free resources. Human usability, assistive technology, physical-device observations and release authorization require identified participants. Mark unavailable checks BLOCKED or HUMAN REVIEW. A simulated device result retains its browser-emulation label.

## Defects, review and release

Classify P0 catastrophic loss, exposure or outage; P1 major journey, auth or financial failure; P2 material incorrect or inaccessible behavior; P3 limited defect; P4 evidenced improvement. Capture expected/actual result, revision, environment, route and user impact. Reproduce ordinary functional defects with synthetic data, trace the first incorrect transformation, fix its owner, add a regression and repeat the original entry point. Compare neighboring features, stable IDs and both cutover modes.

Search open and closed issues and PRs by root cause before filing. Start a focused branch from the current default branch, attach redacted before/after evidence and exact commands, and open a PR for manual merge. Use a closing reference only for a fully verified fix. Preserve separate statuses for local verification, CI, merge, preview and production.

A release candidate needs zero open P0/P1 defects, reconciled remaining findings, passing required CI, financial, owner-isolation, content, route, browser, accessibility and deployment-parity checks. Run the acceptance validator on genuine revision-bound records. Use NOT READY or BLOCKED when applicable, then READY FOR REVIEW, READY FOR STAGING and READY FOR AUTHORIZED PRODUCTION RELEASE as their evidence becomes available. Only assign PRODUCTION VERIFIED after separately authorized deployment, independently checked runtime identity, read-only journeys, matching migration evidence and recorded rollback targets.

## Baseline test and migration index

The repository contains 62 files under `tests/` and 20 tracked migrations. Use these links to resolve suite ownership at the inventory revision.

- [supabase/migrations/20261108072919_finance_intelligence_os_initial_schema.sql](../../supabase/migrations/20261108072919_finance_intelligence_os_initial_schema.sql)
- [supabase/migrations/20261108073059_create_profile_on_auth_signup.sql](../../supabase/migrations/20261108073059_create_profile_on_auth_signup.sql)
- [supabase/migrations/20261108073153_seed_legacy_unverified_contract_specs.sql](../../supabase/migrations/20261108073153_seed_legacy_unverified_contract_specs.sql)
- [supabase/migrations/20261108092458_restrict_profile_trigger_function_execution.sql](../../supabase/migrations/20261108092458_restrict_profile_trigger_function_execution.sql)
- [supabase/migrations/20261108094155_add_missing_foreign_key_indexes.sql](../../supabase/migrations/20261108094155_add_missing_foreign_key_indexes.sql)
- [supabase/migrations/20261108134935_add_economic_observations_and_ingestion_runs.sql](../../supabase/migrations/20261108134935_add_economic_observations_and_ingestion_runs.sql)
- [supabase/migrations/20261108140821_deny_browser_access_to_ingestion_runs.sql](../../supabase/migrations/20261108140821_deny_browser_access_to_ingestion_runs.sql)
- [supabase/migrations/20261108144106_add_lesson_progress_data.sql](../../supabase/migrations/20261108144106_add_lesson_progress_data.sql)
- [supabase/migrations/20261108151112_add_strategy_backtest_runs_and_trades.sql](../../supabase/migrations/20261108151112_add_strategy_backtest_runs_and_trades.sql)
- [supabase/migrations/20261108161355_add_cloud_workspace_notes_and_alert_events.sql](../../supabase/migrations/20261108161355_add_cloud_workspace_notes_and_alert_events.sql)
- [supabase/migrations/20261108162550_add_idempotent_legacy_trade_import.sql](../../supabase/migrations/20261108162550_add_idempotent_legacy_trade_import.sql)
- [supabase/migrations/20261108163000_add_workspace_composite_fk_indexes.sql](../../supabase/migrations/20261108163000_add_workspace_composite_fk_indexes.sql)
- [supabase/migrations/20261119125044_add_cot_report_observations.sql](../../supabase/migrations/20261119125044_add_cot_report_observations.sql)
- [supabase/migrations/20261119125110_complete_private_workspace_records.sql](../../supabase/migrations/20261119125110_complete_private_workspace_records.sql)
- [supabase/migrations/20261120110000_add_futures_market_observations.sql](../../supabase/migrations/20261120110000_add_futures_market_observations.sql)
- [supabase/migrations/20261126120000_preserve_economic_observation_revisions.sql](../../supabase/migrations/20261126120000_preserve_economic_observation_revisions.sql)
- [supabase/migrations/20261126130000_gate_direct_fred_reads.sql](../../supabase/migrations/20261126130000_gate_direct_fred_reads.sql)
- [supabase/migrations/20261127120000_require_futures_display_expiry.sql](../../supabase/migrations/20261127120000_require_futures_display_expiry.sql)
- [supabase/migrations/20261129123000_index_journal_trade_source_backtest.sql](../../supabase/migrations/20261129123000_index_journal_trade_source_backtest.sql)
- [supabase/migrations/20261204120000_add_private_learning_sync.sql](../../supabase/migrations/20261204120000_add_private_learning_sync.sql)
- [tests/check_learning_cloud_concurrency.py](../../tests/check_learning_cloud_concurrency.py)
- [tests/contract-specs-ui.test.mjs](../../tests/contract-specs-ui.test.mjs)
- [tests/data-health.test.mjs](../../tests/data-health.test.mjs)
- [tests/database_contracts.sql](../../tests/database_contracts.sql)
- [tests/ict-lab.test.mjs](../../tests/ict-lab.test.mjs)
- [tests/ict-practice-state.test.mjs](../../tests/ict-practice-state.test.mjs)
- [tests/learning_cloud_contracts.sql](../../tests/learning_cloud_contracts.sql)
- [tests/no-key-nyfed-funding.test.mjs](../../tests/no-key-nyfed-funding.test.mjs)
- [tests/official-news.test.mjs](../../tests/official-news.test.mjs)
- [tests/public-shell.test.mjs](../../tests/public-shell.test.mjs)
- [tests/repository-audit-frontend-smoke.test.mjs](../../tests/repository-audit-frontend-smoke.test.mjs)
- [tests/sec-edgar.test.mjs](../../tests/sec-edgar.test.mjs)
- [tests/test_academy_assessment.mjs](../../tests/test_academy_assessment.mjs)
- [tests/test_academy_assessments_catalog.py](../../tests/test_academy_assessments_catalog.py)
- [tests/test_academy_assignment.mjs](../../tests/test_academy_assignment.mjs)
- [tests/test_academy_assignments_catalog.py](../../tests/test_academy_assignments_catalog.py)
- [tests/test_academy_journal.mjs](../../tests/test_academy_journal.mjs)
- [tests/test_academy_notebook.mjs](../../tests/test_academy_notebook.mjs)
- [tests/test_academy_progress.mjs](../../tests/test_academy_progress.mjs)
- [tests/test_academy_scenarios.mjs](../../tests/test_academy_scenarios.mjs)
- [tests/test_academy_tool_example.mjs](../../tests/test_academy_tool_example.mjs)
- [tests/test_academy_video_verification.py](../../tests/test_academy_video_verification.py)
- [tests/test_account_home.mjs](../../tests/test_account_home.mjs)
- [tests/test_audit_internal_links.py](../../tests/test_audit_internal_links.py)
- [tests/test_build.py](../../tests/test_build.py)
- [tests/test_chart_practice.mjs](../../tests/test_chart_practice.mjs)
- [tests/test_content_identity.py](../../tests/test_content_identity.py)
- [tests/test_contract_lifecycle.py](../../tests/test_contract_lifecycle.py)
- [tests/test_cot_contracts.mjs](../../tests/test_cot_contracts.mjs)
- [tests/test_economic_calendar.mjs](../../tests/test_economic_calendar.mjs)
- [tests/test_economic_gateway.mjs](../../tests/test_economic_gateway.mjs)
- [tests/test_free_api_docs.py](../../tests/test_free_api_docs.py)
- [tests/test_frontend_smoke.mjs](../../tests/test_frontend_smoke.mjs)
- [tests/test_futures_market_observations.mjs](../../tests/test_futures_market_observations.mjs)
- [tests/test_futures_observations.mjs](../../tests/test_futures_observations.mjs)
- [tests/test_futures_risk_engine.mjs](../../tests/test_futures_risk_engine.mjs)
- [tests/test_ict_official_sources.py](../../tests/test_ict_official_sources.py)
- [tests/test_ict_roadmap.mjs](../../tests/test_ict_roadmap.mjs)
- [tests/test_ict_roadmap.py](../../tests/test_ict_roadmap.py)
- [tests/test_integration_setup.mjs](../../tests/test_integration_setup.mjs)
- [tests/test_internal_links.py](../../tests/test_internal_links.py)
- [tests/test_learning_backup.mjs](../../tests/test_learning_backup.mjs)
- [tests/test_learning_dashboard.mjs](../../tests/test_learning_dashboard.mjs)
- [tests/test_model_study.py](../../tests/test_model_study.py)
- [tests/test_news_contracts.mjs](../../tests/test_news_contracts.mjs)
- [tests/test_official_news.mjs](../../tests/test_official_news.mjs)
- [tests/test_practice_studio.mjs](../../tests/test_practice_studio.mjs)
- [tests/test_provider_health.mjs](../../tests/test_provider_health.mjs)
- [tests/test_provider_http.mjs](../../tests/test_provider_http.mjs)
- [tests/test_provider_schedule.mjs](../../tests/test_provider_schedule.mjs)
- [tests/test_public_search.mjs](../../tests/test_public_search.mjs)
- [tests/test_publisher_snapshot_expiry.mjs](../../tests/test_publisher_snapshot_expiry.mjs)
- [tests/test_qa_evidence.mjs](../../tests/test_qa_evidence.mjs)
- [tests/test_release_acceptance.py](../../tests/test_release_acceptance.py)
- [tests/test_resource_library.py](../../tests/test_resource_library.py)
- [tests/test_session_time.mjs](../../tests/test_session_time.mjs)
- [tests/test_strategy_backtest.mjs](../../tests/test_strategy_backtest.mjs)
- [tests/test_trade_journal.mjs](../../tests/test_trade_journal.mjs)
- [tests/test_treasury_yields.mjs](../../tests/test_treasury_yields.mjs)
- [tests/test_worker_news_routes.mjs](../../tests/test_worker_news_routes.mjs)
- [tests/test_world_bank.mjs](../../tests/test_world_bank.mjs)
- [tests/worker-smoke.test.mjs](../../tests/worker-smoke.test.mjs)

## Standalone execution prompt

When this Markdown file is the only assignment supplied, execute **Finance Intelligence OS · QA and bug-fix roadmap** for `WHIZZ444YT/WHIZZ444-YT-OS`. Start from the current GitHub default branch. The user will review and manually merge the finished PR. Carry the assignment through testing, issue triage, verified remediation, build, push and review handoff.

### 1. Establish the baseline and run the tests first

Verify the remote owner and repository, discover the default branch and record its full SHA. Use a clean checkout or worktree. Read applicable contribution rules and identify existing fixes in open PRs. Execute the 40 assignments in the coverage matrix in order. Resolve the linked files from the repository checkout; the user only needs to supply this roadmap. Pin each verified fix to its own reviewed revision, and avoid overlapping unmerged changes. If a dependent workstream needs a pending manual merge, record that dependency and continue independent work.

Build the standard and cutover artifacts. Inventory every generated route and nested tab, trace the implementation requirements to tests, then cover public, learner and two-owner private journeys. Reconcile all 40 case ledgers before release acceptance. For each case, record the fixture, action, expected outcome, observed outcome, revision and environment before editing. Record a missing prerequisite as BLOCKED with its reason. Keep a local baseline failure distinct from a hosted observation.

### 2. Identify and register confirmed issues

Triage the baseline results before changing the owning source. For every reproducible functional failure, identify the smallest ordinary user action or fixture that demonstrates the incorrect result. Search open and closed GitHub issues and PRs using route, symptom and component. Reuse the canonical issue and append new evidence, or **create a GitHub issue** for a distinct confirmed defect. Capture its number and URL. Include severity, affected entry point, SHA, sanitized evidence, expected versus actual behavior, user impact and a measurable acceptance criterion. Record upstream outages, missing credentials, improvements and product defects separately. Follow the repository’s private reporting process for sensitive findings; keep those details and references in the approved private review channel.

### 3. Fix the cause and add regression coverage

Create a focused branch from the verified base. Assign each defect to its owning generator, model, client, provider, database migration or delivery workflow. Add an assertion that exposes the baseline failure using a benign synthetic fixture. Implement the smallest complete fix in the maintained source, preserving stable content IDs, valid user records and supported fallback states. Re-run the failing case and capture its transition to PASS. Group changes sharing one cause; give independently reviewable fixes separate branches and PRs. Check outstanding PRs before duplicating a fix.

### 4. Build the candidate and verify the actual entry point

From the fixed checkout run `python3 scripts/build_site.py` and `python3 scripts/validate.py`. Run the Python and Node suites, both cutover builds, manifest parity and content identity checks, browser smoke and disposable database contracts. Use the repository workflows for their exact setup. Record commands, exit codes and before/after evidence. Recheck the original affected journey against the rebuilt candidate, including the adjacent success and failure paths. If an in-scope assertion or build fails, diagnose, fix and repeat. Record remaining environment blockers and keep unverified issues open. Production verification uses approved read-only checks.

### 5. Push the branch and open the manual-merge PR

Inspect `git status --short`, `git diff --check` and the staged diff. Stage only the verified fix, regression tests and required generated or evidence files. Commit with the affected component and issue number. Push the current feature branch with `git push -u origin HEAD`. Open a PR into the discovered default branch using the GitHub connector or CLI. Include the real issue number in a closing reference such as `Closes #123` (replace 123 with the issue actually resolved). Use a separate closing line for each fully verified issue; use a non-closing reference for partial work. For confidential fixes follow the private review route.

The PR must identify the base and head SHA, exact test commands, before/after results, changed files, build result, evidence, remaining risks and rollback. Inspect CI on the pushed head; fix attributable failures, push again and report pending or blocked checks accurately. Keep the PR open for **manual merge**. Leave auto-merge disabled and the issue open for GitHub to close when the reviewed PR merges into the default branch.

### 6. Return an auditable result

Report the tested scope, case outcomes, each canonical issue and root cause, verified fix, regression test, final build, branch, head SHA, clickable PR, CI status and unresolved items. State separately whether the change is pushed, merged or deployed. If the complete executed scope finds zero defects, report counts and evidence. A genuine coverage gap may warrant a test-only PR; a clean run with no repository changes requires neither a fabricated issue nor an empty commit.
