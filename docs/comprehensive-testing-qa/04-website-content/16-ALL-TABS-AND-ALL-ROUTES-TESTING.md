# 16 · All tabs and all routes testing

## 1. Document metadata

| Field | Value |
|---|---|
| Category / execution priority | website content / Normal |
| Audit baseline | `main` at `8ea0ff6106e6c1e1dbde6227a627d9e645c82bdf` |
| Inputs from earlier workstreams | 01, 08, 15 |
| Objective | Visit every manifest route and operate visible top-level and nested tabs. |
| Deliverables | Case ledger, evidence, verified fixes and regression coverage, reviewable PR for changes. |

## 2. Autonomous agent role

Own all tabs and all routes testing from baseline inspection through manual-review handoff. Recheck the default branch, current SHA, repository contribution guidance, existing issues and pending changes before editing.

## 3. Project context

Finance Intelligence OS builds a static futures research and education site from Python generators, HTML and browser modules. Vercel serves the frontend, a Cloudflare Worker and KV supply public data, and Supabase stores owner-scoped records. Use the lockfile, existing free-tier resources and disposable fixtures. Repository: https://github.com/WHIZZ444YT/WHIZZ444-YT-OS.

## 4. Testing scope

Discover the complete current route inventory using:

- Website generators.
- Generated route manifest.
- Navigation.
- Search index.
- Public routes.
- Account tabs.
- Academy catalog.
- Legacy compatibility routes.
- Feature flags.

Do not hardcode an outdated route count.

Test every active route and every unique page template.

At minimum, inspect the following product areas:

| Product area | Testing focus |
|---|---|
| Overview | Dashboard and widget behavior |
| Search | Results and discovery |
| Futures Desk | Instrument selection and research |
| Markets | Market profiles |
| Charts | Chart loading and controls |
| Contract Specs | Specifications and expiry |
| ICT Academy | Learning dashboard |
| Learning Roadmap | Curriculum and progression |
| Learn | Concept modules |
| Lessons | Content and interactions |
| Playbooks | Models and study records |
| Entry Models | Model detail pages |
| Video Library | Media references |
| Practice Studio | Exercises |
| Chart Practice | Annotation and replay |
| Assessments | Scoring and attempts |
| Assignments | Submission and review |
| Simulations | Scenario decisions |
| Learning Notes | Note management |
| Learning Journal | Reflection management |
| Learning Progress | Analytics |
| Podcasts | Media resources |
| Mentors | Educational sources |
| Resource Library | Resource organization |
| Sessions | Session times |
| Calendar | Economic events |
| Futures News | News and filters |
| Reports | Official publications |
| Macro | Economic observations |
| Energy | Energy research |
| Global Macro | Global financial data |
| COT | Positioning reports |
| Volume & OI | Data interpretation |
| Strategy Lab | Research testing |
| Risk & Prop Firms | Risk calculations and rules |
| Account | Private workspace |
| Trading Journal | Trade records |
| Research Notes | Research records |
| Watchlists | Saved instruments |
| Alerts | Alert configuration |
| Bookmarks | Saved resources |
| Backup and Restore | Data recovery |
| Data Health | Provider availability |
| Integration Setup | Configuration |
| Sources | Attribution |
| Platform Status | Operational status |
| Documentation | Documentation access |

For every route record:

- Route URL.
- Source template.
- HTTP status.
- Page title.
- Expected heading.
- Navigation status.
- Rendering status.
- Browser console errors.
- Network errors.
- Functional interactions.
- Desktop result.
- Mobile result.
- Related test evidence.
- Bugs discovered.
- Fixes applied.

Use exhaustive automated route crawling, complemented by deeper interactive testing of every unique template and risk-sensitive user journey.

Report exact coverage, exclusions and untested paths.

## 5. Existing implementation

Start at [scripts/build_route_manifest.py](../../../scripts/build_route_manifest.py). Follow its actual callers, build inputs and rendered route or infrastructure job. Record the owning source and generated artifact separately. Confirm the route against the candidate manifest.

## 6. Existing test inventory

Start with [tests/test_internal_links.py](../../../tests/test_internal_links.py). Named baseline checks include `test_legacy_alias_passes_and_orphan_reports_both_ends`. Record the part of each journey covered by this suite and the remaining integration or manual observations.

## 7. Environment

