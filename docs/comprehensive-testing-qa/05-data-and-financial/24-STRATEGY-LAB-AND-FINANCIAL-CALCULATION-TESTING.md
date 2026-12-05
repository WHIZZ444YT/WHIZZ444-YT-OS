# 24 · Strategy lab and financial calculation testing

## 1. Document metadata

| Field | Value |
|---|---|
| Category / execution priority | data and financial / High |
| Audit baseline | `main` at `8ea0ff6106e6c1e1dbde6227a627d9e645c82bdf` |
| Inputs from earlier workstreams | 05, 22–23 |
| Objective | Check long and short fixture P&L against independent tick arithmetic. |
| Deliverables | Case ledger, evidence, verified fixes and regression coverage, reviewable PR for changes. |

## 2. Autonomous agent role

Own strategy lab and financial calculation testing from baseline inspection through manual-review handoff. Recheck the default branch, current SHA, repository contribution guidance, existing issues and pending changes before editing.

## 3. Project context

Finance Intelligence OS builds a static futures research and education site from Python generators, HTML and browser modules. Vercel serves the frontend, a Cloudflare Worker and KV supply public data, and Supabase stores owner-scoped records. Use the lockfile, existing free-tier resources and disposable fixtures. Repository: https://github.com/WHIZZ444YT/WHIZZ444-YT-OS.

## 4. Testing scope

Perform exhaustive correctness testing of the financial calculation engines.

Inspect:

- `assets/strategy-backtest-engine.mjs`
- `assets/strategy-lab.js`
- `assets/futures-risk-engine.mjs`
- `assets/risk-calculator.js`
- Relevant risk and Strategy Lab tests.

Test:

- Position sizing.
- Tick value calculations.
- Stop distance.
- Contract quantity.
- Risk per trade.
- Account risk.
- Daily loss limits.
- Maximum loss limits.
- Risk-to-reward ratio.
- Gross P&L.
- Net P&L.
- Commissions.
- Fees.
- Slippage.
- Expectancy.
- Win rate.
- Average win.
- Average loss.
- Profit factor.
- Drawdown.
- Maximum drawdown.
- Drawdown recovery.
- R-multiple.
- Equity curves.
- Trade duration.
- Break-even outcomes.
- Long and short trades.
- Chronological data processing.

### Backtesting integrity

Verify:

- No look-ahead bias.
- No future data leakage.
- Correct transaction-cost assumptions.
- Correct entry and exit rules.
- Correct handling of missing data.
- Correct handling of stop gaps.
- Correct treatment of ambiguous intrabar execution.
- Correct chronological splitting.
- Correct out-of-sample evaluation.
- Reproducible results.

Use independently calculated golden fixtures.

Include manually verified expected results and mathematical formulas.

Do not modify expected values merely to match a broken implementation.

## 5. Existing implementation

Start at [assets/strategy-backtest-engine.mjs](../../../assets/strategy-backtest-engine.mjs). Follow its actual callers, build inputs and rendered route or infrastructure job. Record the owning source and generated artifact separately. Confirm the route against the candidate manifest.

## 6. Existing test inventory

Start with [tests/test_strategy_backtest.mjs](../../../tests/test_strategy_backtest.mjs). Named baseline checks include `engine has a stable explicit version`, `CSV parser validates OHLC, timezone, sort order and one contract`, `CSV parser rejects impossible civil dates in each timestamp column`, `CSV parser preserves valid dates and applies explicit offsets after calendar validation`. Record the part of each journey covered by this suite and the remaining integration or manual observations.

## 7. Environment

Use a clean checkout of the candidate and the Linux/Bash toolchain from [.github/workflows/quality.yml](../../../.github/workflows/quality.yml). Build a fresh local artifact. For hosted checks, record the preview SHA, frontend origin, Worker version and staging project identifier. Private journeys require two authorized disposable owners with independent browser profiles and synthetic records. Record unavailable prerequisites as BLOCKED and continue independent cases.

## 8. Method

