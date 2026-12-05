# 36 · Github actions cicd and test automation

## 1. Document metadata

| Field | Value |
|---|---|
| Category / execution priority | delivery and production / Normal |
| Audit baseline | `main` at `8ea0ff6106e6c1e1dbde6227a627d9e645c82bdf` |
| Inputs from earlier workstreams | 04, 10, 35 |
| Objective | Match both cutover jobs to their revision-bound artifacts. |
| Deliverables | Case ledger, evidence, verified fixes and regression coverage, reviewable PR for changes. |

## 2. Autonomous agent role

Own github actions cicd and test automation from baseline inspection through manual-review handoff. Recheck the default branch, current SHA, repository contribution guidance, existing issues and pending changes before editing.

## 3. Project context

Finance Intelligence OS builds a static futures research and education site from Python generators, HTML and browser modules. Vercel serves the frontend, a Cloudflare Worker and KV supply public data, and Supabase stores owner-scoped records. Use the lockfile, existing free-tier resources and disposable fixtures. Repository: https://github.com/WHIZZ444YT/WHIZZ444-YT-OS.

## 4. Testing scope

Inspect the existing GitHub workflows:

```text
.github/workflows/quality.yml
.github/workflows/database-contracts.yml
.github/workflows/link-audit.yml
.github/workflows/release.yml
.github/workflows/worker-live-smoke.yml
```

Verify:

- Workflow triggers.
- Runtime compatibility.
- Dependency installation.
- Build steps.
- Test discovery.
- Test execution.
- Matrix configuration.
- Failure propagation.
- Timeout settings.
- Workflow permissions.
- Secret handling.
- Artifact generation.
- Screenshot evidence.
- Machine-readable QA evidence.
- Pull request checks.
- Release checks.
- Browser test execution.
- Database contract testing.
- Concurrency testing.

Improve automation where meaningful coverage is missing.

Ensure test failures cause the appropriate workflow failure.

Ensure skipped or missing tests cannot silently produce misleading success.

Keep CI runtime and usage within reasonable free-tier limits.

Preserve workflow security and pinned dependency references.

## 5. Existing implementation

Start at [.github/workflows/quality.yml](../../../.github/workflows/quality.yml). Follow its actual callers, build inputs and rendered route or infrastructure job. Record the owning source and generated artifact separately. Confirm the route against the candidate manifest.

## 6. Existing test inventory

Start with [tests/test_qa_evidence.mjs](../../../tests/test_qa_evidence.mjs). Named baseline checks include `Node diagnostic artifacts discard fixture messages, raw stack and caller path`. Record the part of each journey covered by this suite and the remaining integration or manual observations.

## 7. Environment

Use a clean checkout of the candidate and the Linux/Bash toolchain from [.github/workflows/quality.yml](../../../.github/workflows/quality.yml). Build a fresh local artifact. For hosted checks, record the preview SHA, frontend origin, Worker version and staging project identifier. Private journeys require two authorized disposable owners with independent browser profiles and synthetic records. Record unavailable prerequisites as BLOCKED and continue independent cases.

## 8. Method

Use the normal entry point for the first observation and the owning module for diagnosis. Freeze time, data and build mode where relevant. Record the expected result independently before observing actual output. Expand each scope item into a case or record a justified N/A. Repeat observations on the fixed revision under identical conditions.

## 9. Detailed test cases

All rows concern **github actions cicd and test automation** and inherit the priority above. Start with the repository fixture in section 6 on a freshly built baseline. For each row, record the exact input or state, perform the action, capture the observable result, and compare it to the stated contract. Automate at the source boundary in section 5 and verify the user-facing or operational result separately.

| Case | Method | Input and action | Assertion |
|---|---|---|---|
| 36.1 | Positive | Match both cutover jobs to their revision-bound artifacts. | Both jobs and artifacts match the head SHA. |
| 36.2 | Negative / recovery | Feed a failed step to the evidence parser and verify failed status. | Failed step is preserved as failed. |
| 36.3 | Boundary / transition | Remove one required artifact and check the gate stays incomplete. | Missing required evidence leaves the gate incomplete. |

**Workstream oracle.** Every required job and artifact is associated with the same commit and cutover mode; incomplete evidence blocks the gate.

## 10. Positive testing

Match both cutover jobs to their revision-bound artifacts. Save the input and observable result as the control for subsequent cases.

## 11. Negative testing