Use a clean checkout of the candidate and the Linux/Bash toolchain from [.github/workflows/quality.yml](../../../.github/workflows/quality.yml). Build a fresh local artifact. For hosted checks, record the preview SHA, frontend origin, Worker version and staging project identifier. Private journeys require two authorized disposable owners with independent browser profiles and synthetic records. Record unavailable prerequisites as BLOCKED and continue independent cases.

## 8. Method

Use the normal entry point for the first observation and the owning module for diagnosis. Freeze time, data and build mode where relevant. Record the expected result independently before observing actual output. Expand each scope item into a case or record a justified N/A. Repeat observations on the fixed revision under identical conditions.

## 9. Detailed test cases

All rows concern **all tabs and all routes testing** and inherit the priority above. Start with the repository fixture in section 6 on a freshly built baseline. For each row, record the exact input or state, perform the action, capture the observable result, and compare it to the stated contract. Automate at the source boundary in section 5 and verify the user-facing or operational result separately.

| Case | Method | Input and action | Assertion |
|---|---|---|---|
| 16.1 | Positive | Visit every manifest route and operate visible top-level and nested tabs. | Each expected panel exposes its documented content. |
| 16.2 | Negative / recovery | Detect a panel containing only links where a documented interactive view is required. | A missing interactive panel is reported with route and state. |
| 16.3 | Boundary / transition | Deep-link directly to the last nested tab then refresh. | Reload selects the linked tab. |

**Workstream oracle.** Every inventoried route and nested panel has a recorded result and its documented content or actionable fallback.

## 10. Positive testing

Visit every manifest route and operate visible top-level and nested tabs. Save the input and observable result as the control for subsequent cases.

## 11. Negative testing

Detect a panel containing only links where a documented interactive view is required. Check the diagnostic, retained valid state and available recovery action.

## 12. Boundary and edge cases

Deep-link directly to the last nested tab then refresh. Record observations on both sides of the boundary, including the last valid state.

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
python3 -m unittest discover -s tests -p 'test_internal_links.py' -v
python3 scripts/audit_tab_coverage.py dist "$QA_TMP/tabs.json"
python3 scripts/audit_internal_links.py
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

Start a focused `qa/16-all-tabs-and` branch from the verified default branch. Check overlapping unmerged work before editing. Commit and push the reviewed changes. Open a PR for manual merge describing scope, baseline, root cause, affected files, before/after results, CI, content preservation, limitations and rollback. Use `Closes #N` for a fully resolved issue. Record the real PR URL. A clean run may yield evidence only.

## 20. Security and preservation

Keep secrets, user records and private diagnostics out of artifacts. Preserve financial units, provenance, educational attribution, URLs, stable IDs, private data and fallback states. Use approved local or staging fixtures. Production verification is read-only. Keep provider calls within documented free limits.

## 21. Acceptance criteria

Account for every scope item and every case ID. Require the stated oracle for PASS, a reproducible failure plus a passing retest for FIXED, and an explicit owner for unresolved defects. Escalate open P0/P1 findings before recommending release. A blocked mandatory check keeps its gate open.

## 22. Required evidence

Capture base and final SHA, command lines, exit codes, fixture IDs, expected and actual output, case status, and before/after artifacts. Attach redacted screenshots for UI observations and revision-bound logs for automated checks. Record browser, viewport, clock, source revision and environment when applicable.

## 23. Completion report

Report case totals and dispositions (PASS, FAIL, FIXED, BLOCKED, SKIPPED, NOT RUN, N/A, HUMAN REVIEW), bugs by severity, fixes retested, duplicates avoided and unresolved risks. List changed files, migrations, regression tests, build and CI results, limitations, human observations still needed, rollback, issue and PR links, merge status and deployment status separately.

## 24. Autonomous execution prompt

Act as the QA and implementation owner for **all tabs and all routes testing** in https://github.com/WHIZZ444YT/WHIZZ444-YT-OS. Read this workstream, pin the actual base, inspect [scripts/build_route_manifest.py](../../../scripts/build_route_manifest.py) and [tests/test_internal_links.py](../../../tests/test_internal_links.py), prepare the environments above, and execute the complete scope. Start with “Visit every manifest route and operate visible top-level and nested tabs.” Add cases for uncovered scope. Capture evidence, diagnose confirmed defects, implement focused fixes, run the failing scenario and related regression suites, and verify the build. Review the diff, push verified changes, open a focused manual-review PR, and update the workstream tracker with the actual evidence. Record blockers and independent human sign-off explicitly. Leave merging and production changes to the authorized release process.