Use the normal entry point for the first observation and the owning module for diagnosis. Freeze time, data and build mode where relevant. Record the expected result independently before observing actual output. Expand each scope item into a case or record a justified N/A. Repeat observations on the fixed revision under identical conditions.

## 9. Detailed test cases

All rows concern **strategy lab and financial calculation testing** and inherit the priority above. Start with the repository fixture in section 6 on a freshly built baseline. For each row, record the exact input or state, perform the action, capture the observable result, and compare it to the stated contract. Automate at the source boundary in section 5 and verify the user-facing or operational result separately.

| Case | Method | Input and action | Assertion |
|---|---|---|---|
| 24.1 | Positive | Check long and short fixture P&L against independent tick arithmetic. | Signed gross P&L agrees with independent tick arithmetic. |
| 24.2 | Negative / recovery | Submit invalid tick size and inspect rejection before sizing. | Invalid tick size prevents a numeric result. |
| 24.3 | Boundary / transition | Include commission and a single adverse tick at break-even. | Net result equals signed price movement less fixture costs. |
| 24.4 | Independent cross-check | Reverse a synthetic one-point move at tick size 0.25, tick value 5 and quantity two; hold fees constant. | Gross P&L changes from +40 to −40 in fixture currency and fees reduce both net results. |

**Workstream oracle.** At tick size 0.25 and tick value $5, a 1-point favorable move on two contracts yields $40 gross; subtract actual fixture costs.

## 10. Positive testing

Check long and short fixture P&L against independent tick arithmetic. Save the input and observable result as the control for subsequent cases.

## 11. Negative testing

Submit invalid tick size and inspect rejection before sizing. Check the diagnostic, retained valid state and available recovery action.

## 12. Boundary and edge cases

Include commission and a single adverse tick at break-even. Record observations on both sides of the boundary, including the last valid state.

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
node --test tests/test_strategy_backtest.mjs
python3 scripts/validate.py
node --test tests/test_futures_risk_engine.mjs
```

## 18. GitHub issues

Search open and recently closed issues and PRs by route, failure signature and owner. Update the canonical item or file one verified distinct defect. Include sanitized evidence, severity, source SHA, expected/actual results, impact, root cause and regression case. For sensitive findings use [SECURITY.md](../../../SECURITY.md) and private review.

## 19. Branch and pull request

Start a focused `qa/24-strategy-lab-and` branch from the verified default branch. Check overlapping unmerged work before editing. Commit and push the reviewed changes. Open a PR for manual merge describing scope, baseline, root cause, affected files, before/after results, CI, content preservation, limitations and rollback. Use `Closes #N` for a fully resolved issue. Record the real PR URL. A clean run may yield evidence only.

## 20. Security and preservation

Keep secrets, user records and private diagnostics out of artifacts. Preserve financial units, provenance, educational attribution, URLs, stable IDs, private data and fallback states. Use approved local or staging fixtures. Production verification is read-only. Keep provider calls within documented free limits.

## 21. Acceptance criteria

Account for every scope item and every case ID. Require the stated oracle for PASS, a reproducible failure plus a passing retest for FIXED, and an explicit owner for unresolved defects. Escalate open P0/P1 findings before recommending release. A blocked mandatory check keeps its gate open.

## 22. Required evidence

Capture base and final SHA, command lines, exit codes, fixture IDs, expected and actual output, case status, and before/after artifacts. Attach redacted screenshots for UI observations and revision-bound logs for automated checks. Record browser, viewport, clock, source revision and environment when applicable.

## 23. Completion report

Report case totals and dispositions (PASS, FAIL, FIXED, BLOCKED, SKIPPED, NOT RUN, N/A, HUMAN REVIEW), bugs by severity, fixes retested, duplicates avoided and unresolved risks. List changed files, migrations, regression tests, build and CI results, limitations, human observations still needed, rollback, issue and PR links, merge status and deployment status separately.

## 24. Standalone execution prompt

When this Markdown file is the only assignment supplied, execute **24 · Strategy lab and financial calculation testing** for `WHIZZ444YT/WHIZZ444-YT-OS`. Start from the current GitHub default branch. The user will review and manually merge the finished PR. Carry the assignment through testing, issue triage, verified remediation, build, push and review handoff.

