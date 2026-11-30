# Free-tier limits and capacity

Estimates traffic and capacity under free plans.

[Documentation index](README.md)

## Traffic estimates and quota checks

Planning model uses daily active users, two visits/user/day, six dynamic reads/visit at 30 KiB compressed each, 0.5 MiB static bytes/visit, 30-day month. Private workspace model is 20% active, 10 reads or writes at 5 KiB/day each, and 100 KiB stored per active workspace. Crypto connection estimate uses 5% of daily users concurrent at peak, one direct browser WS per participant; no relay bandwidth in the model. These are scenario inputs, not observed analytics. Cache hits at the Worker Cache API can reduce KV operations. Browser cache can reduce both requests and transferred bytes.

| DAU | Worker GET/day | Dynamic GiB/30 days | Static GiB/30 days | DB GiB egress/month est. | Workspace MiB | Peak direct WS |
|---:|---:|---:|---:|---:|---:|---:|
| 10 | 120 | 0.10 | 0.29 | 0.003 | 0.20 | 1 |
| 50 | 600 | 0.51 | 1.46 | 0.014 | 0.98 | 3 |
| 100 | 1,200 | 1.03 | 2.93 | 0.029 | 1.95 | 5 |
| 500 | 6,000 | 5.15 | 14.65 | 0.143 | 9.77 | 25 |
| 1,000 | 12,000 | 10.30 | 29.30 | 0.286 | 19.53 | 50 |

At most one KV read per public request plus a small schedule overhead produces roughly 12k reads/day at 1,000 DAU before edge-cache savings. A design example of 20 snapshots at four daily jobs, two KV writes each, plus 48 dispatch keys results in 208 writes/day. Measure current background dispatch, retries, logs, KV reads-per-response and previously used budget before choosing thresholds. Thirty snapshots × 120 KiB + last-known-good copies is approximately 7 MiB. DB estimates exclude indices, backups and revisions. Track actual Postgres sizes and separate durable history retention from private data. A naïve 5-second polling chart for 50 simultaneous visitors adds 36,000 Worker requests per hour; cap and pause polling or use approved direct WS. Cap project usage before quotas, avoid pay-as-you-go products, and degrade to static/reference/last-good views when the budget is reached. Scope infrastructure changes to explicitly free accounts. [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) · [Supabase pricing](https://supabase.com/pricing)

The [hosting comparison](15-free-infrastructure-architecture.md) gives plan allowances, account restrictions and mitigation. Verify usage classes and pressure from traffic bursts, background jobs and retries against actual dashboards before rollout.

## Operational acceptance

Measure daily Worker requests, subrequests per route, CPU, KV reads/writes and object sizes, Supabase egress/storage and static traffic in preview and during rollout. Compare 10–1,000 DAU modeled values above with actual results. Budget headroom at the feature level; suspend optional poll/refresh on quota pressure while keeping the static site and authorized stale views available. Model bursts independently of average traffic and track direct venue WS separately from Worker traffic. If the hosting purpose changes to commercial, complete host terms and migration review before relying on Vercel Hobby.

## Optional news refresh pause

Set the Worker environment variable `GDELT_REFRESH_PAUSED=1` during quota pressure. Scheduled and on-demand GDELT refreshes stop. News still serves eligible snapshots under their original age limit, and official Fed releases remain independent. Remove the variable or set it to `0` to resume. Use the target environment's Worker configuration and verify `refresh.status: paused` on `GET /api/v1/news?refresh=1`. This manual control does not calculate account-wide usage or alter the hosting plan.

## Limitations and verification status

Traffic is modeled; existing usage has not been measured. Research baseline is 28 November 2026 (IST).

## Related documents

[Free infrastructure architecture](15-free-infrastructure-architecture.md) · [Data architecture and caching](18-data-architecture-and-caching.md) · [Risks and open questions](24-risks-and-open-questions.md)
