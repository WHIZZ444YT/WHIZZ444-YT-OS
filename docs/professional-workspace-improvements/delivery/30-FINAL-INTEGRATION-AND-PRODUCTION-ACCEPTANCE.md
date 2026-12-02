# 30 · Final integration and production acceptance

## 1. Document metadata

| Field | Value |
|---|---|
| Repository and baseline | WHIZZ444YT/WHIZZ444-YT-OS · main · `3d21118dd3fa95e82b99d7d40d8d812443813a80` |
| Phase / version / priority | 8 / 1.0 / release gate |
| Direct prerequisites | 29 |
| Product surface | all released entry points |
| Deliverable | Reconcile phases 01–29 against merged code, run staging journeys, verify artifact identity and record independent production observations after authorized release. |

## 2. Autonomous agent role

Own final integration and production acceptance as the release and verification engineer for Finance Intelligence OS.

## 3. Task objective

Reconcile phases 01–29 against merged code, run staging journeys, verify artifact identity and record independent production observations after authorized release. Deliver the observable result through all released entry points.

## 4. Existing repository analysis

Release checklist and parity tooling provide a revision-bound handoff for production review. Primary source: `docs/RELEASE-CHECKLIST.md`. The website uses Python generation, static HTML and progressive JavaScript. Review the current default branch before editing generated surfaces.

## 5. Reference HTML extraction

analytics() and exportReport() are learner-facing outputs. Product sign-off needs reproducible checks tied to commits, fixtures and environments. Reference symbols: `analytics()`, `exportReport()`. These interaction requirements stand independently of the original reference file.

## 6. Exact feature requirements

Create the final integration and release verification document.

Verify:

- All planned implementation documents.
- All website tabs.
- All public routes.
- All private workspace routes.
- All existing ICT concepts.
- All playbooks.
- All Entry Models.
- All practice modules.
- All existing video links.
- All timestamp references.
- All podcasts.
- All mentor resources.
- All navigation links.
- All buttons.
- All search results.
- All notes features.
- All learning journal features.
- All trading journal features.
- All learning progress calculations.
- All assessment functionality.
- All synchronization behavior.
- All backup and restore functions.
- All financial research integrations.
- All responsive layouts.
- All accessibility requirements.
- All applicable security requirements.
- All infrastructure requirements.

Prepare a final acceptance report with:

- Completed features.
- Improved features.
- Preserved features.
- New features.
- Files changed.
- Database migrations.
- Test results.
- Deployment evidence.
- Unresolved limitations.
- Known risks.
- Rollback instructions.
- Final implementation status.

Do not claim production readiness if required verification remains incomplete.



## 7. Target UI/UX

| Context | Reading and interaction order |
|---|---|
| Desktop | Release identity → gate ledger → acceptance and rollback owners. Keep the selected detail adjacent to its controlling list when space permits. |
| Mobile | Stack the same sequence in document order. Put the back action and context before the detail. Reflow controls at 320px and preserve selection across rotation. |

Use this arrangement for evidence and review surfaces; changes to the public UI require a verified defect within this task. Maintain visible keyboard focus, reduced-motion behavior and a recoverable error state.

## 8. Route mapping

Entry and destination: **all released entry points**. An arrow marked proposed identifies a new destination. Existing aliases, fragments, query dispatch and canonical tags follow the current manifest. Resolve catalog placeholders to existing IDs before linking. Add navigation at the closest owning section. For private information, guard reads with the active session even when the HTML shell is public.

## 9. Source file mapping

- `docs/RELEASE-CHECKLIST.md` — primary inspection and integration point.
- `.github/workflows/release.yml` — related implementation or contract to preserve.
- `scripts/check_release_parity.py` — related implementation or contract to preserve.
- `scripts/write_qa_evidence.py` — related implementation or contract to preserve.


## 10. Frontend implementation specification

Reconcile phases 01–29 against merged code, run staging journeys, verify artifact identity and record independent production observations after authorized release. Derive displayed state from the underlying record or request. Announce asynchronous completion in a status region. Render user input as text. Keep descriptive anchors usable when enhancement fails. For data or verification phases, implement only the status and recovery surfaces required by this contract.

## 11. Backend implementation specification

Use established static build, gateway and account endpoints as applicable. This task introduces no new backend service.

## 12. Database specification

No new database migration belongs to this task. Preserve historical migrations and owner controls. Check dependent schemas read-only wherever this journey displays private data.

