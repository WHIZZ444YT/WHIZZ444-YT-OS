# Repository audit

Records the inspected repository architecture and deployment evidence.

[Documentation index](README.md)

## System and evidence

| Layer | Directly inspected evidence and implications |
|---|---|
| Website | index.html loads assets/site-shell.css, assets/runtime-config.js, assets/publisher-schedules.js and assets/overview-dashboard.js. Reuse the shared sidebar and existing overview. The checked-in home and Python-generated navigation can differ. Treat the deployed route manifest as authoritative for a given build. |
| Build | scripts/build_site.py generates dist/ and defines navigation; imports builders for Academy, ICT Lab, reports, market context and public Futures. Vercel runs it with CONTRACT_LIFECYCLE_STATIC_HOST=1 and uses trailing slashes, cache headers and a scoped enforcing frame policy on Charts. |
| Education | scripts/build_academy.py validates curated YouTube records for video ID, mapped lesson and timestamp, channel, language, verification, embedding permission and fallback. Preserve these controls and stable concept links. |
| Gateway | cloudflare/wrangler.toml targets cloudflare/src/index.js, binds SNAPSHOTS, has a 30-minute cron and lists two explicit frontend origins. The Worker declares version 2.2.0 in source. It validates restricted ingestion and publishes public data and status routes. |
| Storage | Public KV for snapshots/schedules and provider health. Worker code writes ingestion_runs and futures_market_observations to Supabase and separately checks display entitlements. Source registry seed is catalog evidence. Account data is documented as owner-scoped. Verify linked migrations, grants and RLS before rollout. |
| Offline | sw.js caches the public shell/assets under a versioned prefix. Keep private workspace and live data out of that cache. |
| Operations | .github/workflows/quality.yml exercises cutover 0 and 1, Python and Node suites, structural/link checks, release artifact checks, browser layout and Worker bundling. .github/workflows/release.yml covers tagged release validation. scripts/smoke_frontend.mjs compares frontend SHA and public route shells. scripts/smoke_worker.mjs exercises Worker release contracts. |
| Existing roadmap | docs/free-api-integration/README.md records workstreams 00–27 as merged; its sequence and acceptance docs track what still needs owner action. Work through that rollout before adding parallel systems. |

**Production evidence.** On 27 November the repository acceptance record associated 465 Vercel routes with commit 6c24fa7a2393 and recorded frontend shell checks and passing QA/DB CI. It reported a Worker version dated 21 November without confirmed Git SHA, and linked Supabase migration history ending at 20261119125110 with four later migrations outstanding. GDELT was recorded unavailable, BEA/EIA unconfigured, and Treasury daily par yield status absent. Recheck those conditions in the intended environment. The direct web probe of the alpha manifest and Data Health was inconclusive. Git CLI could not resolve GitHub in the workspace, so both repositories were inspected via GitHub file reads. No full checkout, complete frontend call-site census, authenticated infrastructure audit or local build was completed in this research. [Build source](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/blob/main/scripts/build_site.py) · [Worker](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/blob/main/cloudflare/src/index.js) · [Acceptance evidence](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/blob/main/docs/free-api-integration/delivery/27-FINAL-ACCEPTANCE-CHECKLIST.md)

The publication baseline is [main at cc8d854](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/commit/cc8d854ef89705655ea7f4ccff2332faf2b15fa5). It includes the Futures Desk COT response-order regression coverage from [PR #156](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/156). This GitHub check on 28 November is separate from the earlier production evidence; deployment of that commit is UNVERIFIED — requires confirmation.

## Limitations and verification status

Production parity is unverified; the audit records source and prior production evidence. Research baseline is 28 November 2026 (IST).

## Related documents

[Existing API inventory](03-existing-api-inventory.md) · [Website integration map](17-website-integration-map.md) · [Testing and acceptance](22-testing-and-acceptance.md)
