# 01 · Repository audit and reference extraction

## 1. Document metadata

| Field | Value |
|---|---|
| Repository and baseline | WHIZZ444YT/WHIZZ444-YT-OS · main · `3d21118dd3fa95e82b99d7d40d8d812443813a80` |
| Phase / version / priority | 0 / 1.0 / release gate |
| Direct prerequisites | None |
| Product surface | /academy/ + /account/ |
| Deliverable | Build twice, diff route and educational ID sets, trace each discrepancy to a generator, and capture a reproducible finding or explicitly record untested. |

## 2. Autonomous agent role

Own repository audit and reference extraction as the design systems engineer for Finance Intelligence OS.

## 3. Task objective

Build twice, diff route and educational ID sets, trace each discrepancy to a generator, and capture a reproducible finding or explicitly record untested. Deliver the observable result through /academy/ + /account/.

## 4. Existing repository analysis

route_manifest and public_navigation_groups define the inventory boundary. Compare emitted anchors and canonical tags in both cutover modes. Primary source: `scripts/build_site.py`. The website uses Python generation, static HTML and progressive JavaScript. Review the current default branch before editing generated surfaces.

## 5. Reference HTML extraction

The sidebar switches views through go(); dashboard() summarizes a fixed 30-day plan. Use deep-linkable destinations and independently inspect rendered controls. Reference symbols: `dashboard()`, `go()`. These interaction requirements stand independently of the original reference file.

## 6. Exact feature requirements

Prepare a complete technical audit and implementation baseline.

Identify:

- Existing reusable components.
- Existing design inconsistencies.
- Missing learning functionality.
- Duplicate routes.
- Conflicting navigation.
- Weak visual hierarchy.
- Inconsistent icon usage.
- Nonfunctional controls.
- Broken links.
- Mobile layout problems.
- Accessibility issues.
- Performance bottlenecks.
- Existing data storage and synchronization limitations.

Create a detailed reference-to-product mapping.

| Reference feature | Finance OS equivalent |
|---|---|
| Consulting dashboard | ICT learning dashboard |
| 30-day roadmap | Flexible ICT curriculum roadmap |
| My Notes | Lesson-specific ICT notebook |
| Learning Journal | Structured trading education journal |
| Practice Studio | ICT chart practice workspace |
| Client simulations | Futures market scenarios |
| Daily MCQ tests | Concept-specific assessments |
| Weekly tests | Module and periodic assessments |
| Practical assignment | Chart analysis assignment |
| Progress analytics | ICT learning analytics |
| Resource Library | Centralized educational resources |

Improve weaknesses rather than reproducing them.

For example:

- Preserve quiz attempt history instead of overwriting previous attempts.
- Use stable content IDs instead of array positions.
- Protect unsaved drafts during navigation.
- Add cloud synchronization where appropriate.
- Keep the learning journal separate from the trading performance journal.
- Distinguish actual learning completion from manually checked items.

Record the repository commit used for this analysis.

At 3d21118dd3fa95e82b99d7d40d8d812443813a80, the recursive Git tree contained 688 files. The live alpha manifest returned 466 routes, terminalCutover=false and the same full sourceCommit. The public Academy HTML returned HTTP 200. Source inspection and these HTTP observations do not certify visual layout, authentication, staging RLS or deployed database revision.

| Classification | Evidence and action |
|---|---|
| Existing | ict-lab/catalog.json contains 56 concepts, 10 modules, 10 playbooks, 6 practice modules, 11 podcasts and 10 mentors. ict-futures/data/ict-academy.json has 82 concept records and 10 tracks. These catalogs have different scopes; counts must not be summed as distinct concepts. |
| Improve | assets/academy-learning.js already maintains versioned progress and sync; add history and status without resetting existing completions. |
| Consolidate | scripts/build_ict_lab.py emits Academy and ICT Lab views from shared records. Its emit() treats the learn overview as canonical /academy/. Keep aliases and indexed canonical behavior. |
| New | Structured reflection history, durable graded retakes and annotation overlays are target contracts; reuse existing note, quiz and replay foundations. |
| Preserve | assets/account.js handles trades, lists, research, alerts and exports. assets/ict-practice-state.mjs guards concurrent replay decisions. sw.js caches a public shell using an explicit allowlist. |
| Deferred | Production database rollout, new market-data entitlements and hosted owner-isolation sign-off need separate verified deployment evidence. |

