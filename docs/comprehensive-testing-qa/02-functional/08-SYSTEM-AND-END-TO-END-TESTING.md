# 08 · System and end to end testing

## 1. Document metadata

| Field | Value |
|---|---|
| Category / execution priority | functional / Normal |
| Audit baseline | `main` at `8ea0ff6106e6c1e1dbde6227a627d9e645c82bdf` |
| Inputs from earlier workstreams | 06–07 |
| Objective | Create a disposable note through Academy then reopen it after refresh. |
| Deliverables | Case ledger, evidence, verified fixes and regression coverage, reviewable PR for changes. |

## 2. Autonomous agent role

Own system and end to end testing from baseline inspection through manual-review handoff. Recheck the default branch, current SHA, repository contribution guidance, existing issues and pending changes before editing.

## 3. Project context

Finance Intelligence OS builds a static futures research and education site from Python generators, HTML and browser modules. Vercel serves the frontend, a Cloudflare Worker and KV supply public data, and Supabase stores owner-scoped records. Use the lockfile, existing free-tier resources and disposable fixtures. Repository: https://github.com/WHIZZ444YT/WHIZZ444-YT-OS.

## 4. Testing scope

Test complete user journeys across the entire application.

### Learning journey

1. Open ICT Academy.
2. Select a learning module.
3. Open a lesson.
4. Open a learning resource.
5. Complete a checkpoint.
6. Save personal notes.
7. Complete a quiz.
8. Submit an assignment.
9. Complete a practice exercise.
10. Review learning progress.
11. Reload the application.
12. Verify that the appropriate state persists.

### Research journey

1. Open Futures Desk.
2. Select a futures instrument.
3. Inspect contract specifications.
4. Open Charts.
5. Review relevant sessions.
6. Review macroeconomic data.
7. Review COT positioning.
8. Save a research note.

### Trading workspace journey

1. Sign in using an authorized test account.
2. Create a test trade record.
3. Attach permitted test evidence.
4. Edit the record.
5. Review performance analytics.
6. Export records.
7. Verify ownership and persistence.

### Account and recovery journey

- Sign in.
- Session refresh.
- Sign out.
- Guest-to-account migration.
- Offline-to-online recovery.
- Cloud synchronization.
- Backup and restore.

Use Playwright or the existing browser testing infrastructure.

Add end-to-end regression tests for important workflows.

## 5. Existing implementation

Start at [assets/academy-notebook.mjs](../../../assets/academy-notebook.mjs). Follow its actual callers, build inputs and rendered route or infrastructure job. Record the owning source and generated artifact separately. Confirm the route against the candidate manifest.

## 6. Existing test inventory

Start with [tests/test_academy_notebook.mjs](../../../tests/test_academy_notebook.mjs). Named baseline checks include `notebook Markdown links admit HTTPS and rooted internal references`. Record the part of each journey covered by this suite and the remaining integration or manual observations.

## 7. Environment

Use a clean checkout of the candidate and the Linux/Bash toolchain from [.github/workflows/quality.yml](../../../.github/workflows/quality.yml). Build a fresh local artifact. For hosted checks, record the preview SHA, frontend origin, Worker version and staging project identifier. Private journeys require two authorized disposable owners with independent browser profiles and synthetic records. Record unavailable prerequisites as BLOCKED and continue independent cases.

## 8. Method

Use the normal entry point for the first observation and the owning module for diagnosis. Freeze time, data and build mode where relevant. Record the expected result independently before observing actual output. Expand each scope item into a case or record a justified N/A. Repeat observations on the fixed revision under identical conditions.

## 9. Detailed test cases

All rows concern **system and end to end testing** and inherit the priority above. Start with the repository fixture in section 6 on a freshly built baseline. For each row, record the exact input or state, perform the action, capture the observable result, and compare it to the stated contract. Automate at the source boundary in section 5 and verify the user-facing or operational result separately.

| Case | Method | Input and action | Assertion |
|---|---|---|---|
| 08.1 | Positive | Create a disposable note through Academy then reopen it after refresh. | Saved note body and ID survive refresh. |
| 08.2 | Negative / recovery | Interrupt a save and inspect draft recovery feedback. | The unsaved body remains recoverable or the user receives an explicit failure. |
| 08.3 | Boundary / transition | Open two tabs on the same note and verify the displayed revision. | A stale tab cannot silently replace the acknowledged revision. |

**Workstream oracle.** The reopened note retains its ID and body; conflicts and unsaved drafts have visible recovery.

## 10. Positive testing

Create a disposable note through Academy then reopen it after refresh. Save the input and observable result as the control for subsequent cases.

## 11. Negative testing

Interrupt a save and inspect draft recovery feedback. Check the diagnostic, retained valid state and available recovery action.

## 12. Boundary and edge cases

Open two tabs on the same note and verify the displayed revision. Record observations on both sides of the boundary, including the last valid state.

