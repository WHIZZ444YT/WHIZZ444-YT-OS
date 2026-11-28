# Files to modify

Records candidate application changes for a future approved PR.

[Documentation index](README.md)

## Candidate application files and safeguards

| Path | Intended change |
|---|---|
| cloudflare/src/index.js | Preserve routes and response compatibility. Extend existing provider dispatcher/client contracts for approved SEC/crypto and cadence-safe COT; retain entitlement enforcement and status. |
| cloudflare/src/cot-contracts.mjs, cloudflare/src/economic-calendar-extended.mjs | Report-date changes and schedule tests for cadence transition, holidays and publication lag. |
| cloudflare/src/provider-registry.mjs, cloudflare/src/provider-schedule.mjs, cloudflare/src/economic-providers.js | Keep the provider catalog authoritative, normalize state, control job budget and document exact series rights. |
| cloudflare/src/official-news.mjs | Keep official Fed feed and extend only approved news sources after contract tests. |
| cloudflare/src/sec-edgar.mjs (proposed), cloudflare/src/crypto-market-data.mjs (proposed) | Implement scoped SEC and venue adapters only after activation gates. |
| scripts/build_site.py, scripts/build_public_futures.py, assets/overview-dashboard.js | Integrate existing navigation, Charts and market cards; add proposed crypto route under Markets and company filters under Reports only as approved. |
| scripts/build_academy.py, assets/academy-video.js (proposed) | Add click-to-load player and existing curated verification; stage discovery without publishing unreviewed metadata. |
| ict-futures/data/source-directory.json, supabase/seed-source-registry.sql | Record attribution, capability and rights references for approved sources. |
| cloudflare/wrangler.toml, .env.example, vercel.json | Document optional credentials and provider schedules, match allowed origins and scoped player CSP. If approved for Pages, add generated _headers/_redirects and verify parity. |
| scripts/smoke_worker.mjs, scripts/smoke_frontend.mjs, tests/cot-cadence.test.mjs (proposed) | Add measurable revision, provider/CORS and cadence checks; preserve fixture coverage, smoke mobile and accessibility. |
| docs/free-api-integration/delivery/27-FINAL-ACCEPTANCE-CHECKLIST.md | Update verified production status and rollback evidence after authorized rollout. |
| Existing supabase/migrations/ | Reconcile existing applied migrations first. Introduce a new migration only for a confirmed schema gap after review. |

These are future-edit candidates. Run adapter fixtures for Worker files, contract and responsive smoke tests for UI/build files, and allowlist/rollback tests for config or persistence. Risks include route drift, expired grants served from cache, fixture-only assumptions, inconsistent versions and leaked credentials. Dependencies and acceptance criteria follow the [roadmap](21-implementation-roadmap.md).

## Task-to-file checklist

Use the exact existing assets and paths in [17](17-website-integration-map.md). For existing sources, start with the touched Worker adapter and current asset; only modify the static builder if markup, script loading or navigation changes. For a new SEC, crypto or player module, check current repository for overlapping ownership, then add only required adapter/asset. For optional persistence, prove existing tables cannot serve the use case before proposing a migration. Include provider fixtures and a browser assertion against the exact live route in each implementation PR. Update the source registry and release acceptance record only for evidence actually gathered.

## Limitations and verification status

This task updates documentation only. Research baseline is 28 November 2026 (IST).

## Related documents

[Website integration map](17-website-integration-map.md) · [Implementation roadmap](21-implementation-roadmap.md) · [Testing and acceptance](22-testing-and-acceptance.md)