Open work at baseline: [#206](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/206) [Low][UI/UX] Reports reference copy still says issuer approval is pending after Apple pilot approval; [#205](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/205) [Low][Broken Link] Futures roadmap README links to a nonexistent BEA calendar report; [#204](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/204) [Low][UI/UX] Futures Desk mobile Menu label extends below the toggle border; [#202](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/202) [Medium][Accessibility] Contract tier badges and selected-contract context miss text contrast; [#201](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/201) [Medium][UI/UX] Daily Brief reports empty headlines and events before snapshots load; [#200](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/200) [Medium][Accessibility] Legacy terminal chart, sizing and tutorial actions have low contrast; [#199](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/199) [Medium][Accessibility] Futures Desk CFTC market names fade into the dark table; [#195](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/195) [High][Supabase] Track production revision-archive rollout through catalog verification; [#172](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/172) Verify Apple EDGAR staging snapshot before production activation. The open-PR search returned no matches at capture. Recheck before implementing a related change. A ticket is a reported observation; reproduce it on the implementation SHA before labeling it current.

The reference file supplied as data_consulting_academy (1).html was read through its closing script and HTML tags. dashboard(), roadmap(), renderDay() and dayPanel() compose a dashboard, day grid and tabbed workspace. saveCheckpoint(), saveNotes() and saveAssignment() persist per-day responses; renderDay() replaces unsaved input markup. submitQuiz() stores one score per day and resetQuiz() removes it. journal() stores a single string. analytics() derives weak areas from scores below 60. exportData()/exportReport() download JSON and CSV. loadState() recovers parse errors with an empty object model; save() has no quota-error handling. go() switches in-memory views. Translate the flows to stable content IDs, protected drafts, immutable attempts, multiple reflections, real routes, bounded sync and verified source links. The source CSS has breakpoints at 1050, 760 and 380px. Function behavior is from source inspection, not a browser run of the reference.

## 7. Target UI/UX

| Context | Reading and interaction order |
|---|---|
| Desktop | Evidence index → route family → observation and source. Keep the selected detail adjacent to its controlling list when space permits. |
| Mobile | Stack the same sequence in document order. Put the back action and context before the detail. Reflow controls at 320px and preserve selection across rotation. |

Use this arrangement for evidence and review surfaces; changes to the public UI require a verified defect within this task. Maintain visible keyboard focus, reduced-motion behavior and a recoverable error state.

## 8. Route mapping

Entry and destination: **/academy/ + /account/**. An arrow marked proposed identifies a new destination. Existing aliases, fragments, query dispatch and canonical tags follow the current manifest. Resolve catalog placeholders to existing IDs before linking. Add navigation at the closest owning section. For private information, guard reads with the active session even when the HTML shell is public.

## 9. Source file mapping

- `scripts/build_site.py` — primary inspection and integration point.
- `scripts/build_route_manifest.py` — related implementation or contract to preserve.
- `docs/ARCHITECTURE.md` — related implementation or contract to preserve.
- `tests/test_build.py` — related implementation or contract to preserve.


## 10. Frontend implementation specification

Build twice, diff route and educational ID sets, trace each discrepancy to a generator, and capture a reproducible finding or explicitly record untested. Derive displayed state from the underlying record or request. Announce asynchronous completion in a status region. Render user input as text. Keep descriptive anchors usable when enhancement fails. For data or verification phases, implement only the status and recovery surfaces required by this contract.

## 11. Backend implementation specification

Use established static build, gateway and account endpoints as applicable. This task introduces no new backend service.

## 12. Database specification

No new database migration belongs to this task. Preserve historical migrations and owner controls. Check dependent schemas read-only wherever this journey displays private data.

## 13. Data and state contracts

Group the inventory by route family, canonical target, generator, content ID and private/public status.

Represent absent, loading, restricted, empty and failed observations distinctly. Retain route and content identity across refresh. Unknown input must leave existing state intact.

## 14. Integration instructions

Start from /academy/ + /account/. route_manifest and public_navigation_groups define the inventory boundary. Compare emitted anchors and canonical tags in both cutover modes. Capture source SHA, generated manifest and public/private access boundaries first. Use the verified source owners above and leave unrelated feature contracts to their assigned phase.

## 15. Step-by-step implementation

1. Check out the latest default branch, record its SHA and reproduce the current journey at the entry point. Capture IDs, URLs, visible actions and existing saved state.
2. Inspect `scripts/build_site.py`, `scripts/build_route_manifest.py`, `docs/ARCHITECTURE.md`, `tests/test_build.py`. Confirm applicable dependencies and branch from the verified base.
3. Establish the contract in section 13 and write a focused regression for this condition: One orphaned link fixture is reported with source and destination; a legacy alias with a valid target passes.
4. Build twice, diff route and educational ID sets, trace each discrepancy to a generator, and capture a reproducible finding or explicitly record untested.
5. Integrate the actual data path, navigation, responsive layout and failure recovery. Exercise keyboard, narrow viewport and reload.
6. Run section 18 and compare preservation baselines. Repair regressions, update the relevant documentation and submit one focused PR.

## 16. Security and privacy

Escape generated labels and validate external URLs. Preserve CSP, public/private separation, gateway entitlement controls and existing authentication. Use disposable fixtures for testing.

## 17. Performance

Reuse the shared static shell and existing assets; collect before/after timings on the same route and device profile. Avoid duplicate fetches and remove listeners or timers when leaving a view. Disclose field-measurement gaps separately from laboratory evidence.

## 18. Testing commands

From the repository root on the CI Linux runtime:

```sh
npm ci
python3 scripts/build_site.py
python3 -m unittest discover -s tests -v
node --test tests/*.mjs
python3 scripts/validate.py
python3 scripts/audit_internal_links.py
```

For the reviewed staging origin and SHA, run the following in the CI Linux shell with FRONTEND_ORIGIN, EXPECTED_SHA and WORKER_ORIGIN supplied by that environment. Generate the expected manifest from the corresponding commit.

```sh
npm run smoke:frontend -- "$FRONTEND_ORIGIN" "$EXPECTED_SHA" dist/route-manifest.json
npm run smoke:worker -- "$WORKER_ORIGIN"
```

For parity, build with ICT_TERMINAL_CUTOVER=0, copy dist/route-manifest.json to a temporary standard-routes.json, rebuild with ICT_TERMINAL_CUTOVER=1 and run `python3 scripts/check_release_parity.py "$TMPDIR/standard-routes.json" dist/route-manifest.json` using the same temporary directory. For the Chromium runner use the Playwright install, local server on port 8798 and two directory arguments shown in .github/workflows/quality.yml. Unavailable environments are recorded as blocked.


Run `python3 scripts/check_clean_artifact.py` and `npm run worker:dry-run` for artifact and bundling verification.


## 19. Acceptance criteria

- One orphaned link fixture is reported with source and destination; a legacy alias with a valid target passes.
- From /academy/ + /account/, exercise every requirement in section 6. Record one expected and observed result per requirement, including missing input or unavailable data.
- Verify a 320px phone viewport and a desktop viewport, keyboard-only interaction, reload and back navigation. Capture the applicable evidence with route and commit.
- The phase passes when its specific checks and applicable CI jobs pass and the preservation comparison has no unexplained differences.

## 20. Preservation requirements

Preserve stable concept, playbook, exercise and tutorial IDs; exact video URLs, timestamps, source attribution and deep links; versioned progress, journal, notes and watchlists; existing trade/risk calculations and public provider behavior. Compare both cutover modes where a route is affected. route_manifest and public_navigation_groups define the inventory boundary. Compare emitted anchors and canonical tags in both cutover modes.

## 21. Rollback and recovery

Revert the scoped application commit or restore its previous static artifact. Preserve persisted records and legacy readers; retain backups and pending writes. Disable any incompatible new writer, restore access through the prior reader and test the entry point before re-enabling writes. For database changes, retain owner protections and use additive forward repair.

## 22. Completion report

Return base and head SHA, changed paths, entry point, before/after behavior, test commands and exit codes, evidence, preservation differences, unresolved limitations, rollback action and PR URL. Mark untested environments explicitly.

## 23. Embedded autonomous execution prompt

> Work as the implementation owner for WHIZZ444YT/WHIZZ444-YT-OS, task 01, Repository audit and reference extraction. Read this supplied document in full. Check the latest default branch and dependencies None. Inspect scripts/build_site.py scripts/build_route_manifest.py docs/ARCHITECTURE.md tests/test_build.py, reuse existing behavior and create a dedicated branch. Build twice, diff route and educational ID sets, trace each discrepancy to a generator, and capture a reproducible finding or explicitly record untested. Implement sections 6–17, including accessible layouts, persistence, offline and error behavior where specified. Verify from /academy/ + /account/. Required regression: One orphaned link fixture is reported with source and destination; a legacy alias with a valid target passes. Preserve educational material, routes, financial calculations and private records. Run the specified tests, resolve defects, audit the diff, update documentation and report evidence. Commit, push and open one focused PR against the default branch for manual merge. Use a closing keyword only for a matching issue fully resolved. If a prerequisite blocks verified behavior, record the specific gap. Deliver working behavior and truthful status for every action.
