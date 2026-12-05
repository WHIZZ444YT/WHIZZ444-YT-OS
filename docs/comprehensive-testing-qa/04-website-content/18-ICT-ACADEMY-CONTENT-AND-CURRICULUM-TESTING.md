# 18 · Ict academy content and curriculum testing

## 1. Document metadata

| Field | Value |
|---|---|
| Category / execution priority | website content / Normal |
| Audit baseline | `main` at `8ea0ff6106e6c1e1dbde6227a627d9e645c82bdf` |
| Inputs from earlier workstreams | 02, 16–17 |
| Objective | Trace one lesson attribution and watch URL back to its catalog ID. |
| Deliverables | Case ledger, evidence, verified fixes and regression coverage, reviewable PR for changes. |

## 2. Autonomous agent role

Own ict academy content and curriculum testing from baseline inspection through manual-review handoff. Recheck the default branch, current SHA, repository contribution guidance, existing issues and pending changes before editing.

## 3. Project context

Finance Intelligence OS builds a static futures research and education site from Python generators, HTML and browser modules. Vercel serves the frontend, a Cloudflare Worker and KV supply public data, and Supabase stores owner-scoped records. Use the lockfile, existing free-tier resources and disposable fixtures. Repository: https://github.com/WHIZZ444YT/WHIZZ444-YT-OS.

## 4. Testing scope

Audit the complete educational catalog.

Preserve and reconcile the known baseline:

- 10 concept modules.
- Concepts C01–C56.
- 10 playbooks P01–P10.
- 6 practical modules.
- Existing Entry Models.
- Existing tutorials.
- Existing numbered lessons.
- Existing videos.
- Existing timestamp references.
- Existing podcasts.
- Existing mentors.

Derive the actual counts from the latest repository.

Verify:

- Stable concept IDs.
- Stable playbook IDs.
- Correct lesson titles.
- Accurate explanations.
- Correct terminology.
- Correct bullish and bearish examples.
- Chart examples.
- Invalidation conditions.
- Prerequisite relationships.
- Learning paths.
- Source attribution.
- Video destinations.
- Timestamp validity.
- Content duplication.
- Incorrect concept placement.
- Missing educational resources.
- Broken related-lesson links.

Do not invent ICT definitions, videos or timestamps.

Use verified educational sources for factual corrections.

Preserve existing valid content and distinguish verified knowledge from interpretation.

## 5. Existing implementation

Start at [scripts/ict_official_sources.py](../../../scripts/ict_official_sources.py). Follow its actual callers, build inputs and rendered route or infrastructure job. Record the owning source and generated artifact separately. Confirm the route against the candidate manifest.

## 6. Existing test inventory

Start with [tests/test_ict_official_sources.py](../../../tests/test_ict_official_sources.py). Named baseline checks include `test_comparable_dated_publisher_counts_only`. Record the part of each journey covered by this suite and the remaining integration or manual observations.

## 7. Environment

Use a clean checkout of the candidate and the Linux/Bash toolchain from [.github/workflows/quality.yml](../../../.github/workflows/quality.yml). Build a fresh local artifact. For hosted checks, record the preview SHA, frontend origin, Worker version and staging project identifier. Private journeys require two authorized disposable owners with independent browser profiles and synthetic records. Record unavailable prerequisites as BLOCKED and continue independent cases.

## 8. Method

Use the normal entry point for the first observation and the owning module for diagnosis. Freeze time, data and build mode where relevant. Record the expected result independently before observing actual output. Expand each scope item into a case or record a justified N/A. Repeat observations on the fixed revision under identical conditions.

## 9. Detailed test cases

All rows concern **ict academy content and curriculum testing** and inherit the priority above. Start with the repository fixture in section 6 on a freshly built baseline. For each row, record the exact input or state, perform the action, capture the observable result, and compare it to the stated contract. Automate at the source boundary in section 5 and verify the user-facing or operational result separately.

