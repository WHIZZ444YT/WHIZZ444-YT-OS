# 26 · Supabase database schema and rls testing

## 1. Document metadata

| Field | Value |
|---|---|
| Category / execution priority | database and security / High |
| Audit baseline | `main` at `8ea0ff6106e6c1e1dbde6227a627d9e645c82bdf` |
| Inputs from earlier workstreams | 01, 04 |
| Objective | Check intended owner read and update in disposable SQL fixtures. |
| Deliverables | Case ledger, evidence, verified fixes and regression coverage, reviewable PR for changes. |

## 2. Autonomous agent role

Own supabase database schema and rls testing from baseline inspection through manual-review handoff. Recheck the default branch, current SHA, repository contribution guidance, existing issues and pending changes before editing.

## 3. Project context

Finance Intelligence OS builds a static futures research and education site from Python generators, HTML and browser modules. Vercel serves the frontend, a Cloudflare Worker and KV supply public data, and Supabase stores owner-scoped records. Use the lockfile, existing free-tier resources and disposable fixtures. Repository: https://github.com/WHIZZ444YT/WHIZZ444-YT-OS.

## 4. Testing scope

Inspect all existing migrations and database contracts.

Verify:

- Table definitions.
- Column types.
- Primary keys.
- Foreign keys.
- Unique constraints.
- Check constraints.
- Default values.
- Indexes.
- Relationships.
- Ownership.
- Cascade behavior.
- Migration ordering.
- Backward compatibility.
- SQL functions.
- Database permissions.
- Row-level security.
- Storage policies.
- Account deletion behavior.

Use a disposable local or isolated test database.

Create at least two independent test users.

Verify:

- User A can access their own records.
- User B can access their own records.
- User A cannot access User B's private records.
- Anonymous users cannot access private records.
- Unauthorized writes fail.
- Cross-owner references fail.
- Invalid records fail validation.

Inspect:

```text
supabase/migrations/
tests/database_contracts.sql
tests/learning_cloud_contracts.sql
scripts/run_database_qa.py
.github/workflows/database-contracts.yml
```

Include migration and rollback or forward-recovery verification.

Never reset, truncate or destructively test the production database.

## 5. Existing implementation

Start at [supabase/migrations/20261204120000_add_private_learning_sync.sql](../../../supabase/migrations/20261204120000_add_private_learning_sync.sql). Follow its actual callers, build inputs and rendered route or infrastructure job. Record the owning source and generated artifact separately. Confirm the route against the candidate manifest.

## 6. Existing test inventory

Start with [tests/learning_cloud_contracts.sql](../../../tests/learning_cloud_contracts.sql). Inspect its fixtures, inputs and assertions against the case matrix below. Record the part of each journey covered by this suite and the remaining integration or manual observations.

## 7. Environment

Use a clean checkout of the candidate and the Linux/Bash toolchain from [.github/workflows/quality.yml](../../../.github/workflows/quality.yml). Build a fresh local artifact. For hosted checks, record the preview SHA, frontend origin, Worker version and staging project identifier. Private journeys require two authorized disposable owners with independent browser profiles and synthetic records. Record unavailable prerequisites as BLOCKED and continue independent cases.

## 8. Method

Use the normal entry point for the first observation and the owning module for diagnosis. Freeze time, data and build mode where relevant. Record the expected result independently before observing actual output. Expand each scope item into a case or record a justified N/A. Repeat observations on the fixed revision under identical conditions.

## 9. Detailed test cases

All rows concern **supabase database schema and rls testing** and inherit the priority above. Start with the repository fixture in section 6 on a freshly built baseline. For each row, record the exact input or state, perform the action, capture the observable result, and compare it to the stated contract. Automate at the source boundary in section 5 and verify the user-facing or operational result separately.

| Case | Method | Input and action | Assertion |
|---|---|---|---|
| 26.1 | Positive | Check intended owner read and update in disposable SQL fixtures. | Owner contract succeeds on disposable rows. |
| 26.2 | Negative / recovery | Assert declared owner-only policy and anon-denied grants using repository contracts. | Catalog policies and grants satisfy deny assertions. |
| 26.3 | Boundary / transition | Check migration replay on a fresh database and one at the previous revision. | Both upgrade paths preserve valid rows and constraints. |

**Workstream oracle.** Disposable catalog and ownership assertions match the declared schema; legitimate owner rows survive the migration.

## 10. Positive testing

Check intended owner read and update in disposable SQL fixtures. Save the input and observable result as the control for subsequent cases.

## 11. Negative testing

Assert declared owner-only policy and anon-denied grants using repository contracts. Check the diagnostic, retained valid state and available recovery action.

