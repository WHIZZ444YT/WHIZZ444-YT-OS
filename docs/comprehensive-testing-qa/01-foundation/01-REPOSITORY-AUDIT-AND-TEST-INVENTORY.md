# 01 · Repository audit and test inventory

## 1. Document metadata

| Field | Value |
|---|---|
| Category / execution priority | foundation / Normal |
| Audit baseline | `main` at `8ea0ff6106e6c1e1dbde6227a627d9e645c82bdf` |
| Inputs from earlier workstreams | — |
| Objective | Reconcile tracked generators with built route owners. |
| Deliverables | Case ledger, evidence, verified fixes and regression coverage, reviewable PR for changes. |

## 2. Autonomous agent role

Own repository audit and test inventory from baseline inspection through manual-review handoff. Recheck the default branch, current SHA, repository contribution guidance, existing issues and pending changes before editing.

## 3. Project context

Finance Intelligence OS builds a static futures research and education site from Python generators, HTML and browser modules. Vercel serves the frontend, a Cloudflare Worker and KV supply public data, and Supabase stores owner-scoped records. Use the lockfile, existing free-tier resources and disposable fixtures. Repository: https://github.com/WHIZZ444YT/WHIZZ444-YT-OS.

## 4. Testing scope

Perform a complete repository inventory.

Inspect:

- Every maintained source directory.
- Every important configuration file.
- Every frontend controller.
- Every backend module.
- Every database migration.
- Every test file.
- Every GitHub workflow.
- Every website generator.
- Every source data catalog.
- Every generated route.
- Every integration.
- Every previous implementation document.
- Every relevant existing GitHub issue and pull request.

Separate maintained source, generated output, fixtures, third-party libraries and historical archives.

Create an inventory of:

- Modules.
- Routes.
- Functions.
- Components.
- API endpoints.
- Database tables.
- User journeys.
- Existing tests.
- Untested functionality.
- Missing coverage.
- Deprecated code.
- Orphaned files.
- Duplicate implementations.

If repository cloning fails, use authorized GitHub Contents, Trees and Blob APIs or the GitHub connector.

Source-level inspection is not a substitute for executable testing. Report the distinction.

Fix confirmed baseline defects and add missing foundational audit checks where appropriate.

## 5. Existing implementation

Start at [scripts/build_route_manifest.py](../../../scripts/build_route_manifest.py). Follow its actual callers, build inputs and rendered route or infrastructure job. Record the owning source and generated artifact separately. Confirm the route against the candidate manifest.

## 6. Existing test inventory

Start with [tests/test_build.py](../../../tests/test_build.py). Named baseline checks include `test_official_reports_catalog_and_publisher_validation`, `test_research_navigation_and_search_share_enabled_destinations`, `test_agriculture_reference_requires_opt_in`, `test_ticker_requires_explicit_supported_markets`. Record the part of each journey covered by this suite and the remaining integration or manual observations.

## 7. Environment

Use a clean checkout of the candidate and the Linux/Bash toolchain from [.github/workflows/quality.yml](../../../.github/workflows/quality.yml). Build a fresh local artifact. For hosted checks, record the preview SHA, frontend origin, Worker version and staging project identifier. Private journeys require two authorized disposable owners with independent browser profiles and synthetic records. Record unavailable prerequisites as BLOCKED and continue independent cases.

## 8. Method

Use the normal entry point for the first observation and the owning module for diagnosis. Freeze time, data and build mode where relevant. Record the expected result independently before observing actual output. Expand each scope item into a case or record a justified N/A. Repeat observations on the fixed revision under identical conditions.

## 9. Detailed test cases

All rows concern **repository audit and test inventory** and inherit the priority above. Start with the repository fixture in section 6 on a freshly built baseline. For each row, record the exact input or state, perform the action, capture the observable result, and compare it to the stated contract. Automate at the source boundary in section 5 and verify the user-facing or operational result separately.

