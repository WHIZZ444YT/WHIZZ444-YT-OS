# Task 28 hosted integration verification

Base revision `c73be4dca3e194c5676c16388715e872265c46f3` incorporates
[cloud sync](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/245),
[device backup](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/246), and
[accessibility verification](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/249).
Start at `/data-health/integrations/` and follow the keyboard-accessible
link to `/status/`. Setup reports credential capability, and Data Health
reports retrieval state and the original snapshot date separately.

## Environment evidence

| Environment | Origins and artifact identity | Binding and capability evidence | Fallback |
|---|---|---|---|
| PR preview | Review the Vercel deployment and `/route-manifest.json` against the PR head. Protected previews require Vercel authentication. | Frontend allowlist is verified from generated `/assets/runtime-config.js`. A build with empty public origins skips hosted requests. | Static status, source links, and device-local learning continue. |
| Isolated staging | Frontend on the Worker allowlist is `finance-intelligence-nku1uo19r-whizz444yt-7353.vercel.app`. Worker is `finance-intelligence-os-edge-staging.finance-intelligence-os.workers.dev`, version 2.2.0, independently deployed. | `SNAPSHOTS` and `SUPABASE_URL` point to separate staging resources. Status-only smoke passed exact-origin and unknown-origin preflight, provider registry, setup projection, and disabled market data. | Use anonymous publisher links. A new PR preview origin has no staging CORS approval until explicitly configured. |
| Production baseline | `finance-intelligence-os-whizz444yt-7353.vercel.app` and `finance-intelligence-os-alpha.vercel.app`. Vercel reported the base revision READY. | `SNAPSHOTS`, `SUPABASE_URL`, and both allowlisted origins verified in Worker metadata. Static build, CSP, DNS, entitlements, cache rules and hosting configuration are unchanged. | Existing provider and device-local fallbacks. |

A read-only catalog query on both Supabase projects confirmed RLS on
`lesson_progress`, `journal_trades`, `research_notes`, `watchlists`, and
`storage.objects`. Hosted learning-sync migration and two-user sign-in
remain independent release gates. Use disposable PostgreSQL 17 contracts
to verify owner policies against the repository migrations.

## Reproduction

Build with the reviewed commit set in `GITHUB_SHA`, then run
`FINANCE_OS_PREVIEW_SMOKE=1 npm run smoke:frontend -- "$FRONTEND_ORIGIN" "$EXPECTED_SHA" dist/route-manifest.json`.
The preview mode accepts generated noindex shells when the manifest agrees,
requires `/status/`, and rejects runtime configuration outside the public
schema. In an authenticated preview, use the same checks with an authorized
transport. Keep normal production smoke in canonical mode.

Run `FINANCE_OS_STATUS_ONLY=1 npm run smoke:worker -- "$WORKER_ORIGIN"`
against isolated staging with `FINANCE_OS_FRONTEND_ORIGIN` set to the
allowlisted staging frontend. This does not trigger ingestion or a provider
refresh. The deployed staging Worker serves an earlier revision. Verify
the candidate bundle separately with `npm run worker:dry-run`.

The fixture suite covers disabled gateway, missing credentials and KV,
malformed responses, stale snapshots, and reference-only sources. Use the
same Linux CI browser and manifest tests for both cutover modes. Scene
navigation uses shared static anchors and adds no fetches. In Chromium at
390 x 844, with 4x CPU throttling, 150 ms delay and 1.6 Mbps downstream,
cold LCP was 1,192 to 1,164 ms for Integrations and 1,092 to 1,156 ms for
Status. Requests remained seven and five respectively. Worst CLS over
one cold and two repeats was 0.0041 and 0.0039, respectively, before and
after. Field timing and hosted sign-in measurements were unavailable.

## Free-tier limits reviewed 4 December 2026

| Platform | Constraint | Existing fallback |
|---|---|---|
| GitHub Actions | Standard hosted runners are free for public repositories. Private projects and artifact allowances depend on the account plan. [Billing and usage](https://docs.github.com/en/actions/concepts/billing-and-usage) | Run the same test commands locally. |
| Vercel Hobby | Personal, non-commercial use only. Up to 100 deployments per day and 100 MB of static uploads per deployment under the documented limits. Commercial use requires a different eligible hosting arrangement. [Limits](https://vercel.com/docs/limits) · [Fair use](https://vercel.com/docs/limits/fair-use-guidelines) | Serve the same static artifact on eligible hosting. |
| Cloudflare Workers and KV Free | 100,000 Worker requests and KV reads per day, 10 ms CPU per invocation, and 1,000 KV writes to different keys per day. [Workers](https://developers.cloudflare.com/workers/platform/limits/) · [KV](https://developers.cloudflare.com/kv/platform/limits/) | Keep cached snapshots dated and use existing official source links if data cannot refresh. |
| Supabase Free | 500 MB database, 5 GB egress, 1 GB file storage and 50,000 monthly active users. Free projects may pause after a week of inactivity. [Pricing](https://supabase.com/pricing) | Continue local study and retain/export device data while cloud access is unavailable. |

No paid dependency is required. Account-level usage and billing headroom
were not verified. Roll back by reverting the PR or restoring the prior
static artifact. No hosted settings, migrations, user records or Worker
deployments are part of this change.
