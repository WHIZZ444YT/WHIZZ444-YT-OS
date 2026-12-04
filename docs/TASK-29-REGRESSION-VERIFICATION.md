# Task 29 regression verification

Base `8fd52b3d6302993644ee91d34861a213ca92a3fd` includes the Task 27 accessibility work and Task 28 hosted verification. Start with the Quality and Database Contracts workflows for the candidate commit.

| Area | Expected result and evidence |
|---|---|
| Unit and integration | Python discovers the existing `tests` directory, and Node runs `tests/*.mjs`. Both preserve their exit status. The new artifact reporters record counts and code locations without copying assertion inputs or stack traces. |
| Database contracts, RLS and synchronization | The disposable PostgreSQL 17 workflow runs the complete migration fixture twice before checking concurrent writes. SQL execution failures retain their exit codes and known SQL source locations. Existing fixtures cover isolation, stale writes and duplicate requests. |
| Browser, responsive, accessibility and visual regression | The full Chromium suite exercises the generated pages with fixture state, keyboard controls, contrast, responsive layouts and public screenshots. The narrower compatibility smoke checks public Search and Academy navigation at 320px and 1440px in Firefox on Linux. Local WebKit passed that smoke at both widths. Local Firefox stopped during browser startup before exercising the site. |
| Search and navigation | Browser fixtures cover Ctrl/Cmd+K, keyboard results, focus return, no-script links, query retention, Back and reload. Compatibility smoke checks a canonical C17 result and palette focus restoration. |
| Offline, import/export and account flows | Existing Chromium fixtures cover backup validation and restore, service-worker navigation, journal state, and separation of private and public accounts. Hosted account sign-in and production synchronization require separate acceptance. |
| Content preservation | In each PR matrix job, the generated candidate is compared to a build from the exact PR base. The standard job also compares both cutover builds. Evidence lists route, anchor, lesson, tutorial, Lab alias and exact YouTube placement groups with counts and fingerprints. It contains no fixture text or raw media queries. |
| Financial calculations | The existing Node risk and strategy suites exercise known outputs and missing or invalid inputs. Chromium checks validation, position-size constraints, and the Strategy Lab result flow. |
| Deployment | Structural validation, internal links, verified ICT watch URLs, artifact reproducibility, Vercel preview and Worker dry-run remain in the quality matrix. Candidate hosted smoke requires an approved frontend origin, matching SHA and reviewed Worker. Production migration and provider rights are independent gates. |

## Mutation control

`test_content_identity.py` writes a disposable build fixture, substitutes a lesson ID and exact video offset, requires exit 1 and both specific failure groups, then restores the fixture and requires exit 0. It also checks that the changed text is absent from the artifact.

## Commands and evidence

Run the commands in the [Task 29 specification](professional-workspace-improvements/delivery/29-AUTOMATED-TESTING-AND-REGRESSION-VERIFICATION.md). The CI Python wrapper uses the same discovery as `python3 -m unittest discover -s tests -v`. The Node suite adds a sanitized reporter alongside TAP. For a local secondary browser check, start `python3 scripts/serve_public_ui.py` and run `node scripts/check_browser_compat.mjs <playwright-prefix> firefox` or substitute `webkit`.

The [GitHub Actions runs](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/actions) carry the job environment, exact commit, step results and sanitized evidence. A failed test, a deliberately skipped step and a blocked hosted prerequisite are distinct. Chromium is fail-fast for interaction assertions. The artifact includes the last observed fixture context and the assertion source line, and records each failed delivery assertion before the aggregate failure. No fixture record values, raw exception messages, selectors, URLs or credentials are copied into those evidence files.

The change affects the verification harness and leaves the published application assets unchanged. No paired field timing was available. Roll back by reverting the verification commit.