| Case | Method | Input and action | Assertion |
|---|---|---|---|
| 01.1 | Positive | Reconcile tracked generators with built route owners. | Every emitted canonical ID maps to a maintained owner. |
| 01.2 | Negative / recovery | Remove one route from a copied manifest and detect its missing owner. | The missing ID appears in the difference. |
| 01.3 | Boundary / transition | Count aliases separately from canonical routes. | Alias counts leave the canonical count unchanged. |
| 01.4 | Independent cross-check | Build the route manifest twice from the same clean revision; sort canonical IDs and diff both lists. | An ID moving between owners without a source change is evidence of generator nondeterminism. |

**Workstream oracle.** Generator inventory, route manifest and filesystem agree by ID; aliases have a recorded owner.

## 10. Positive testing

Reconcile tracked generators with built route owners. Save the input and observable result as the control for subsequent cases.

## 11. Negative testing

Remove one route from a copied manifest and detect its missing owner. Check the diagnostic, retained valid state and available recovery action.

## 12. Boundary and edge cases

Count aliases separately from canonical routes. Record observations on both sides of the boundary, including the last valid state.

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
python3 -m unittest discover -s tests -p 'test_build.py' -v
python3 scripts/audit_tab_coverage.py dist "$QA_TMP/tabs.json"
python3 scripts/audit_internal_links.py
python3 scripts/validate.py
git ls-tree -r --name-only HEAD > "$QA_TMP/tracked.txt"
python3 scripts/run_python_qa.py "$QA_TMP/python.json"
node --test tests/*.mjs
```

## 18. GitHub issues

Search open and recently closed issues and PRs by route, failure signature and owner. Update the canonical item or file one verified distinct defect. Include sanitized evidence, severity, source SHA, expected/actual results, impact, root cause and regression case. For sensitive findings use [SECURITY.md](../../../SECURITY.md) and private review.

## 19. Branch and pull request

Start a focused `qa/01-repository-audit-and` branch from the verified default branch. Check overlapping unmerged work before editing. Commit and push the reviewed changes. Open a PR for manual merge describing scope, baseline, root cause, affected files, before/after results, CI, content preservation, limitations and rollback. Use `Closes #N` for a fully resolved issue. Record the real PR URL. A clean run may yield evidence only.

## 20. Security and preservation

Keep secrets, user records and private diagnostics out of artifacts. Preserve financial units, provenance, educational attribution, URLs, stable IDs, private data and fallback states. Use approved local or staging fixtures. Production verification is read-only. Keep provider calls within documented free limits.

## 21. Acceptance criteria

Account for every scope item and every case ID. Require the stated oracle for PASS, a reproducible failure plus a passing retest for FIXED, and an explicit owner for unresolved defects. Escalate open P0/P1 findings before recommending release. A blocked mandatory check keeps its gate open.

## 22. Required evidence

Capture base and final SHA, command lines, exit codes, fixture IDs, expected and actual output, case status, and before/after artifacts. Attach redacted screenshots for UI observations and revision-bound logs for automated checks. Record browser, viewport, clock, source revision and environment when applicable.

## 23. Completion report

Report case totals and dispositions (PASS, FAIL, FIXED, BLOCKED, SKIPPED, NOT RUN, N/A, HUMAN REVIEW), bugs by severity, fixes retested, duplicates avoided and unresolved risks. List changed files, migrations, regression tests, build and CI results, limitations, human observations still needed, rollback, issue and PR links, merge status and deployment status separately.

## 24. Standalone execution prompt

When this Markdown file is the only assignment supplied, execute **01 · Repository audit and test inventory** for `WHIZZ444YT/WHIZZ444-YT-OS`. Start from the current GitHub default branch. The user will review and manually merge the finished PR. Carry the assignment through testing, issue triage, verified remediation, build, push and review handoff.

### 1. Establish the baseline and run the tests first

Verify the remote owner and repository, discover the default branch and record its full SHA. Use a clean checkout or worktree. Read applicable contribution rules and identify existing fixes in open PRs. Start at `scripts/build_route_manifest.py` and `tests/test_build.py`. Use the scope, testing commands and case matrix in this file. Earlier workstream numbers identify evidence to reuse; if it is unavailable, establish the necessary local baseline and continue independent cases.

Begin with this observable control: **Reconcile tracked generators with built route owners**. Then exercise the negative, boundary and cross-check cases. The expected contract is: Generator inventory, route manifest and filesystem agree by ID; aliases have a recorded owner. Expand coverage to every applicable scope item; the four starter rows are the minimum. For each case, record the fixture, action, expected outcome, observed outcome, revision and environment before editing. Record a missing prerequisite as BLOCKED with its reason. Keep a local baseline failure distinct from a hosted observation.

### 2. Identify and register confirmed issues

Triage the baseline results before changing the owning source. For every reproducible functional failure, identify the smallest ordinary user action or fixture that demonstrates the incorrect result. Search open and closed GitHub issues and PRs using route, symptom and component. Reuse the canonical issue and append new evidence, or **create a GitHub issue** for a distinct confirmed defect. Capture its number and URL. Include severity, affected entry point, SHA, sanitized evidence, expected versus actual behavior, user impact and a measurable acceptance criterion. Record upstream outages, missing credentials, improvements and product defects separately. Follow the repository’s private reporting process for sensitive findings; keep those details and references in the approved private review channel.

### 3. Fix the cause and add regression coverage

Create a focused branch from the verified base. Compare route collection order in the generator with manifest serialization before changing an expected count. Add an assertion that exposes the baseline failure using a benign synthetic fixture. Implement the smallest complete fix in the maintained source, preserving stable content IDs, valid user records and supported fallback states. Re-run the failing case and capture its transition to PASS. Group changes sharing one cause; give independently reviewable fixes separate branches and PRs. Check outstanding PRs before duplicating a fix.

### 4. Build the candidate and verify the actual entry point

From the fixed checkout run `python3 scripts/build_site.py` and `python3 scripts/validate.py`. Execute the applicable commands in section 17. For the final cross-check, build the route manifest twice from the same clean revision; sort canonical IDs and diff both lists. Record commands, exit codes and before/after evidence. Recheck the original affected journey against the rebuilt candidate, including the adjacent success and failure paths. If an in-scope assertion or build fails, diagnose, fix and repeat. Record remaining environment blockers and keep unverified issues open. Production verification uses approved read-only checks.

### 5. Push the branch and open the manual-merge PR

Inspect `git status --short`, `git diff --check` and the staged diff. Stage only the verified fix, regression tests and required generated or evidence files. Commit with the affected component and issue number. Push the current feature branch with `git push -u origin HEAD`. Open a PR into the discovered default branch using the GitHub connector or CLI. Include the real issue number in a closing reference such as `Closes #123` (replace 123 with the issue actually resolved). Use a separate closing line for each fully verified issue; use a non-closing reference for partial work. For confidential fixes follow the private review route.

The PR must identify the base and head SHA, exact test commands, before/after results, changed files, build result, evidence, remaining risks and rollback. Inspect CI on the pushed head; fix attributable failures, push again and report pending or blocked checks accurately. Keep the PR open for **manual merge**. Leave auto-merge disabled and the issue open for GitHub to close when the reviewed PR merges into the default branch.

### 6. Return an auditable result

Report the tested scope, case outcomes, each canonical issue and root cause, verified fix, regression test, final build, branch, head SHA, clickable PR, CI status and unresolved items. State separately whether the change is pushed, merged or deployed. If the complete executed scope finds zero defects, report counts and evidence. A genuine coverage gap may warrant a test-only PR; a clean run with no repository changes requires neither a fabricated issue nor an empty commit.
