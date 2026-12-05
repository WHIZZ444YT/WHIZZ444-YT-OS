# 38 · Repository wide bug triage and fix verification

## 1. Document metadata

| Field | Value |
|---|---|
| Category / execution priority | delivery and production / High |
| Audit baseline | `main` at `8ea0ff6106e6c1e1dbde6227a627d9e645c82bdf` |
| Inputs from earlier workstreams | 01–37 |
| Objective | Replay one verified historical defect on the affected entry point. |
| Deliverables | Case ledger, evidence, verified fixes and regression coverage, reviewable PR for changes. |

## 2. Autonomous agent role

Own repository wide bug triage and fix verification from baseline inspection through manual-review handoff. Recheck the default branch, current SHA, repository contribution guidance, existing issues and pending changes before editing.

## 3. Project context

Finance Intelligence OS builds a static futures research and education site from Python generators, HTML and browser modules. Vercel serves the frontend, a Cloudflare Worker and KV supply public data, and Supabase stores owner-scoped records. Use the lockfile, existing free-tier resources and disposable fixtures. Repository: https://github.com/WHIZZ444YT/WHIZZ444-YT-OS.

## 4. Testing scope

Perform consolidated bug reconciliation.

Collect all defects discovered during testing documents 01–37.

For each defect:

- Verify whether it still exists.
- Identify its owning component.
- Confirm severity.
- Identify root cause.
- Check existing GitHub issues.
- Check open pull requests.
- Check recently closed issues.
- Determine whether an existing fix already resolves it.
- Identify incomplete fixes.
- Identify regression defects.
- Implement outstanding justified fixes.
- Add regression tests.
- Verify the final result.

Do not create duplicates.

Do not reimplement fixes already merged into the repository.

For unresolved defects, record:

- Exact reproduction.
- Affected route.
- Affected source file.
- Expected behavior.
- Actual behavior.
- Evidence.
- Impact.
- Required fix.
- Blocking condition if applicable.

Escalate critical findings to the appropriate owning workstream without silently postponing them.

## 5. Existing implementation

Start at [scripts/check_release_acceptance.py](../../../scripts/check_release_acceptance.py). Follow its actual callers, build inputs and rendered route or infrastructure job. Record the owning source and generated artifact separately. Confirm the route against the candidate manifest.

## 6. Existing test inventory

Start with [tests/test_release_acceptance.py](../../../tests/test_release_acceptance.py). Named baseline checks include `test_complete_revision_bound_record_passes`, `test_checked_in_record_has_all_mandatory_gates`, `test_missing_prerequisites_block_affected_journeys`, `test_missing_link_mismatched_revision_and_missing_gate_are_invalid`. Record the part of each journey covered by this suite and the remaining integration or manual observations.

## 7. Environment

Use a clean checkout of the candidate and the Linux/Bash toolchain from [.github/workflows/quality.yml](../../../.github/workflows/quality.yml). Build a fresh local artifact. For hosted checks, record the preview SHA, frontend origin, Worker version and staging project identifier. Private journeys require two authorized disposable owners with independent browser profiles and synthetic records. Record unavailable prerequisites as BLOCKED and continue independent cases.

## 8. Method

Use the normal entry point for the first observation and the owning module for diagnosis. Freeze time, data and build mode where relevant. Record the expected result independently before observing actual output. Expand each scope item into a case or record a justified N/A. Repeat observations on the fixed revision under identical conditions.

## 9. Detailed test cases

All rows concern **repository wide bug triage and fix verification** and inherit the priority above. Start with the repository fixture in section 6 on a freshly built baseline. For each row, record the exact input or state, perform the action, capture the observable result, and compare it to the stated contract. Automate at the source boundary in section 5 and verify the user-facing or operational result separately.

| Case | Method | Input and action | Assertion |
|---|---|---|---|
| 38.1 | Positive | Replay one verified historical defect on the affected entry point. | The original case has reproducible before and after results. |
| 38.2 | Negative / recovery | Search closed issues for the same signature before creating a duplicate. | A matching historical item is linked and deduplicated. |
| 38.3 | Boundary / transition | Change one environment dimension and separate a regression from stale evidence. | Only the affected environment receives the observed status. |

**Workstream oracle.** Every confirmed finding maps to one owner and one canonical issue or private report; a fix has a passing original scenario.

## 10. Positive testing

Replay one verified historical defect on the affected entry point. Save the input and observable result as the control for subsequent cases.

## 11. Negative testing

Search closed issues for the same signature before creating a duplicate. Check the diagnostic, retained valid state and available recovery action.

