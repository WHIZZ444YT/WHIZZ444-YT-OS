# 28 · Github, Vercel, Cloudflare and Supabase integration

## 1. Document metadata

| Field | Value |
|---|---|
| Repository and baseline | WHIZZ444YT/WHIZZ444-YT-OS · main · `3d21118dd3fa95e82b99d7d40d8d812443813a80` |
| Phase / version / priority | 7 / 1.0 / planned feature |
| Direct prerequisites | 23, 24, 27 |
| Product surface | /data-health/integrations/ + /status/ |
| Deliverable | Build preview for the same revision, dry-run Worker bundling, check origin configuration and exercise disabled, missing and stale provider states. |

## 2. Autonomous agent role

Own github, vercel, cloudflare and supabase integration as the release and verification engineer for Finance Intelligence OS.

## 3. Task objective

Build preview for the same revision, dry-run Worker bundling, check origin configuration and exercise disabled, missing and stale provider states. Deliver the observable result through /data-health/integrations/ + /status/.

## 4. Existing repository analysis

Static build and existing Worker release jobs are separate integration points; database contracts use disposable PostgreSQL. Primary source: `vercel.json`. The website uses Python generation, static HTML and progressive JavaScript. Review the current default branch before editing generated surfaces.

## 5. Reference HTML extraction

The reference operates in a browser with local writes. Hosted status must distinguish local persistence, remote acknowledgement and upstream availability. Reference symbols: `save()`, `updateProgress()`. These interaction requirements stand independently of the original reference file.

## 6. Exact feature requirements

Maintain compatibility with the existing infrastructure.

### GitHub

- Preserve current source organization.
- Use dedicated branches.
- Create focused pull requests.
- Maintain existing CI workflows.
- Avoid duplicate issues and PRs.
- Keep documentation synchronized with implementation.
- Do not commit secrets.
- Do not automatically merge PRs.

### Vercel

- Preserve the existing static build architecture.
- Preserve routing.
- Preserve deployment settings.
- Preserve security headers.
- Verify build output.
- Check preview deployments.
- Verify production compatibility.
- Avoid unnecessary serverless functions.

### Cloudflare

- Preserve the existing Workers architecture.
- Preserve DNS configuration.
- Preserve financial data gateway functionality.
- Avoid introducing redundant gateways.
- Maintain cache and rate-limit behavior.
- Protect provider credentials.
- Preserve source attribution and market-data entitlement controls.

### Supabase

- Reuse existing authentication.
- Reuse the existing database.
- Add only necessary migrations.
- Maintain private record ownership.
- Preserve existing user records.
- Verify RLS.
- Minimize unnecessary database requests.

### Mandatory free-tier requirement

The implementation must target the existing free-tier infrastructure.

Do not introduce mandatory:

- Paid AI APIs.
- Paid databases.
- Paid market-data subscriptions.
- Paid icon libraries.
- Paid search services.
- Paid analytics platforms.
- Paid charting libraries.
- Paid authentication providers.
- Additional paid hosting.

Do not assume free tiers provide unlimited usage.

Verify current platform limits and applicable usage terms before implementation. Document any feature that cannot safely operate within them and provide a reasonable fallback.



## 7. Target UI/UX

| Context | Reading and interaction order |
|---|---|
| Desktop | Environment → component health → verification detail. Keep the selected detail adjacent to its controlling list when space permits. |
| Mobile | Stack the same sequence in document order. Put the back action and context before the detail. Reflow controls at 320px and preserve selection across rotation. |

Use this arrangement for evidence and review surfaces; changes to the public UI require a verified defect within this task. Maintain visible keyboard focus, reduced-motion behavior and a recoverable error state.

## 8. Route mapping