## 13. Data and state contracts

Acceptance ledger binds feature owner, PR, merged SHA, preview URL, condition, evidence and rollback owner.

Represent absent, loading, restricted, empty and failed observations distinctly. Retain route and content identity across refresh. Unknown input must leave existing state intact.

Separate candidate, staging and production observations. Record reviewers, timestamp, source SHA, build flags, manifest fingerprint and migration revision. Roll back frontend and Worker independently to verified prior versions if the affected journey fails. Database recovery is forward-only for rows written by a newer client until compatibility and export are verified.

## 14. Integration instructions

Start from all released entry points. Release checklist and parity tooling provide a revision-bound handoff for production review. Verify prerequisites 29 from merged behavior on the base branch. Use the verified source owners above and leave unrelated feature contracts to their assigned phase.

## 15. Step-by-step implementation

1. Check out the latest default branch, record its SHA and reproduce the current journey at the entry point. Capture IDs, URLs, visible actions and existing saved state.
2. Inspect `docs/RELEASE-CHECKLIST.md`, `.github/workflows/release.yml`, `scripts/check_release_parity.py`, `scripts/write_qa_evidence.py`. Confirm applicable dependencies and branch from the verified base.
3. Establish the contract in section 13 and write a focused regression for this condition: Missing staging isolation, owner sessions, or release parity marks affected gates blocked. Sign-off requires an evidence link for every mandatory gate.
4. Reconcile phases 01–29 against merged code, run staging journeys, verify artifact identity and record independent production observations after authorized release.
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

Run `python3 scripts/check_ict_watch_urls.py` for verified media placements.

Run `python3 scripts/check_clean_artifact.py` and `npm run worker:dry-run` for artifact and bundling verification.

Against disposable PostgreSQL 17 with the repository CI fixture, run `psql -v ON_ERROR_STOP=1 -h localhost -U postgres -d postgres -f tests/database_contracts.sql`.

## 19. Acceptance criteria

- Missing staging isolation, owner sessions, or release parity marks affected gates blocked. Sign-off requires an evidence link for every mandatory gate.
- From all released entry points, exercise every requirement in section 6. Record one expected and observed result per requirement, including missing input or unavailable data.
- Verify a 320px phone viewport and a desktop viewport, keyboard-only interaction, reload and back navigation. Capture the applicable evidence with route and commit.
- The phase passes when its specific checks and applicable CI jobs pass and the preservation comparison has no unexplained differences.

## 20. Preservation requirements

Preserve stable concept, playbook, exercise and tutorial IDs; exact video URLs, timestamps, source attribution and deep links; versioned progress, journal, notes and watchlists; existing trade/risk calculations and public provider behavior. Compare both cutover modes where a route is affected. Release checklist and parity tooling provide a revision-bound handoff for production review.

## 21. Rollback and recovery

Revert the scoped application commit or restore its previous static artifact. Preserve persisted records and legacy readers; retain backups and pending writes. Disable any incompatible new writer, restore access through the prior reader and test the entry point before re-enabling writes. For database changes, retain owner protections and use additive forward repair.

## 22. Completion report

Return base and head SHA, changed paths, entry point, before/after behavior, test commands and exit codes, evidence, preservation differences, unresolved limitations, rollback action and PR URL. Mark untested environments explicitly.

## 23. Embedded autonomous execution prompt

> Work as the implementation owner for WHIZZ444YT/WHIZZ444-YT-OS, task 30, Final integration and production acceptance. Read this supplied document in full. Check the latest default branch and dependencies 29. Inspect docs/RELEASE-CHECKLIST.md .github/workflows/release.yml scripts/check_release_parity.py scripts/write_qa_evidence.py, reuse existing behavior and create a dedicated branch. Reconcile phases 01–29 against merged code, run staging journeys, verify artifact identity and record independent production observations after authorized release. Implement sections 6–17, including accessible layouts, persistence, offline and error behavior where specified. Verify from all released entry points. Required regression: Missing staging isolation, owner sessions, or release parity marks affected gates blocked. Sign-off requires an evidence link for every mandatory gate. Preserve educational material, routes, financial calculations and private records. Run the specified tests, resolve defects, audit the diff, update documentation and report evidence. Commit, push and open one focused PR against the default branch for manual merge. Use a closing keyword only for a matching issue fully resolved. If a prerequisite blocks verified behavior, record the specific gap. Deliver working behavior and truthful status for every action.