## 12. Boundary and edge cases

Change one environment dimension and separate a regression from stale evidence. Record observations on both sides of the boundary, including the last valid state.

## 13. Bug detection

Record the affected component, environment, commit, exact steps, expected and actual result, user impact and frequency. Classify by impact: P0 critical exposure, loss or outage; P1 major journey or financial error; P2 significant incorrect behavior; P3 limited defect; P4 evidenced improvement. Distinguish an invalid fixture or upstream outage from an application defect.

## 14. Root cause analysis

Trace the first divergence from the section 9 oracle through input, transformation and presentation. Reduce to one deterministic fixture. Compare the same case on the base and candidate. Identify the owning function, policy, template or workflow step and explain which contract failed.

## 15. Bug fixing

Change the maintained owner of the failure, regenerate affected outputs using the normal build and preserve stable IDs and existing data. Review callers and the error path. For a data change, document forward recovery and test it on a disposable copy.

## 16. Regression testing

Add the smallest durable assertion covering the original failure to the closest existing suite. Show it fails against the pre-fix implementation and passes on the fix. Rerun adjacent cases, both relevant build modes and the original entry point. Record independent new failures separately.

## 17. Commands

Run at the repository root. Use a fresh temporary directory per run. Keep exit status and output for each command. The checked-in acceptance record is historical. Repeat the validator on a genuine record bound to the candidate. An incomplete record may correctly fail.

```bash
set -euo pipefail
QA_TMP=$(mktemp -d)
git rev-parse HEAD
python3 scripts/build_site.py
python3 -m unittest discover -s tests -p 'test_release_acceptance.py' -v
python3 scripts/check_release_acceptance.py docs/release-acceptance.json --require-ready
python3 scripts/validate.py
```

## 18. GitHub issues

Search open and recently closed issues and PRs by route, failure signature and owner. Update the canonical item or file one verified distinct defect. Include sanitized evidence, severity, source SHA, expected/actual results, impact, root cause and regression case. For sensitive findings use [SECURITY.md](../../../SECURITY.md) and private review.

## 19. Branch and pull request

Start a focused `qa/38-repository-wide-bug` branch from the verified default branch. Check overlapping unmerged work before editing. Commit and push the reviewed changes. Open a PR for manual merge describing scope, baseline, root cause, affected files, before/after results, CI, content preservation, limitations and rollback. Use `Closes #N` for a fully resolved issue. Record the real PR URL. A clean run may yield evidence only.

## 20. Security and preservation

Keep secrets, user records and private diagnostics out of artifacts. Preserve financial units, provenance, educational attribution, URLs, stable IDs, private data and fallback states. Use approved local or staging fixtures. Production verification is read-only. Keep provider calls within documented free limits.

## 21. Acceptance criteria

Account for every scope item and every case ID. Require the stated oracle for PASS, a reproducible failure plus a passing retest for FIXED, and an explicit owner for unresolved defects. Escalate open P0/P1 findings before recommending release. A blocked mandatory check keeps its gate open.

## 22. Required evidence

Capture base and final SHA, command lines, exit codes, fixture IDs, expected and actual output, case status, and before/after artifacts. Attach redacted screenshots for UI observations and revision-bound logs for automated checks. Record browser, viewport, clock, source revision and environment when applicable.

## 23. Completion report

Report case totals and dispositions (PASS, FAIL, FIXED, BLOCKED, SKIPPED, NOT RUN, N/A, HUMAN REVIEW), bugs by severity, fixes retested, duplicates avoided and unresolved risks. List changed files, migrations, regression tests, build and CI results, limitations, human observations still needed, rollback, issue and PR links, merge status and deployment status separately.

## 24. Autonomous execution prompt

Act as the QA and implementation owner for **repository wide bug triage and fix verification** in https://github.com/WHIZZ444YT/WHIZZ444-YT-OS. Read this workstream, pin the actual base, inspect [scripts/check_release_acceptance.py](../../../scripts/check_release_acceptance.py) and [tests/test_release_acceptance.py](../../../tests/test_release_acceptance.py), prepare the environments above, and execute the complete scope. Start with “Replay one verified historical defect on the affected entry point.” Add cases for uncovered scope. Capture evidence, diagnose confirmed defects, implement focused fixes, run the failing scenario and related regression suites, and verify the build. Review the diff, push verified changes, open a focused manual-review PR, and update the workstream tracker with the actual evidence. Record blockers and independent human sign-off explicitly. Leave merging and production changes to the authorized release process.