## 13. Bug detection

Record the affected component, environment, commit, exact steps, expected and actual result, user impact and frequency. Classify by impact: P0 critical exposure, loss or outage; P1 major journey or financial error; P2 significant incorrect behavior; P3 limited defect; P4 evidenced improvement. Distinguish an invalid fixture or upstream outage from an application defect.

## 14. Root cause analysis

Trace the first divergence from the section 9 oracle through input, transformation and presentation. Reduce to one deterministic fixture. Compare the same case on the base and candidate. Identify the owning function, policy, template or workflow step and explain which contract failed.

## 15. Bug fixing

Change the maintained owner of the failure, regenerate affected outputs using the normal build and preserve stable IDs and existing data. Review callers and the error path. For a data change, document forward recovery and test it on a disposable copy.

## 16. Regression testing

Add the smallest durable assertion covering the original failure to the closest existing suite. Show it fails against the pre-fix implementation and passes on the fix. Rerun adjacent cases, both relevant build modes and the original entry point. Record independent new failures separately.

## 17. Commands

Run at the repository root. Use a fresh temporary directory per run. Keep exit status and output for each command. The browser block starts the local server on port 8798 and requires a free port. 

```bash
set -euo pipefail
QA_TMP=$(mktemp -d)
git rev-parse HEAD
python3 scripts/build_site.py
node --test tests/test_academy_notebook.mjs
npm install --prefix "$QA_TMP/ui" --no-audit --no-fund playwright@1.56.1
"$QA_TMP/ui/node_modules/.bin/playwright" install --with-deps chromium firefox
python3 scripts/serve_public_ui.py &
server_pid=$!
trap 'kill "$server_pid" 2>/dev/null || true' EXIT
for attempt in {1..20}; do curl -fsS http://127.0.0.1:8798/ -o /dev/null && break; sleep 1; done
node scripts/check_public_ui.mjs "$QA_TMP/ui" "$QA_TMP/screens"
node scripts/check_browser_compat.mjs "$QA_TMP/ui" firefox
python3 scripts/validate.py
```

## 18. GitHub issues

Search open and recently closed issues and PRs by route, failure signature and owner. Update the canonical item or file one verified distinct defect. Include sanitized evidence, severity, source SHA, expected/actual results, impact, root cause and regression case. For sensitive findings use [SECURITY.md](../../../SECURITY.md) and private review.

## 19. Branch and pull request

Start a focused `qa/08-system-and-end` branch from the verified default branch. Check overlapping unmerged work before editing. Commit and push the reviewed changes. Open a PR for manual merge describing scope, baseline, root cause, affected files, before/after results, CI, content preservation, limitations and rollback. Use `Closes #N` for a fully resolved issue. Record the real PR URL. A clean run may yield evidence only.

## 20. Security and preservation

Keep secrets, user records and private diagnostics out of artifacts. Preserve financial units, provenance, educational attribution, URLs, stable IDs, private data and fallback states. Use approved local or staging fixtures. Production verification is read-only. Keep provider calls within documented free limits.

## 21. Acceptance criteria

Account for every scope item and every case ID. Require the stated oracle for PASS, a reproducible failure plus a passing retest for FIXED, and an explicit owner for unresolved defects. Escalate open P0/P1 findings before recommending release. A blocked mandatory check keeps its gate open.

## 22. Required evidence

Capture base and final SHA, command lines, exit codes, fixture IDs, expected and actual output, case status, and before/after artifacts. Attach redacted screenshots for UI observations and revision-bound logs for automated checks. Record browser, viewport, clock, source revision and environment when applicable.

## 23. Completion report

Report case totals and dispositions (PASS, FAIL, FIXED, BLOCKED, SKIPPED, NOT RUN, N/A, HUMAN REVIEW), bugs by severity, fixes retested, duplicates avoided and unresolved risks. List changed files, migrations, regression tests, build and CI results, limitations, human observations still needed, rollback, issue and PR links, merge status and deployment status separately.

## 24. Autonomous execution prompt

Act as the QA and implementation owner for **system and end to end testing** in https://github.com/WHIZZ444YT/WHIZZ444-YT-OS. Read this workstream, pin the actual base, inspect [assets/academy-notebook.mjs](../../../assets/academy-notebook.mjs) and [tests/test_academy_notebook.mjs](../../../tests/test_academy_notebook.mjs), prepare the environments above, and execute the complete scope. Start with “Create a disposable note through Academy then reopen it after refresh.” Add cases for uncovered scope. Capture evidence, diagnose confirmed defects, implement focused fixes, run the failing scenario and related regression suites, and verify the build. Review the diff, push verified changes, open a focused manual-review PR, and update the workstream tracker with the actual evidence. Record blockers and independent human sign-off explicitly. Leave merging and production changes to the authorized release process.
