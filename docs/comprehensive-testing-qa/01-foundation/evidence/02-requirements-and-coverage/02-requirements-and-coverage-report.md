# 02 · Requirements and coverage validation

5 December 2026 · Finance Intelligence OS

The four workstream control cases passed. The requirements matrix indexes 1,345 clauses from 30 implementation specifications. Eight clauses met the checked requirement, five have partial evidence, one was blocked by staging access, and 1,331 remain unverified at clause level. No product defect was confirmed in the cases exercised. The workstream produced evidence and no source changes.

## Audited revision

| Item | Result |
|---|---|
| Default branch | [`main` at `0854488b88d96c71a1a38f12e9f22601570a3b17`](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/commit/0854488b88d96c71a1a38f12e9f22601570a3b17) |
| Prior workstream | [PR #256](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/256) merged into this baseline. No open PR overlap was found. |
| Local source | All 667 tracked files outside generated `dist/` matched the pinned Git blob IDs. Local builds ran from this verified snapshot on Windows with Python 3.12.10 and Node.js 26.13.1. |
| Public deployment | The deployed route manifest reported the same full SHA during the browser check. |
| Linux CI | [Quality Gates](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/actions/runs/47494499660) and [Database Contracts](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/actions/runs/47494499666) passed. |

## Case evidence

| Case | Expected and observed | Result |
|---|---|---|
| 02.1 Roadmap to rendered lesson | Academy’s guest dashboard chose the first curriculum ID, `listed-futures-market-basics`. The canonical source artifact is `dist/ict-futures/academy/listed-futures-market-basics.html` and Vercel served its clean URL. The main element carried the same ID, the objectives and quiz controls rendered, and the completion action was present. All 82 dashboard lesson IDs also resolved to matching static artifacts and these four checks. | PASS |
| 02.2 Source-only negative fixture | Removed only the completion control from the parsed copy of the lesson. The synthetic page still had the correct lesson ID, source and quiz evidence. The checker flagged the missing control and left the requirement unverified. The original page passed. | PASS |
| 02.3 Academy and Account boundary | Academy and Account each linked to `/academy/settings/`. The guest browser followed both entry points separately and saw Device backup. The file controls initialized, and reloading preserved the settings page. Authenticated owner isolation and hosted restore were outside this guest-path check. | PASS |
| 02.4 Independent public cross-check | Followed Start learning in a new in-app tab on the same deployed SHA. The lesson showed objectives, a graded assessment link and a completion control with prerequisites. Separately the pinned Chromium job used a fresh browser context, followed Start learning at 320 px and asserted that Resume lesson pointed back to the same lesson after navigation and reload at desktop width. | PASS |

The Academy dashboard generator is `scripts/build_ict_lab.py`. The dashboard controller selects the activity in `assets/academy-dashboard.mjs`, and `scripts/build_academy.py` emits the lesson. The checked model suite is `tests/test_learning_dashboard.mjs`. The accompanying browser assertion is in `scripts/check_public_ui.mjs`. The content identity regression in `tests/test_content_identity.py` also passed. Its tampered lesson-ID and watch-offset fixture tests preservation independently of control reachability.

## Build and test evidence

| Check | Standard | Cutover |
|---|---:|---:|
| Static build | 474 routes | 474 routes |
| Python suite | 110 passed | 110 passed |
| Node suite | 241 passed | 241 passed |
| Targeted lesson identity test | Passed | Passed |
| Tab inventory | 49 templates, 6 Account tabs | 49 templates, 6 Account tabs |
| Internal links and anchors | 22,485 checked, 0 issues | 22,483 checked, 0 issues |
| Structural validation | Passed | Passed |

Release parity compared 474 routes and 19 terminal fragments. Only `/ict-futures/` changed between configuration modes as intended. The public walkthrough used the in-app browser with its default viewport. Width-specific checks and screenshots come from the pinned CI job. [Public UI screenshots](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/actions/runs/47494499660/artifacts/15921824432)

## Confidence and open work

The CSV records each extracted clause, its implementation document and source line, the associated workstream routes, a representative owner, available tests and the observed result. Route and suite references indicate where to verify a clause. A relevant suite or route existence alone leaves the clause unverified. The [traceability matrix](02-requirements-traceability.csv) lists the 1,345 indexed clauses. The [control evidence](02-requirements-controls.json) records source document digests, the four case results and the 82 lesson checks.

- All 30 numbered specifications were indexed from the professional workspace roadmap. The sampled live controls and existing tests covered dashboard resume, lesson controls and settings navigation. The remaining matrix entries require requirement-specific assertions, especially for visual and interaction behavior, end-to-end data flows and release acceptance.
- Staging owner isolation remains blocked because two approved disposable owner sessions were unavailable. The database CI and the public guest paths give separate evidence and do not satisfy the hosted isolation gate.
- The browser could not open the sandbox’s loopback server. Public browser observations were read-only against the deployment and verified against its manifest SHA.
- This evidence-only change has no product remediation or deployment steps. Reverting the documentation commit removes the published evidence. Workstream 01’s merged fix is already included in the baseline.

## Commands

```bash
set -euo pipefail
QA_TMP=$(mktemp -d)
export SITE_URL=https://finance-intelligence-os-whizz444yt-7353.vercel.app
for mode in 0 1; do
  export ICT_TERMINAL_CUTOVER="$mode"
  python3 scripts/build_site.py
  cp dist/route-manifest.json "$QA_TMP/routes-$mode.json"
  python3 -m unittest discover -s tests -p test_content_identity.py -v
  python3 scripts/audit_tab_coverage.py dist "$QA_TMP/tabs-$mode.json"
  python3 scripts/audit_internal_links.py
  python3 scripts/validate.py
  python3 scripts/run_python_qa.py "$QA_TMP/python-$mode.json"
  node --test tests/*.mjs
done
python3 scripts/check_release_parity.py "$QA_TMP/routes-0.json" "$QA_TMP/routes-1.json"
```
