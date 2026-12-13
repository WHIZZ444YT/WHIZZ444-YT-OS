# QA35 — Vercel deployment and environment

Baseline [`7cf5f01082cadac169a98291f2881a26be483bb4`](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/commit/7cf5f01082cadac169a98291f2881a26be483bb4), the merge of QA34. The [Vercel production record](https://vercel.com/whizz444yt-7353/finance-intelligence-os/BVaiPYLbeGzogxerH1CUMYnqfLZ6) was READY and named this Git SHA. The production HTTP smoke attempt from the local runner returned no HTTP response, so it did not independently establish which manifest the production alias served.

## Verified smoke coverage defect

[Issue #334](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/334) tracks a false pass in the frontend release checker. With a valid manifest, route shells and assets, the baseline passed even when a synthetic missing route returned the homepage with HTTP 200. The checker also omitted the unslashed form of the Charts deep link. The fixture demonstrates a coverage defect in the checker. Hosted routing remains a separate observation.

`scripts/smoke_frontend.mjs` now requires the unknown route to return 404 and `/charts?market=es` to return a 308 to `/charts/?market=es` on the same origin. It checks the redirect response without following it. Existing checks still fetch the canonical Charts route, match the manifest commit and inspect chart policy and required asset references. The regression rejects a soft 404, temporary redirect, dropped query and cross-origin destination. It failed on the baseline and passed on the candidate. The application routes, build flags and Vercel settings are outside the change.

## Case ledger

| Case | Local candidate outcome | Hosted observation |
| --- | --- | --- |
| 35.1 Revision and manifest | PASS. Built manifest source commit matched the expected Git revision passed to the generator, with 474 routes and zero route-set differences in the local smoke. The existing suite also rejects a different revision. | Baseline production deployment metadata matched `main`. Consult the PR for candidate preview evidence. |
| 35.2 Missing route | FIXED in smoke coverage. The baseline accepted a soft 404 fixture. Candidate requires HTTP 404. | Consult the PR for candidate HTTP evidence. |
| 35.3 Trailing slash | FIXED by the same change. Candidate requires a permanent redirect with the same origin, path target and market query. | Consult the PR for candidate HTTP evidence. |
| 35.4 Deep link and homepage navigation | PASS locally. Two fresh Chromium contexts reached the same `/charts/` heading, canonical URL and generated shell, with HTTP 200 and zero uncaught page errors. | Hosted browser cross-check requires reachable approved preview. |
| 35.5 Build and output | PASS. `vercel.json` configures `dist`, clean URLs, trailing slash and the static-host build flag. Both production-shaped builds had 474 routes and 187/187 validations. | Vercel build record separates production and preview targets. |
| 35.6 Environment and canonical metadata | PASS locally. The build produced the configured canonical Charts link. The existing preview fixture verified noindex behavior, the public runtime config shape and a negative synthetic config. Private runtime values were not collected. | Actual preview configuration is assessed only from the served candidate output. |
| 35.7 Release parity and content | PASS locally. The parity checker compared 474 routes and expected differences on `/ict-futures/`, including 19 cutover fragments. The content identity gate was run on both generated artifacts. | Candidate CI repeats both build modes. |
| 35.8 Headers, CSP and caches | PASS for configured rules and the local HTTP fixture. The smoke requires an enforcing chart policy. Source config sets `nosniff`, referrer policy, permissions policy, frame options and HSTS, plus separate asset and data cache rules. | Header delivery at the hosted edge requires a reachable preview. |
| 35.9 Static JS and service worker | PASS locally. The emitted JS and stylesheet paths passed smoke. The controlled browser loaded the shell script. Service-worker lifecycle tests ran separately. | Local browser observations do not establish hosted cache behavior. |
| 35.10 Hosted API and account connectivity | BLOCKED. QA34 verified isolation of the existing staging Worker, KV and Supabase resources. Its currently allowed frontend belongs to an older revision. Candidate pairing and disposable private sessions were unavailable. | The older staging environment does not establish QA35 connectivity. |
| 35.11 Production HTTP | BLOCKED from the execution host. The read-only baseline smoke reported null HTTP statuses. | Vercel metadata remained available through the connector. |

## Commands and observations

- `python scripts/build_site.py` and `python scripts/validate.py` in both production-shaped cutover modes. Set `CONTRACT_LIFECYCLE_STATIC_HOST=1`, `VERCEL_ENV=production`, the configured canonical `SITE_URL` and the pinned revision. Both validators passed 187/187.
- `node --test tests/test_frontend_smoke.mjs`. Baseline existing suite passed 2/2. The added assertion failed on the baseline (`true !== false` for a synthetic soft 404). Candidate suite passed 3/3.
- `python scripts/check_release_parity.py <standard>/route-manifest.json dist/route-manifest.json`, `python scripts/check_content_identity.py <standard> dist <evidence>.json`, `python -m unittest discover -s tests -p test_release_acceptance.py` and `node --test tests/test_frontend_smoke.mjs tests/test_service_worker_lifecycle.mjs`.
- `node ../qa35-local-browser.mjs <Playwright package directory>` passed 22 checks against the generated files with a `vercel.json` HTTP fixture, including 404 and 308 cases. Separate real local browser navigations used Chromium 149.0.7827.55 at 1280 × 900 on Windows and exercised the generated `/charts/` page through two entry points. [Local chart screenshot](qa35-charts-local.png)
- `npm run smoke:frontend -- https://finance-intelligence-os-whizz444yt-7353.vercel.app 7cf5f01082cadac169a98291f2881a26be483bb4` exited 1 before receiving any HTTP status. The [Vercel routing reference](https://vercel.com/docs/project-configuration/vercel-json#trailingslash) documents a 308 with `trailingSlash: true`.

The PR contains a release verification script, related tests and evidence. There is one P3 QA defect, no migration and no change to Vercel project settings. Revert the PR commit to roll back the checker change. Merge and production promotion remain separate maintainer actions.
