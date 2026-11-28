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

## Limitations and verification status

This page lists future execution checks, not a new test result. Research baseline is 28 November 2026 (IST).

## Related documents

[Repository audit](02-repository-audit.md) · [Implementation roadmap](21-implementation-roadmap.md) · [Risks and open questions](24-risks-and-open-questions.md)
