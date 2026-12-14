# Release and production sign-off checklist

For the professional workspace rollout, use the [Task 30 acceptance report](TASK-30-FINAL-ACCEPTANCE.md) and the revision-bound record. Build the proposed commit and record its mandatory environment evidence. Run `python3 scripts/check_release_acceptance.py <candidate-record.json> --require-ready` from the repository root. The check compares the record with `dist/route-manifest.json`. Pass `--manifest <candidate-manifest.json>` to use the corresponding manifest from a separate artifact directory.

Compare clean, separately built artifacts with `python3 scripts/check_content_identity.py <baseline-dist> <candidate-dist> <report.json>`. Review the report for both indexed and rendered lesson IDs and exact video placements. A display-title edit preserves identity when the lesson ID and route are retained. Review removed public lesson IDs before accepting the release.

## Code and release
- [ ] Confirm the feature PR has been merged into main.
- [ ] Confirm GitHub Actions quality gates are green on the merge commit.
- [ ] Confirm package.json, homepage badge and Service Worker cache use the same version.
- [ ] For an explicitly authorized versioned release, create the matching vX.Y.Z tag only after version consistency checks pass. Documentation-only PRs do not require a version bump or a new tag.
- [ ] If a versioned release was authorized and tagged, confirm the tag-triggered workflow publishes the GitHub Release.

## Vercel
- [ ] Confirm latest production deployment is Ready and linked to the expected main commit.
- [ ] Confirm the canonical `SITE_URL` and public production alias resolve to the intended deployment and record both values.
- [ ] Run `npm run smoke:frontend -- <https-origin> <full-git-sha> <reviewed-route-manifest.json>` with the artifact built for that environment. Check missing and unexpected routes and all reported manifest metadata differences before accepting the deployed artifact.
- [ ] Confirm Production is publicly accessible and Preview remains protected.
- [ ] Open every primary route and check for missing assets, 404s and client-side errors.
- [ ] After frontend deployment, verify Sessions & Calendar shows per-source freshness, partial/unavailable states, timezone conversion, date-only FOMC entries and official source links; confirm the route does not claim complete global coverage.
- [ ] Verify Speed Insights after real visitor traffic is collected.

## Cloudflare
- [x] Confirm Worker 2.0.0, KV namespace and 30-minute Cron are deployed; query-string redaction is enabled (19 November 2026).
- [ ] Record the current Worker deployment version, candidate version, bindings and live route checks. Treat earlier Worker version observations in this checklist as dated evidence.
- [ ] Configure server-side secrets in Cloudflare only; never commit them.
- [x] Smoke-test the existing production site's no-search COT snapshot after the bounded Worker update; the TFF futures-only UI showed a fresh response with position date 10 November 2026 (19 November 2026).
- [ ] After approved deployment, test `/health`, `/api/v1/providers`, news, macro, filtered and unfiltered COT variants, both Legacy schemas, and `/api/v1/events`, `/api/v1/events/eia`, `/api/v1/events/cftc`, `/api/v1/events/fomc` individually; verify ingestion logs, cache/stale behavior and Supabase upserts after a real configured run.

## Supabase
- [ ] Compare repository migration versions and names with production history for the release candidate. On 1 December 2026 the five repository versions from `20261120110000` through `20261129123000` were absent from production history. Compare version and migration name, then verify intended objects and policies against the live catalog when versions differ. The workspace composite indexes have source version `20261108163000` and production version `20261108163224` with the same name. Confirm the index definitions before planning any replay. The production economic observation revision archive remains an open rollout gate. Record the migration and catalog evidence in the [production acceptance checklist](free-api-integration/delivery/27-FINAL-ACCEPTANCE-CHECKLIST.md) and [rollout issue #195](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/195).
- [x] Confirm RLS and security/health advisors are clean (19 November 2026). Two-user runtime isolation remains a separate test below.
- [ ] Test a real user signup, confirmation, login, logout and cross-device session refresh.
- [ ] Test owner-scoped journal, watchlist, notes, alert and lesson-progress reads/writes.
- [x] Apply and verify `20261119125110_complete_private_workspace_records` and `20261119125044_add_cot_report_observations` on the active production project (19 November 2026).
- [ ] Deploy the `delete-account` function with exact `APP_ORIGIN` and server-only Supabase Auth secrets; verify reauthentication, attachment cleanup and account deletion with disposable test users.
- [ ] Keep `accountDeletionEnabled: false` until the deployed deletion workflow passes disposable-user verification; enable the public UI flag only as part of that verified release.
- [ ] Run two-user RLS checks for select/insert/update/delete across every private entity and test a forged foreign record ID.
- [ ] Export a test workspace with more than one page of records and private chart files; verify round-trip JSON and no cross-user objects.
- [ ] Test offline Academy progress retry, session refresh, expired watchlist/alert state and alert duplicate suppression with dedicated accounts.
- [ ] Reconcile the 15 imported contract specifications against official exchange sources.

## Market-data boundaries
- [ ] Do not describe cached public snapshots as real-time exchange data.
- [ ] Do not publish a futures strategy performance ranking without reproducible OOS evidence.
- [ ] Confirm data source licensing and redistribution rights before exposing exchange feeds.

## Public UI evidence for v1.1.0

- [ ] Record the reviewed commit and preview URL.
- [ ] Review Home, Learn, C34 and Charts at 320, 360, 390, 768, 1280 and 1440 CSS px in both themes, with a 200% zoom check.
- [ ] Record keyboard focus, drawer return, phone touch targets and reduced motion outcomes.
- [ ] Archive dated screenshots and the mobile Lighthouse report when field measurements are unavailable. Report LCP and CLS as lab observations and keep field INP pending unless field data exists.


## Evidence maintenance

Checked items with dates are historical observations for the recorded revision, not automatic approval of a later rollout. For the subsequent free-data workstreams consult [the final acceptance record](free-api-integration/delivery/27-FINAL-ACCEPTANCE-CHECKLIST.md). Record the current Git SHA, frontend deployment, Worker version, database migration parity and provider smoke evidence independently. Mark unavailable checks as pending; retain the rollback targets and do not publish a release solely for a documentation update.