### 1. Establish the baseline and run the tests first

Verify the remote owner and repository, discover the default branch and record its full SHA. Use a clean checkout or worktree. Read applicable contribution rules and identify existing fixes in open PRs. Start at `assets/strategy-backtest-engine.mjs` and `tests/test_strategy_backtest.mjs`. Use the scope, testing commands and case matrix in this file. Earlier workstream numbers identify evidence to reuse; if it is unavailable, establish the necessary local baseline and continue independent cases.

Begin with this observable control: **Check long and short fixture P&L against independent tick arithmetic**. Then exercise the negative, boundary and cross-check cases. The expected contract is: At tick size 0.25 and tick value $5, a 1-point favorable move on two contracts yields $40 gross; subtract actual fixture costs. Expand coverage to every applicable scope item; the four starter rows are the minimum. For each case, record the fixture, action, expected outcome, observed outcome, revision and environment before editing. Record a missing prerequisite as BLOCKED with its reason. Keep a local baseline failure distinct from a hosted observation.

### 2. Identify and register confirmed issues

Triage the baseline results before changing the owning source. For every reproducible functional failure, identify the smallest ordinary user action or fixture that demonstrates the incorrect result. Search open and closed GitHub issues and PRs using route, symptom and component. Reuse the canonical issue and append new evidence, or **create a GitHub issue** for a distinct confirmed defect. Capture its number and URL. Include severity, affected entry point, SHA, sanitized evidence, expected versus actual behavior, user impact and a measurable acceptance criterion. Record upstream outages, missing credentials, improvements and product defects separately. Follow the repository’s private reporting process for sensitive findings; keep those details and references in the approved private review channel.

### 3. Fix the cause and add regression coverage

Create a focused branch from the verified base. Trace signed price difference, tick conversion, multiplier and costs in that order. Add an assertion that exposes the baseline failure using a benign synthetic fixture. Implement the smallest complete fix in the maintained source, preserving stable content IDs, valid user records and supported fallback states. Re-run the failing case and capture its transition to PASS. Group changes sharing one cause; give independently reviewable fixes separate branches and PRs. Check outstanding PRs before duplicating a fix.

### 4. Build the candidate and verify the actual entry point

From the fixed checkout run `python3 scripts/build_site.py` and `python3 scripts/validate.py`. Execute the applicable commands in section 17. For the final cross-check, reverse a synthetic one-point move at tick size 0.25, tick value 5 and quantity two; hold fees constant. Record commands, exit codes and before/after evidence. Recheck the original affected journey against the rebuilt candidate, including the adjacent success and failure paths. If an in-scope assertion or build fails, diagnose, fix and repeat. Record remaining environment blockers and keep unverified issues open. Production verification uses approved read-only checks.

### 5. Push the branch and open the manual-merge PR

Inspect `git status --short`, `git diff --check` and the staged diff. Stage only the verified fix, regression tests and required generated or evidence files. Commit with the affected component and issue number. Push the current feature branch with `git push -u origin HEAD`. Open a PR into the discovered default branch using the GitHub connector or CLI. Include the real issue number in a closing reference such as `Closes #123` (replace 123 with the issue actually resolved). Use a separate closing line for each fully verified issue; use a non-closing reference for partial work. For confidential fixes follow the private review route.

The PR must identify the base and head SHA, exact test commands, before/after results, changed files, build result, evidence, remaining risks and rollback. Inspect CI on the pushed head; fix attributable failures, push again and report pending or blocked checks accurately. Keep the PR open for **manual merge**. Leave auto-merge disabled and the issue open for GitHub to close when the reviewed PR merges into the default branch.

### 6. Return an auditable result

Report the tested scope, case outcomes, each canonical issue and root cause, verified fix, regression test, final build, branch, head SHA, clickable PR, CI status and unresolved items. State separately whether the change is pushed, merged or deployed. If the complete executed scope finds zero defects, report counts and evidence. A genuine coverage gap may warrant a test-only PR; a clean run with no repository changes requires neither a fabricated issue nor an empty commit.
