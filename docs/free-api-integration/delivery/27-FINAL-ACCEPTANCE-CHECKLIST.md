# 27 · Final acceptance checklist

[Documentation index](../README.md) · [Implementation sequence](26-IMPLEMENTATION-SEQUENCE.md) · [Deployment and live verification](25-DEPLOYMENT-AND-LIVE-VERIFICATION.md)

**Decision on 27 November 2026 (IST)** — The production frontend passed the route checks below. Full production acceptance is **blocked** pending the Worker, database and provider checks. Keep each optional feature disabled until its independent activation conditions pass.

## Revision and evidence

| Layer | Observed evidence | Acceptance |
|---|---|---|
| GitHub | [Audited main commit `6c24fa7a2393`](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/commit/6c24fa7a239309925516817a84396bdcc04084d6) includes Docs 00–26. [Quality Gates](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/actions/runs/45951421037) and [Database Contracts](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/actions/runs/45951420868) passed on this revision. | Staged evidence for repository, fixture and browser checks |
| Vercel | [Production deployment `dpl_DZmprxVj31KGz1qhoedozMSTsSrd`](https://vercel.com/whizz444yt-7353/finance-intelligence-os/DZmprxVj31KGz1qhoedozMSTsSrd) was Ready. The [public route manifest](https://finance-intelligence-os-whizz444yt-7353.vercel.app/route-manifest.json) reported the same full SHA and 465 routes. | Live frontend revision verified |
| Cloudflare | Production deployment `31ded4a8-ee34-4d73-84f8-ed59523d381c` routes 100% to Worker version `9d25d09f-d340-44a7-b41e-e6ad60762d12`. Deployment history dates it to 21 November 2026. Its Git SHA and the candidate's live status/CORS are unverified. | Blocked pending candidate Worker deploy and read-only smoke |
| Supabase | Linked migration history ends at `20261119125110`. The four newer repository migrations listed below are absent from that history. Disposable PostgreSQL CI passed. | Blocked pending production migration parity and RLS verification |

**Live** means directly observed on the production frontend or control plane for the identified revision. **Staged** means the repository or disposable environment passed, with live acceptance pending. **Optional** means omission is supported. **Blocked** means required release evidence is missing or the observed state failed.

## Baseline sign-off

| Workstream | State | Evidence and remaining owner action |
|---|---|---|
| 00–04 · Audit, provider registry, gateway, credentials and data contracts | Staged | [Merged evidence](26-IMPLEMENTATION-SEQUENCE.md) and CI cover source decisions, configuration isolation, auth and data contracts. Confirm exact grants and production Worker/database versions. |
| 05–07 · Overview, Desk, Charts and Markets | Live / staged | Home and Charts returned HTTP 200 on the verified frontend. Charts sent the enforcing frame CSP. CI covered chart fallback, market links and responsive shell. Hosted widget delay and live market observations require separate evidence. |
| 08 · Volume and open interest | Staged / optional | CI covers CFTC weekly reporting and licensed display gates. Verify CFTC live observations in the target Worker. Leave licensed exchange rows disabled until future-dated entitlements and migration parity are confirmed. |
| 09 · Economic calendar | Staged | Publisher fixtures, timestamps and timezone behavior passed CI. Capture live publisher state, data dates and age in preview, then verify the production status. |
| 10 · News | Blocked | GDELT KV status was unavailable. Validate approved official links and revisit GDELT status after Worker rollout. |
| 11–13 · US macro, Treasury, Fed and energy | Staged / optional | BLS, Fed/Treasury and EIA paths have fixtures. Live anonymous sample and Treasury yield status still need verification. BEA/EIA observations need optional owner credentials. FRED remains reference-first until series-specific approval. |
| 14–15 · Global macro and COT | Staged | CI covers reference and snapshot fallbacks plus historical comparisons. Run the preview provider sample with observation dates and ages. |
| 16 · Agriculture | Optional | Absent from production route manifest. Keep the build flag disabled unless the owner selects the reference page. Data ingestion remains a separate rights decision. |
| 17 · Reports and publications | Live | Production Reports returned HTTP 200 with the shared shell. CI checks responsive rendering and reference links. |
| 18–20 · Data Health, Integration Setup and scheduling | Live shell / blocked backend | Setup shell returned HTTP 200. QA includes missing/blocked credential fixtures. Verify actual anonymous setup response, exact allowed Origin, retry state and Worker/KV quota telemetry on the candidate. |
| 21–22 · Strategy Lab, navigation and compatibility | Live shell / staged persistence | Strategy Lab, Account, Academy, Risk and ICT bookmark routes returned HTTP 200. Account is non-indexable in manifest. CI covers responsive layouts, keyboard, prior routes and account fixture isolation. Verify owner-scoped persistence in the target backend. |
| 23–26 · Security, QA, deployment and sequence | Staged / blocked rollout | CI and frontend CSP verified. Production DB/Worker gates and rollback evidence below remain open. |

## Production provider observations

Sampled control-plane KV status on 27 November 2026. The checked timestamps are in IST. Observation dates were absent in these records. These samples measure the recorded state of the active Worker, so they do not establish the candidate's live API contract.

| Dataset | Recorded state | Last attempt (IST) | Candidate freshness or fallback rule |
|---|---|---|---|
| GDELT discovery | Unavailable | 11:30:28 | Stale at 1 hour from the last success, unavailable at 72 hours |
| BEA economic observations | Not configured | 11:00:28 | 6-hour freshness, up to 12 hours of eligible retained data. Calendar remains available separately. |
| EIA economic observations | Not configured | 06:30:28 | 6-hour freshness, up to 12 hours of eligible retained data. Publisher schedule remains separate. |
| Treasury daily par yields | Status key absent | Unknown | 12-hour freshness, up to 24 hours of eligible retained data. Use official reference while unavailable. |

Record actual observation date, last successful retrieval, retrieval age, authorization and result for each enabled dataset when running [Doc 25 smoke](25-DEPLOYMENT-AND-LIVE-VERIFICATION.md). Use [Data Health](https://finance-intelligence-os-whizz444yt-7353.vercel.app/data-health/) for runtime status and publisher links.

## Full-pack recheck on 27 November 2026 (IST)

Audited all 30 Markdown files against [main at `1cd812375cdc`](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/commit/1cd812375cdcd1d7977b57083b4a78c6b1fb08a6). Internal links and historical GitHub paths were checked at their pinned revisions. Updated confirmed broken or superseded publisher links. API examples that require specific query parameters, credentials or publisher access remain documentation references. Link access is independent of dataset reuse rights.

Supabase still reports the migration gaps below. Cloudflare's active Worker version did not change since the previous audit. Complete the approved rollout and retest live source and CORS status before production acceptance.

## Remaining production gates

- [ ] Review and apply applicable migrations in dependency order, then confirm production history and RLS. The missing versions observed were `20261120110000` (futures observations), `20261126120000` (economic revisions), `20261126130000` (direct FRED read gate) and `20261127120000` (required futures display expiry).
- [ ] Record the candidate Cloudflare version ID and exact CORS origin, verify anonymous status and safe setup projection, and record approved preview dataset samples and budget measurements.
- [ ] Verify preview and production bindings, per-dataset rights and validity, owner-scoped persistence, and current plan eligibility. Keep optional credentials and feeds independent.
- [ ] Pin previous deployment IDs and verify rollback access before production activation. A prior ready Vercel candidate is `dpl_EhsnCDjDxMJhuTTaJT63TJTC4QVc` at `8c3d272a5f48`. The observed Worker version above is a pre-activation reference. Confirm recovery access and independently test the relevant target before relying on either.
- [ ] After promotion, check the deployed Vercel SHA, Worker version and migration history, rerun exact-origin and anonymous smoke, and record owner sign-off. If acceptance fails, disable the affected integration and follow the pinned rollback procedure in Doc 25.

No production migration, Worker deployment or rollback was executed during this read-only audit.

### Economic observation revision archive ([#195](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/195))

- **Isolated staging, 1 December 2026 (IST)** — The archive exists and the update trigger is enabled. The revision migration is recorded under staging version `20261129132927` with name `repo_20261126120000_preserve_economic_observation_revisions`. A rolled-back transaction under `service_role` inserted a synthetic observation, updated its value from 10 to 12, and verified one archived prior value of 10. An older upsert returned no affected row, preserved 12 and its retrieval timestamp, and left the archive count at one. See the repository's [database contracts](../../../tests/database_contracts.sql) for the matching fixture.
- **Production, 1 December 2026 (IST)** — At repository revision `3471d510b906`, the catalog query below returned `migration_applied=false`, `archive_exists=false`, and `trigger_active=false`. Production migration history has 14 entries and ends at `20261119125110`. The repository migration is [`20261126120000`](../../../supabase/migrations/20261126120000_preserve_economic_observation_revisions.sql).
- **Owner decision pending** — Compare the production migration list with the pinned repository and review the complete dry-run order before approving any rollout. Establish the recovery point and confirm recovery access using [Doc 25](25-DEPLOYMENT-AND-LIVE-VERIFICATION.md). If the release is rolled back, disable revision-dependent consumers and preserve any archived rows for a reviewed database correction. Record the owner's decision and exact approved migration set in the release record.

### Production rollout review

The 5 December 2026 IST catalog recheck on main `8fcfd3b58a73` still found 14 production migration records and no archive or trigger. The staging archive and enabled trigger were present. A second rollback-only staging fixture confirmed one archived prior value, no extra row on an identical retry and preservation of the latest value and timestamp on an older replay. Review [the issue evidence](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/195#issuecomment-7432578469).

Before requesting approval, compare the production catalog and migration history with the pinned repository and the dry-run plan. Record the exact pending versions and their order. Staging records the archive under a different version, so compare the SQL and catalog objects as well as the version IDs. Review the column grant on `economic_observations` because the migration replaces table-level browser reads with an explicit list of allowed columns. Confirm public readers select approved columns and service-role ingestion can append to the archive and use its identity sequence.

After the approved rollout, record the migration version, rollout date, release reference and query output. Require every result below to be true before completing the gate. If verification fails, disable revision-dependent consumers and use the recovery decision from [Doc 25](25-DEPLOYMENT-AND-LIVE-VERIFICATION.md). Preserve any archived observations.

```sql
with archive as (
  select to_regclass('public.economic_observation_revisions') as relation,
         to_regclass('public.economic_observation_revisions_id_seq') as sequence
)
select
  exists (
    select from supabase_migrations.schema_migrations
    where version = '20261126120000'
  ) as migration_applied,
  archive.relation is not null as archive_exists,
  exists (
    select from pg_trigger
    where tgrelid = to_regclass('public.economic_observations')
      and tgname = 'economic_observations_archive_revision'
      and tgfoid = to_regprocedure('public.archive_economic_observation_revision()')
      and tgenabled in ('O', 'A')
      and not tgisinternal
  ) as trigger_active,
  exists (
    select from pg_class where oid = archive.relation and relrowsecurity
  ) as archive_rls_enabled,
  coalesce(
    not has_table_privilege('anon', archive.relation, 'SELECT, INSERT')
    and not has_table_privilege('authenticated', archive.relation, 'SELECT, INSERT'),
    false
  ) as browser_archive_access_denied,
  coalesce(
    has_table_privilege('service_role', archive.relation, 'SELECT')
    and has_table_privilege('service_role', archive.relation, 'INSERT')
    and has_sequence_privilege('service_role', archive.sequence, 'USAGE'),
    false
  ) as archive_writer_access
from archive;
```

