# QA36 — GitHub Actions and revision-bound QA evidence

Baseline `main` [`b894facc2566e33404f30d75c6b7492e584915b3`](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/commit/b894facc2566e33404f30d75c6b7492e584915b3). QA35 had merged. The QA35 PR control at `4ceabee6142c4793dd3698ce1e521339a8e59b12` had two successful Quality Gates jobs and separately named [standard](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/actions/runs/49118732140/artifacts/16678481245) and [cutover](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/actions/runs/49118732140/artifacts/16678286873) evidence archives. GitHub associated both archives with that PR head. The [baseline push control](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/actions/runs/49119550169) also uploaded both modes. Its standard browser job timed out while opening Notebook and its cutover job passed, illustrating why an uploaded archive alone cannot establish a passing gate.

## Defect and fix

[Issue #336](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/336) tracks incomplete Quality Gates evidence that could still leave the job green. An isolated fixture supplied successful build and test outcomes with the companion reports missing. The baseline writer exited 0 and created just `qa-evidence.json`. The combined upload required only one matching file, so the summary alone satisfied its upload rule.

The candidate records the exact initial build manifest before the standard job builds the other mode for parity. Each job requires evidence reports for its cutover and event, a positive Python and Node test summary, the right browser evidence and a nonempty screenshot. Manifest, browser, inventory and content identity reports must agree with the tested commit and applicable mode. `sourceHead` records the PR tip separately from the GitHub-generated merge SHA tested by Actions. The writer emits `passed`, `incomplete` or `failed`, preserves sanitized individual outcomes, and exits nonzero for the latter two. Diagnostic upload still runs after a failure. The separate database reporter retains its existing contract.

## Case ledger

| Case | Result | Evidence |
| --- | --- | --- |
| 36.1 Both cutover jobs | PASS in prior PR control | Both matrix jobs and archives matched the same PR head in GitHub metadata. The candidate reports both source head and tested commit, and binds the initial manifest to the mode. See the candidate PR for hosted results. |
| 36.2 Failure propagation | PASS | A browser step with `outcome: failure` stayed failed in the report. The evidence writer returns exit 1. Diagnostic export omits arbitrary outputs and messages. |
| 36.3 Missing report | FIXED | Removing only `qa-node.json` from a passing fixture changed the candidate gate to `incomplete` and exit 1. The baseline exited 0 with it absent. |
| 36.4 Independent writer cross-check | PASS | Complete standard PR and cutover push fixtures passed. A skipped required browser step, wrong manifest revision and mode, and zero passed Node tests kept the gate incomplete. |
| 36.5 Workflow triggers and permissions | PASS by configuration review | Quality runs on PRs, pushes to `main` and manual dispatch. DB contracts run on PRs and pushes. Link audit uses weekly Cron or manual dispatch. Release is tag-driven with release publishing permission. Live smoke is manual, status-only for the Worker and bounded to five minutes. Existing action pins and permissions are unchanged. |
| 36.6 Runtime, dependency and build | PASS in prior PR and local checks | GitHub Linux jobs use the repository lockfile for the Worker and pinned Playwright. The browser suite runs Chromium on both modes and adds Firefox/WebKit on standard. Local candidate builds and structural validations exercise both modes. |
| 36.7 Machine-readable evidence and screenshots | PASS in fixture | Missing or malformed required JSON, all-skipped summaries and absent screenshots cannot satisfy the quality gate. The existing screenshot and inventory uploads remain named by mode. |
| 36.8 Database contracts and concurrency | PASS in hosted baseline | [Database Contracts](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/actions/runs/49119550244) passed disposable PostgreSQL fresh/upgrade contracts and concurrent write checks. It does not establish production migration or private account behavior. |
| 36.9 Release and hosted integration | BLOCKED for live verification | Configuration and release unit checks were inspected. No tag, release, deployment or live integration was triggered. Existing staging still lacks a candidate-matched Worker/frontend pair and approved private sessions. |

## Commands and limits

- `python scripts/build_site.py` and `python scripts/validate.py` for standard and cutover, using the pinned Git identity and canonical `SITE_URL`. Both builds had 474 routes and passed 187/187 validations.
- `node --test tests/test_qa_evidence.mjs` verifies failure text, stack and caller paths are stripped.
- `python -m unittest discover -s tests -p test_write_qa_evidence.py -v` failed against the baseline writer and passes against the candidate. Fixtures are disposable and use synthetic revisions.
- `python scripts/run_python_qa.py <qa-python.json>` passed 116/116. `node --test --test-reporter=tap --test-reporter=./scripts/qa_test_evidence.mjs --test-reporter-destination=stdout --test-reporter-destination=<qa-node.json> tests/*.mjs` passed 274/274 with the matching cutover artifact. An earlier local Node invocation used the standard flag after the cutover build had replaced `dist`; the two manifest assertions caught the mismatch. Local work uses Windows and the hosted PR runs Linux.

The PR changes Quality Gates, the QA evidence writer and the regression suite. It introduces no migration, hosted settings change or publishing action. Revert the commit to restore the previous check behavior. Use the PR head and its checks to make the manual merge decision.