Entry and destination: **/data-health/integrations/ + /status/**. An arrow marked proposed identifies a new destination. Existing aliases, fragments, query dispatch and canonical tags follow the current manifest. Resolve catalog placeholders to existing IDs before linking. Add navigation at the closest owning section. For private information, guard reads with the active session even when the HTML shell is public.

## 9. Source file mapping

- `vercel.json` — primary inspection and integration point.
- `cloudflare/wrangler.toml` — related implementation or contract to preserve.
- `cloudflare/src/index.js` — related implementation or contract to preserve.
- `.github/workflows/quality.yml` — related implementation or contract to preserve.
- `.github/workflows/release.yml` — related implementation or contract to preserve.


## 10. Frontend implementation specification

Build preview for the same revision, dry-run Worker bundling, check origin configuration and exercise disabled, missing and stale provider states. Derive displayed state from the underlying record or request. Announce asynchronous completion in a status region. Render user input as text. Keep descriptive anchors usable when enhancement fails. For data or verification phases, implement only the status and recovery surfaces required by this contract.

## 11. Backend implementation specification

Exercise existing Worker and Supabase bindings on isolated staging. Keep provider caching, pacing, attribution and fallback behavior at the existing gateway.

## 12. Database specification

No new database migration belongs to this task. Preserve historical migrations and owner controls. Check dependent schemas read-only wherever this journey displays private data.

## 13. Data and state contracts

Environment matrix records public origin, artifact SHA, binding names, capability status and fallback with no credential values.

Represent absent, loading, restricted, empty and failed observations distinctly. Retain route and content identity across refresh. Unknown input must leave existing state intact.

Build an environment matrix for preview/staging/production using public origins and binding names only. Confirm staging Worker, KV and Supabase are isolated before writes. Compare deployed frontend sourceCommit to reviewed SHA; verify allowed origin and provider freshness; exercise fallback without a paid provider. Missing operator access or budget evidence marks only those gates blocked.

## 14. Integration instructions

Start from /data-health/integrations/ + /status/. Static build and existing Worker release jobs are separate integration points; database contracts use disposable PostgreSQL. Verify prerequisites 23, 24, 27 from merged behavior on the base branch. Use the verified source owners above and leave unrelated feature contracts to their assigned phase.

## 15. Step-by-step implementation

1. Check out the latest default branch, record its SHA and reproduce the current journey at the entry point. Capture IDs, URLs, visible actions and existing saved state.
2. Inspect `vercel.json`, `cloudflare/wrangler.toml`, `cloudflare/src/index.js`, `.github/workflows/quality.yml`, `.github/workflows/release.yml`. Confirm applicable dependencies and branch from the verified base.
3. Establish the contract in section 13 and write a focused regression for this condition: Preview serves the reviewed SHA and exposes no private credential; missing binding produces documented fallback without changing production.
4. Build preview for the same revision, dry-run Worker bundling, check origin configuration and exercise disabled, missing and stale provider states.
5. Integrate the actual data path, navigation, responsive layout and failure recovery. Exercise keyboard, narrow viewport and reload.
6. Run section 18 and compare preservation baselines. Repair regressions, update the relevant documentation and submit one focused PR.

## 16. Security and privacy

Escape generated labels and validate external URLs. Preserve CSP, public/private separation, gateway entitlement controls and existing authentication. Use disposable fixtures for testing.

## 17. Performance

Reuse the shared static shell and existing assets; collect before/after timings on the same route and device profile. Avoid duplicate fetches and remove listeners or timers when leaving a view. Disclose field-measurement gaps separately from laboratory evidence.

## 18. Testing commands

From the repository root on the CI Linux runtime:

```sh
npm ci
python3 scripts/build_site.py
python3 -m unittest discover -s tests -v
node --test tests/*.mjs
python3 scripts/validate.py
python3 scripts/audit_internal_links.py
```

For the reviewed staging origin and SHA, run the following in the CI Linux shell with FRONTEND_ORIGIN, EXPECTED_SHA and WORKER_ORIGIN supplied by that environment. Generate the expected manifest from the corresponding commit.

```sh
npm run smoke:frontend -- "$FRONTEND_ORIGIN" "$EXPECTED_SHA" dist/route-manifest.json
npm run smoke:worker -- "$WORKER_ORIGIN"
```

For parity, build with ICT_TERMINAL_CUTOVER=0, copy dist/route-manifest.json to a temporary standard-routes.json, rebuild with ICT_TERMINAL_CUTOVER=1 and run `python3 scripts/check_release_parity.py "$TMPDIR/standard-routes.json" dist/route-manifest.json` using the same temporary directory. For the Chromium runner use the Playwright install, local server on port 8798 and two directory arguments shown in .github/workflows/quality.yml. Unavailable environments are recorded as blocked.


Run `python3 scripts/check_clean_artifact.py` and `npm run worker:dry-run` for artifact and bundling verification.

Against disposable PostgreSQL 17 with the repository CI fixture, run `psql -v ON_ERROR_STOP=1 -h localhost -U postgres -d postgres -f tests/database_contracts.sql`.

## 19. Acceptance criteria

- Preview serves the reviewed SHA and exposes no private credential; missing binding produces documented fallback without changing production.
- From /data-health/integrations/ + /status/, exercise every requirement in section 6. Record one expected and observed result per requirement, including missing input or unavailable data.
- Verify a 320px phone viewport and a desktop viewport, keyboard-only interaction, reload and back navigation. Capture the applicable evidence with route and commit.
- The phase passes when its specific checks and applicable CI jobs pass and the preservation comparison has no unexplained differences.

## 20. Preservation requirements

Preserve stable concept, playbook, exercise and tutorial IDs; exact video URLs, timestamps, source attribution and deep links; versioned progress, journal, notes and watchlists; existing trade/risk calculations and public provider behavior. Compare both cutover modes where a route is affected. Static build and existing Worker release jobs are separate integration points; database contracts use disposable PostgreSQL.

## 21. Rollback and recovery

Revert the scoped application commit or restore its previous static artifact. Preserve persisted records and legacy readers; retain backups and pending writes. Disable any incompatible new writer, restore access through the prior reader and test the entry point before re-enabling writes. For database changes, retain owner protections and use additive forward repair.

## 22. Completion report

Return base and head SHA, changed paths, entry point, before/after behavior, test commands and exit codes, evidence, preservation differences, unresolved limitations, rollback action and PR URL. Mark untested environments explicitly.

## 23. Embedded autonomous execution prompt

> Work as the implementation owner for WHIZZ444YT/WHIZZ444-YT-OS, task 28, Github, Vercel, Cloudflare and Supabase integration. Read this supplied document in full. Check the latest default branch and dependencies 23, 24, 27. Inspect vercel.json cloudflare/wrangler.toml cloudflare/src/index.js .github/workflows/quality.yml .github/workflows/release.yml, reuse existing behavior and create a dedicated branch. Build preview for the same revision, dry-run Worker bundling, check origin configuration and exercise disabled, missing and stale provider states. Implement sections 6–17, including accessible layouts, persistence, offline and error behavior where specified. Verify from /data-health/integrations/ + /status/. Required regression: Preview serves the reviewed SHA and exposes no private credential; missing binding produces documented fallback without changing production. Preserve educational material, routes, financial calculations and private records. Run the specified tests, resolve defects, audit the diff, update documentation and report evidence. Commit, push and open one focused PR against the default branch for manual merge. Use a closing keyword only for a matching issue fully resolved. If a prerequisite blocks verified behavior, record the specific gap. Deliver working behavior and truthful status for every action.
