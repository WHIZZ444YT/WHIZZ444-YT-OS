# Testing and acceptance

Lists existing checks and the evidence required for activation.

[Documentation index](README.md)

## Build, QA and live verification

Run from a supported repository checkout during implementation. The commands are documented in the [quality workflow](../../.github/workflows/quality.yml) and [package scripts](../../package.json).

```sh
python3 scripts/build_site.py
python3 -m unittest discover -s tests -v
node --test tests/*.mjs
python3 scripts/validate.py
python3 scripts/audit_internal_links.py
python3 scripts/check_clean_artifact.py
python3 scripts/check_ict_watch_urls.py
python3 scripts/check_release_parity.py
npm run worker:dry-run
```

Run both ICT_TERMINAL_CUTOVER modes as configured by CI. Also run the existing scoped Chromium check from the workflow. Use [frontend smoke](../../scripts/smoke_frontend.mjs) with the expected source SHA and [Worker smoke](../../scripts/smoke_worker.mjs) against the target environment, following the [deployment verification procedure](../free-api-integration/delivery/25-DEPLOYMENT-AND-LIVE-VERIFICATION.md). Verify mobile, keyboard, loading and timeout states; invalid dates and source values; forecast nulls; revisions and report variants; cache expiry and quota exhaustion; CORS and anonymous versus privileged paths; RLS isolation and no private caching; entitlement withdrawal; and regression coverage for COT out-of-order success and error responses. Docs-only publication does not attest to application test results.

## Reproduce live-site presentation

1. Build and test the unchanged baseline before opening a feature branch. Run the commands above, then start a local static preview with `python3 -m http.server 8000 --directory dist`. For hosted release smoke use `npm run smoke:frontend -- <https-origin> <full-git-sha>` and the checked-in Worker smoke command with the arguments in scripts/smoke_worker.mjs. Use the exact approved preview origins and no production writes. The frontend smoke verifies one canonical URL per public shell and requires the account shell to remain noindex without a canonical. When checking an alias or preview whose canonical host differs, set `FINANCE_OS_CANONICAL_ORIGIN` to the reviewed build’s `SITE_URL` origin.
2. For each changed feature run fixture tests for success, partial/empty, 429, timeout, stale and invalid data. Run a browser check on desktop and 320px mobile. Confirm clicking an instrument, calendar or media card updates the view on the intended internal path; check status, source, date, controls and keyboard navigation without leaving the site for ordinary use.
3. Verify current production manifest SHA, route HTTP 200, required headings, data endpoint origin, dataset status and timestamp. Compare screen values to the same verified source response. Report Worker deploy revision, migration parity, fixture vs observed evidence, hidden/disabled providers and rollback procedure.
4. Pass criteria: correct route and canonical, normalized fields and dates match source, in-site loading/success/fallback all work, cache and permissions hold under failure, and no regression in unrelated navigation or private sessions.

## Limitations and verification status

This page lists future execution checks, not a new test result. Research baseline is 28 November 2026 (IST).

## Related documents

[Repository audit](02-repository-audit.md) · [Implementation roadmap](21-implementation-roadmap.md) · [Risks and open questions](24-risks-and-open-questions.md)
