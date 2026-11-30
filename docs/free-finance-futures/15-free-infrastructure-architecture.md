# Free infrastructure architecture

Assigns responsibilities and limits to each hosting service.

[Documentation index](README.md)

## Service responsibilities and alternatives

| Service | Free feature / documented constraint | Project workload and mitigation |
|---|---|---|
| Vercel Hobby | Personal, non-commercial. Docs list 100 deploys/day, 45-minute build, 100 MB CLI source upload and 2,048 deployment routes; pricing exposes usage classes, including Fast Data Transfer. | Keep Python static deploy if use qualifies. The build reports generated route count and static artifact size. Verify platform route accounting and current traffic separately. Avoid function-based market polling. |
| Cloudflare Workers Free | 100,000 requests/day; 10 ms CPU for ordinary HTTP invocation; cron and subrequests have separate documented limits. | Public GET serves normalized KV and HTTP caches; budget each scheduled job and isolate bulk parser. Check exact Free subrequest/cron thresholds against target account docs before rollout. |
| Cloudflare KV Free | 100,000 reads/day; 1,000 writes and 1,000 deletes/lists per day each; 1 GB storage. | Keep one snapshot/version per dataset, multiplex responses, warm edge and retain metadata. Avoid per-tick writes. KV is eventually consistent; avoid claiming strict lock or globally atomic quota counters. |
| Cloudflare Pages Free | 500 builds/month, 20,000 files per site and 25 MiB per asset baseline. | Candidate static host for commercial use, subject to applicable Cloudflare terms and fit. Verify 465 route family, canonical redirects, CSP, previews and trailing slashes. Keep asset serving separate from metered Workers. |
| Durable Objects / WS | SQLite-backed Durable Objects available on Workers Free with quotas; hibernation and billing behavior require separate sizing. | Prefer permitted browser-to-venue streams. A central relay is optional and only viable after measured connection/message load, policy and retention design. |
| Supabase Free | 500 MB Postgres, 5 GB uncached and 5 GB cached egress, 1 GB file storage, 50,000 MAU; published Realtime allowances and pause/backup restrictions apply. | Keep private journal and necessary reference history. No market tick store. Verify free plan’s inactivity/pause behavior and backup recovery procedure. Avoid Realtime for public charts. |
| GitHub Free | Public standard hosted Actions are free; private free allowance 2,000 minutes/month and 500 MB Actions storage. | Existing test/deploy pipeline with short retention. Pin actions and use read-only default permissions for QA. Avoid using CI as a market server. |

[Vercel Hobby and limits](https://vercel.com/docs/plans/hobby) · [Vercel deployment limits](https://vercel.com/docs/limits) · [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) · [KV pricing](https://developers.cloudflare.com/workers/platform/pricing/) · [Pages limits](https://developers.cloudflare.com/pages/platform/limits/) · [Durable Objects limits](https://developers.cloudflare.com/durable-objects/platform/limits/) · [Supabase pricing](https://supabase.com/pricing) · [GitHub allowances](https://docs.github.com/en/billing/reference/product-usage-included)

Keep static rendering on the current hosting plan if eligible. Cloudflare Workers normalize and serve the public API/KV cache. Supabase owns signed-in persistence and approved durable history. GitHub owns version control, tests and release provenance. Evaluate static Cloudflare Pages only when required. The existing [Vercel config](../../vercel.json) and [Worker config](../../cloudflare/wrangler.toml) are the source for current build and deployment interfaces.

## Preview-to-production wiring

Vercel static build reads SITE_URL and PUBLIC_FINANCE_OS_API_BASE. Point the preview only at the authorized preview Worker and permit that exact origin where needed. Worker configuration uses the existing SNAPSHOTS KV binding and optional server-only credentials. Supabase serves existing owner-scoped data through project RLS and stores approved durable observations. Keep public cache separate from user logs and browser sessions. For Cloudflare Pages evaluation, build to dist and reproduce canonical paths, redirects, CSP and asset caching before changing public hostname behavior. Compare route manifest and headers on both hosts. Release Worker changes and compatible database migrations under their existing procedures, smoke first, then enable corresponding frontend features.

## Static capacity evidence

Run `python3 scripts/build_site.py` for the reviewed configuration. The `Static artifact` log reports routes from `dist/route-manifest.json`, all generated files, total uncompressed bytes, and the largest output file in bytes. It includes the manifest and excludes source files outside `dist`. Use the Quality Gates build log for a reproducible baseline.

These metrics describe the build output. Vercel's CLI source upload limit applies to the uploaded source, and the platform's deployment route total and usage counters must be verified separately. For a Pages evaluation, use the file count and largest asset as initial sizing evidence and verify the deployed routing and headers before any cutover.

## Limitations and verification status

Free-plan eligibility and live account quotas need owner verification. Research baseline is 28 November 2026 (IST).

## Related documents

[Data architecture and caching](18-data-architecture-and-caching.md) · [Free-tier limits and capacity](20-free-tier-limits-and-capacity.md) · [Implementation roadmap](21-implementation-roadmap.md)