Feed a failed step to the evidence parser and verify failed status. Check the diagnostic, retained valid state and available recovery action.

## 12. Boundary and edge cases

Remove one required artifact and check the gate stays incomplete. Record observations on both sides of the boundary, including the last valid state.

## 13. Bug detection

Record the affected component, environment, commit, exact steps, expected and actual result, user impact and frequency. Classify by impact: P0 critical exposure, loss or outage; P1 major journey or financial error; P2 significant incorrect behavior; P3 limited defect; P4 evidenced improvement. Distinguish an invalid fixture or upstream outage from an application defect.

## 14. Root cause analysis

Trace the first divergence from the section 9 oracle through input, transformation and presentation. Reduce to one deterministic fixture. Compare the same case on the base and candidate. Identify the owning function, policy, template or workflow step and explain which contract failed.

## 15. Bug fixing

Change the maintained owner of the failure, regenerate affected outputs using the normal build and preserve stable IDs and existing data. Review callers and the error path. For a data change, document forward recovery and test it on a disposable copy.

## 16. Regression testing

Add the smallest durable assertion covering the original failure to the closest existing suite. Show it fails against the pre-fix implementation and passes on the fix. Rerun adjacent cases, both relevant build modes and the original entry point. Record independent new failures separately.

## 17. Commands

Run at the repository root. Use a fresh temporary directory per run. Keep exit status and output for each command. 

```bash
set -euo pipefail
QA_TMP=$(mktemp -d)
git rev-parse HEAD
python3 scripts/build_site.py
node --test tests/test_qa_evidence.mjs
python3 scripts/validate.py
python3 scripts/run_python_qa.py "$QA_TMP/python.json"
node --test tests/*.mjs
```

## 18. GitHub issues

Search open and recently closed issues and PRs by route, failure signature and owner. Update the canonical item or file one verified distinct defect. Include sanitized evidence, severity, source SHA, expected/actual results, impact, root cause and regression case. For sensitive findings use [SECURITY.md](../../../SECURITY.md) and private review.

## 19. Branch and pull request

Start a focused `qa/36-github-actions-cicd` branch from the verified default branch. Check overlapping unmerged work before editing. Commit and push the reviewed changes. Open a PR for manual merge describing scope, baseline, root cause, affected files, before/after results, CI, content preservation, limitations and rollback. Use `Closes #N` for a fully resolved issue. Record the real PR URL. A clean run may yield evidence only.

## 20. Security and preservation

Keep secrets, user records and private diagnostics out of artifacts. Preserve financial units, provenance, educational attribution, URLs, stable IDs, private data and fallback states. Use approved local or staging fixtures. Production verification is read-only. Keep provider calls within documented free limits.

## 21. Acceptance criteria

Account for every scope item and every case ID. Require the stated oracle for PASS, a reproducible failure plus a passing retest for FIXED, and an explicit owner for unresolved defects. Escalate open P0/P1 findings before recommending release. A blocked mandatory check keeps its gate open.

## 22. Required evidence

Capture base and final SHA, command lines, exit codes, fixture IDs, expected and actual output, case status, and before/after artifacts. Attach redacted screenshots for UI observations and revision-bound logs for automated checks. Record browser, viewport, clock, source revision and environment when applicable.

## 23. Completion report

Report case totals and dispositions (PASS, FAIL, FIXED, BLOCKED, SKIPPED, NOT RUN, N/A, HUMAN REVIEW), bugs by severity, fixes retested, duplicates avoided and unresolved risks. List changed files, migrations, regression tests, build and CI results, limitations, human observations still needed, rollback, issue and PR links, merge status and deployment status separately.

## 24. Autonomous execution prompt

Act as the QA and implementation owner for **github actions cicd and test automation** in https://github.com/WHIZZ444YT/WHIZZ444-YT-OS. Read this workstream, pin the actual base, inspect [.github/workflows/quality.yml](../../../.github/workflows/quality.yml) and [tests/test_qa_evidence.mjs](../../../tests/test_qa_evidence.mjs), prepare the environments above, and execute the complete scope. Start with “Match both cutover jobs to their revision-bound artifacts.” Add cases for uncovered scope. Capture evidence, diagnose confirmed defects, implement focused fixes, run the failing scenario and related regression suites, and verify the build. Review the diff, push verified changes, open a focused manual-review PR, and update the workstream tracker with the actual evidence. Record blockers and independent human sign-off explicitly. Leave merging and production changes to the authorized release process.
