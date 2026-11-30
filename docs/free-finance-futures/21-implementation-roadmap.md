# Implementation roadmap

Sequences future rollout work and acceptance gates.

[Documentation index](README.md)

## Future phases and release gates

| Phase | Work | Exit evidence |
|---|---|---|
| 1. Baseline | Pin Git SHA, obtain CI artifacts and route manifest, map deploy versions and approved sources | Source/production revisions reconciled and verified routes captured. |
| 2. Free provider decisions | Review exact fields/license/quotas/cards, record usable alternatives | Each enabled dataset has dated evidence, audience, rights and fallback. |
| 3. Infrastructure | Reconcile DB parity/RLS, check Worker/KV and Vercel eligibility | Staging migration/rollback and cross-user tests pass; hosting decision documented. |
| 4. Existing providers | Repair stale/missing statuses, secure keys only for approved connectors, prove CORS and schedule behavior | Dedicated production smoke per provider includes timestamp, sample shape, source and health. |
| 5. Crypto pilot | Evaluate endpoint/geography/terms in target browsers and Worker, build one isolated venue UI | Policy and WS reconnect/sequence tested; quota and hidden-tab behavior measured. |
| 6. Traditional futures | Apply COT cadence changes and refresh contract data/reference/embeds | Correct contracts, position dates/previous-report deltas, exhausted and expired grant paths verified. |
| 7. Macro/news/SEC | Improve issuer releases, source feeds and optional SEC pilot | Null forecast and partial feed handling, filing revisions and publisher attribution tested. |
| 8. Academy | Embed verified catalog entries and stage feed discovery | Mobile and keyboard playback, timestamps, unavailable/consent states and link QA. |
| 9. Analytics | Choose pinned native chart and existing local compute approach | Closed-bar fixtures, CSV date validation, deltas/returns, warm-up and no lookahead. |
| 10. Rollout and optimization | Existing quality gates both cutovers; stage Worker, verify authorized DB/Worker/production; then enable features in steps | Run Python build, unittest, Node tests, structural validator, link/clean/release parity, browser smoke and wrangler dry run, then publish through reviewed PRs. |

Alternatives: CFTC PRE to official same-report archives; BLS API to BLS text series; Treasury XML to official download of the same curve; EIA API to same-series official EIA bulk; publisher RSS to official links; YouTube Atom discovery back to curated catalog; direct exchange disconnect to same-venue cached snapshots where allowed. Changing venues is a user-visible series switch, not a silent fallback. Keep cached values tied to their original provider and observation date.

| Phase | Status | Dependencies and risk |
|---|---|---|
| Baseline and infrastructure | BLOCKED | Worker version, API CORS and Supabase migration/RLS parity still require deployed evidence. |
| Provider decisions | READY FOR REVIEW | Approve source-by-source evidence and rights. |
| Existing adapter activation | BLOCKED | Production parity and optional credential consent. |
| Crypto pilot | NOT STARTED | Venue access and redistribution evidence. |
| Traditional futures / COT cadence | READY FOR REVIEW | Verify CFTC publisher transition; preserve already merged stale-request handling. |
| Macro/news/SEC, Academy and analytics | NOT STARTED | Baseline accepted; exact dataset permissions and relevant UI fixtures. |
| Rollout and optimization | BLOCKED | Owner approval and phased acceptance. |

Reserve APPROVED, IN PROGRESS and COMPLETED for tracked execution evidence. See [candidate files](23-files-to-modify.md) for ownership and [verification](22-testing-and-acceptance.md) for tests.

## Definition of done per implementation slice

| Slice | Implement in order | Depends on | Evidence to attach |
|---|---|---|---|
| Baseline | pin SHA → build → manifest compare → Worker version/CORS → DB RLS/migration parity | Target environment access | Actual frontend, Worker and migration evidence |
| Existing macro/COT | existing adapter fixture → cron/cache → existing route → existing asset → smoke | Baseline, issuer scope approval | On-site values, source dates, both healthy and degraded states |
| News and SEC | Fed/GDELT resilience → SEC issuer scope → REST adapter → Reports card | Access policy and allowlist | Browser screenshot or assertions plus test fixture output |
| Academy | curate records → player click → iframe/CSP → playlist order → mobile checks | Creator permission and host config | Normal playback in-site and blocked video fallback |
| Native analytics | authorize input → CSV/schema → chart → validated indicators | License scope and stable dates | Deterministic output and UI usability |
| Crypto | venue rights and smoke → market REST → one visible-tab WS → staged UI | Rights, regional access and quotas | Exact endpoint samples, reconnect test and disabled default |
| Release | tests → authorized preview → review/merge → deploy → production smoke | All scoped gates | SHA, URLs, flags, rollback and postdeploy read-only evidence |

Keep feature flags off for unapproved datasets. Status changes require acceptance evidence. Use the next topical recipe with the concrete existing render owner and tests in 17/22. Stop rollout if status or provenance is misleading and recover by disabling that feature or restoring compatible versions.

## Route parity evidence

Build the exact reviewed commit with `GITHUB_SHA` set to its full SHA and the same cutover configuration as the target. Run `npm run smoke:frontend -- <https-origin> <full-git-sha> dist/route-manifest.json`. The smoke checks the deployed SHA and core HTTP shells and reports missing and unexpected route keys. A route inventory match does not attest to Worker or database parity.

## Limitations and verification status

Statuses reflect review and implementation evidence. Research baseline is 28 November 2026 (IST).

## Related documents

[Free-tier limits and capacity](20-free-tier-limits-and-capacity.md) · [Testing and acceptance](22-testing-and-acceptance.md) · [Files to modify](23-files-to-modify.md)