## 12. Boundary and edge cases

Check migration replay on a fresh database and one at the previous revision. Record observations on both sides of the boundary, including the last valid state.

## 13. Bug detection

Record the affected component, environment, commit, exact steps, expected and actual result, user impact and frequency. Classify by impact: P0 critical exposure, loss or outage; P1 major journey or financial error; P2 significant incorrect behavior; P3 limited defect; P4 evidenced improvement. Distinguish an invalid fixture or upstream outage from an application defect.

## 14. Root cause analysis

Trace the first divergence from the section 9 oracle through input, transformation and presentation. Reduce to one deterministic fixture. Compare the same case on the base and candidate. Identify the owning function, policy, template or workflow step and explain which contract failed.

## 15. Bug fixing

Change the maintained owner of the failure, regenerate affected outputs using the normal build and preserve stable IDs and existing data. Review callers and the error path. For a data change, document forward recovery and test it on a disposable copy.

## 16. Regression testing

Add the smallest durable assertion covering the original failure to the closest existing suite. Show it fails against the pre-fix implementation and passes on the fix. Rerun adjacent cases, both relevant build modes and the original entry point. Record independent new failures separately.

## 17. Commands

Run at the repository root. Use a fresh temporary directory per run. Keep exit status and output for each command. Run database commands only in the disposable job with the workflow's local PostgreSQL credentials. 

```bash
set -euo pipefail
QA_TMP=$(mktemp -d)
git rev-parse HEAD
python3 scripts/build_site.py
# Run inside the disposable PostgreSQL 17 job defined in database-contracts.yml.
python3 scripts/run_database_qa.py "$QA_TMP/qa-sql-contracts.json"
python3 tests/check_learning_cloud_concurrency.py
python3 scripts/validate.py
```

## 18. GitHub issues

Search open and recently closed issues and PRs by route, failure signature and owner. Update the canonical item or file one verified distinct defect. Include sanitized evidence, severity, source SHA, expected/actual results, impact, root cause and regression case. For sensitive findings use [SECURITY.md](../../../SECURITY.md) and private review.

## 19. Branch and pull request

Start a focused `qa/26-supabase-database-schema` branch from the verified default branch. Check overlapping unmerged work before editing. Commit and push the reviewed changes. Open a PR for manual merge describing scope, baseline, root cause, affected files, before/after results, CI, content preservation, limitations and rollback. Use `Closes #N` for a fully resolved issue. Record the real PR URL. A clean run may yield evidence only.

## 20. Security and preservation

Keep secrets, user records and private diagnostics out of artifacts. Preserve financial units, provenance, educational attribution, URLs, stable IDs, private data and fallback states. Use approved local or staging fixtures. Production verification is read-only. Keep provider calls within documented free limits.

## 21. Acceptance criteria

Account for every scope item and every case ID. Require the stated oracle for PASS, a reproducible failure plus a passing retest for FIXED, and an explicit owner for unresolved defects. Escalate open P0/P1 findings before recommending release. A blocked mandatory check keeps its gate open.

## 22. Required evidence

Capture base and final SHA, command lines, exit codes, fixture IDs, expected and actual output, case status, and before/after artifacts. Attach redacted screenshots for UI observations and revision-bound logs for automated checks. Record browser, viewport, clock, source revision and environment when applicable.

## 23. Completion report

Report case totals and dispositions (PASS, FAIL, FIXED, BLOCKED, SKIPPED, NOT RUN, N/A, HUMAN REVIEW), bugs by severity, fixes retested, duplicates avoided and unresolved risks. List changed files, migrations, regression tests, build and CI results, limitations, human observations still needed, rollback, issue and PR links, merge status and deployment status separately.

## 24. Autonomous execution prompt

Act as the QA and implementation owner for **supabase database schema and rls testing** in https://github.com/WHIZZ444YT/WHIZZ444-YT-OS. Read this workstream, pin the actual base, inspect [supabase/migrations/20261204120000_add_private_learning_sync.sql](../../../supabase/migrations/20261204120000_add_private_learning_sync.sql) and [tests/learning_cloud_contracts.sql](../../../tests/learning_cloud_contracts.sql), prepare the environments above, and execute the complete scope. Start with “Check intended owner read and update in disposable SQL fixtures.” Add cases for uncovered scope. Capture evidence, diagnose confirmed defects, implement focused fixes, run the failing scenario and related regression suites, and verify the build. Review the diff, push verified changes, open a focused manual-review PR, and update the workstream tracker with the actual evidence. Record blockers and independent human sign-off explicitly. Leave merging and production changes to the authorized release process.