| Case | Method | Input and action | Assertion |
|---|---|---|---|
| 18.1 | Positive | Trace one lesson attribution and watch URL back to its catalog ID. | Source, resource and lesson ID match the catalog. |
| 18.2 | Negative / recovery | Flag an unverified attribution without changing source content. | The mismatch is flagged for editorial review. |
| 18.3 | Boundary / transition | Compare identity sets across standard and cutover builds. | Identity sets agree except documented intentional differences. |

**Workstream oracle.** Each public lesson resolves to its stable identity and documented source; ambiguous attribution is flagged.

## 10. Positive testing

Trace one lesson attribution and watch URL back to its catalog ID. Save the input and observable result as the control for subsequent cases.

## 11. Negative testing

Flag an unverified attribution without changing source content. Check the diagnostic, retained valid state and available recovery action.

## 12. Boundary and edge cases

Compare identity sets across standard and cutover builds. Record observations on both sides of the boundary, including the last valid state.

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
python3 -m unittest discover -s tests -p 'test_ict_official_sources.py' -v
ICT_TERMINAL_CUTOVER=0 python3 scripts/build_site.py
cp -a dist "$QA_TMP/standard"
ICT_TERMINAL_CUTOVER=1 python3 scripts/build_site.py
python3 scripts/check_release_parity.py "$QA_TMP/standard/route-manifest.json" dist/route-manifest.json
python3 scripts/check_content_identity.py "$QA_TMP/standard" dist "$QA_TMP/content.json"
python3 scripts/validate.py
python3 scripts/check_ict_watch_urls.py
```

## 18. GitHub issues

Search open and recently closed issues and PRs by route, failure signature and owner. Update the canonical item or file one verified distinct defect. Include sanitized evidence, severity, source SHA, expected/actual results, impact, root cause and regression case. For sensitive findings use [SECURITY.md](../../../SECURITY.md) and private review.

## 19. Branch and pull request

Start a focused `qa/18-ict-academy-content` branch from the verified default branch. Check overlapping unmerged work before editing. Commit and push the reviewed changes. Open a PR for manual merge describing scope, baseline, root cause, affected files, before/after results, CI, content preservation, limitations and rollback. Use `Closes #N` for a fully resolved issue. Record the real PR URL. A clean run may yield evidence only.

## 20. Security and preservation

Keep secrets, user records and private diagnostics out of artifacts. Preserve financial units, provenance, educational attribution, URLs, stable IDs, private data and fallback states. Use approved local or staging fixtures. Production verification is read-only. Keep provider calls within documented free limits.

## 21. Acceptance criteria

Account for every scope item and every case ID. Require the stated oracle for PASS, a reproducible failure plus a passing retest for FIXED, and an explicit owner for unresolved defects. Escalate open P0/P1 findings before recommending release. A blocked mandatory check keeps its gate open.

## 22. Required evidence

Capture base and final SHA, command lines, exit codes, fixture IDs, expected and actual output, case status, and before/after artifacts. Attach redacted screenshots for UI observations and revision-bound logs for automated checks. Record browser, viewport, clock, source revision and environment when applicable.

## 23. Completion report

Report case totals and dispositions (PASS, FAIL, FIXED, BLOCKED, SKIPPED, NOT RUN, N/A, HUMAN REVIEW), bugs by severity, fixes retested, duplicates avoided and unresolved risks. List changed files, migrations, regression tests, build and CI results, limitations, human observations still needed, rollback, issue and PR links, merge status and deployment status separately.

## 24. Autonomous execution prompt

Act as the QA and implementation owner for **ict academy content and curriculum testing** in https://github.com/WHIZZ444YT/WHIZZ444-YT-OS. Read this workstream, pin the actual base, inspect [scripts/ict_official_sources.py](../../../scripts/ict_official_sources.py) and [tests/test_ict_official_sources.py](../../../tests/test_ict_official_sources.py), prepare the environments above, and execute the complete scope. Start with “Trace one lesson attribution and watch URL back to its catalog ID.” Add cases for uncovered scope. Capture evidence, diagnose confirmed defects, implement focused fixes, run the failing scenario and related regression suites, and verify the build. Review the diff, push verified changes, open a focused manual-review PR, and update the workstream tracker with the actual evidence. Record blockers and independent human sign-off explicitly. Leave merging and production changes to the authorized release process.
