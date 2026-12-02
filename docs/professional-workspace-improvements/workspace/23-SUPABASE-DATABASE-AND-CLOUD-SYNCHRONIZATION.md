# 23 · Supabase database and cloud synchronization

## 1. Document metadata

| Field | Value |
|---|---|
| Repository and baseline | WHIZZ444YT/WHIZZ444-YT-OS · main · `3d21118dd3fa95e82b99d7d40d8d812443813a80` |
| Phase / version / priority | 6 / 1.0 / release gate |
| Direct prerequisites | 10, 11, 12, 13, 17, 21, 22 |
| Product surface | /account/ + private Academy editors |
| Deliverable | Map local feature records to existing tables first. Add missing private types using the schema below, then test with separate owner sessions. |

## 2. Autonomous agent role

Own supabase database and cloud synchronization as the database and synchronization engineer for Finance Intelligence OS.

## 3. Task objective

Map local feature records to existing tables first. Add missing private types using the schema below, then test with separate owner sessions. Deliver the observable result through /account/ + private Academy editors.

## 4. Existing repository analysis

Account writes use versionFilter and requireUpdatedRow. Academy progress has syncWrite and mergeRemote. Primary source: `assets/account.js`. The website uses Python generation, static HTML and progressive JavaScript. Review the current default branch before editing generated surfaces.

## 5. Reference HTML extraction

save() serializes dca_state to localStorage. Use per-owner records, acknowledgement and revision checks for cloud writes. Reference symbols: `loadState()`, `save()`. These interaction requirements stand independently of the original reference file.

## 6. Exact feature requirements

Inspect all existing Supabase migrations before proposing schema changes.

Known existing integration candidates include:

- `lesson_progress`
- `research_notes`
- `journal_trades`
- Watchlists
- Alert rules
- Existing private workspace records

Potential additional logical entities, only where existing tables cannot safely support the requirement:

- Learning notes.
- Learning journal entries.
- Learning activity.
- Assessment attempts.
- Assessment answers.
- Practice attempts.
- Assignment submissions.
- Learning goals.
- Bookmarks.
- User learning preferences.

Do not automatically create one new database table for every feature.

For every required migration specify:

- Exact table or existing schema change.
- Column names.
- Data types.
- Primary keys.
- Foreign keys.
- Ownership.
- Unique constraints.
- Validation constraints.
- Indexes.
- Row-level security policies.
- Insert permissions.
- Read permissions.
- Update permissions.
- Delete permissions.
- Account deletion behavior.
- Migration rollback or forward-recovery strategy.

### Synchronization requirements

- Guest learning support.
- Authenticated private cloud sync.
- Local draft recovery.
- Retry handling.
- Idempotent writes.
- Duplicate prevention.
- Account isolation.
- Conflict detection.
- Cross-device consistency.
- Expired session recovery.
- Visible synchronization status.

Never expose service-role keys or administrative credentials in frontend code.

Never silently overwrite newer records from another device.

### Proposed additive migration owned by this phase

Use the existing lesson_progress, journal_trades, research_notes, watchlists and their owner-scoped relationships for their current domains. First compare the migration history with the staging catalog. For feature records without an equivalent, introduce public.learning_records with user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, id uuid NOT NULL, kind text NOT NULL, content_id text NULL, schema_version integer NOT NULL DEFAULT 1 CHECK (schema_version > 0), revision bigint NOT NULL DEFAULT 1 CHECK (revision > 0), payload jsonb NOT NULL CHECK (jsonb_typeof(payload) = 'object'), updated_at timestamptz NOT NULL DEFAULT now(), deleted_at timestamptz NULL, PRIMARY KEY(user_id,id). Constrain kind to note, reflection, checkpoint, assessment, assignment, practice, scenario, goal, bookmark or preference. Include content version in payload when it depends on a catalog item. Content IDs refer to static versioned catalogs and must not be constrained to a nonexistent database table. Bound payload size and validate required fields by kind on the write path. Index (user_id,kind,updated_at DESC) and (user_id,content_id). Enforce one active canonical bookmark per owner/target with a partial unique index. Never store access tokens or attachment bytes in payload.

Use public.learning_mutations with user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE, op_id uuid, record_id uuid, result_revision bigint, request_hash text NOT NULL, PRIMARY KEY(user_id,op_id), and composite foreign key (user_id,record_id) to learning_records. The transaction checks auth.uid(), validates typed input, locks the addressed record, compares expected_revision (zero means create), then applies the change and stores the acknowledgement atomically. Repeat operation ID plus identical hash returns the original acknowledgement; reuse with different contents is invalid. Retry a concurrent duplicate after the first transaction commits. Keep operation records for the supported offline retry window and document expiry. Use tombstones so incremental readers observe deletion. Prohibit in-place edits to graded attempts and submitted revisions except owner deletion. Use server-assigned revision and timestamp for sync cursors with UUID tie-breaker.

Enable RLS on both tables before granting access. Grant owner-only SELECT using user_id=auth.uid(); revoke anon and PUBLIC access. Perform insert/update/delete through an authenticated, narrowly granted transactional function with explicit auth.uid() ownership checks, fixed search_path, qualified table names, no caller-supplied owner, and no direct client DML. For account erasure use the existing authorized delete flow and cascading foreign keys. Test positive owner CRUD, another authenticated owner, expired session, anonymous access, concurrent updates and replay on disposable PostgreSQL. Recovery is additive: disable the cloud writer, retain the device queue and records, and correct forward before resuming retries.

## 7. Target UI/UX

| Context | Reading and interaction order |
|---|---|
| Desktop | Account status → pending operations → conflict resolution. Keep the selected detail adjacent to its controlling list when space permits. |
| Mobile | Stack the same sequence in document order. Put the back action and context before the detail. Reflow controls at 320px and preserve selection across rotation. |

Render one primary action for the current task. Use labeled icons beside compact controls, 16px body text, 16–24px card padding and 8px control spacing. Reuse --os-bg, --os-text, --os-muted and --os-focus; express errors and progress with text plus color. Maintain visible keyboard focus, reduced-motion behavior and a recoverable error state.

## 8. Route mapping

Entry and destination: **/account/ + private Academy editors**. An arrow marked proposed identifies a new destination. Existing aliases, fragments, query dispatch and canonical tags follow the current manifest. Resolve catalog placeholders to existing IDs before linking. Add navigation at the closest owning section. For private information, guard reads with the active session even when the HTML shell is public.

## 9. Source file mapping

- `assets/account.js` — primary inspection and integration point.
- `assets/academy-learning.js` — related implementation or contract to preserve.
- `tests/database_contracts.sql` — related implementation or contract to preserve.
- `.github/workflows/database-contracts.yml` — related implementation or contract to preserve.

Proposed shared module: `assets/learning-records.mjs`. Phase 06 owns the device adapter; later phases extend its typed records. Reuse an equivalent from the merged baseline if available.

## 10. Frontend implementation specification

Map local feature records to existing tables first. Add missing private types using the schema below, then test with separate owner sessions. Derive displayed state from the underlying record or request. Announce asynchronous completion in a status region. Render user input as text. Keep descriptive anchors usable when enhancement fails. For data or verification phases, implement only the status and recovery surfaces required by this contract.

## 11. Backend implementation specification

Connect the existing Supabase session to the owner-scoped transaction described in section 6. On session expiry, refresh once, preserve the queue and require sign-in if refresh fails.

## 12. Database specification

This phase owns the additive SQL and RLS contracts in section 6. Run the migration twice from equivalent disposable baselines and compare results; never reapply non-idempotent historical files in production.

## 13. Data and state contracts

Cloud records carry owner, UUID, kind, schema version, revision, dirty state and operation ID. Immutable attempts use insert-once semantics.

Use a versioned record adapter with get/list/save/remove operations, owner scope (guest device or authenticated user UUID), record UUID, schemaVersion=1, revision starting at 1, opId, UTC updatedAt and optional tombstone. New collections start empty. IndexedDB transactions commit the record plus pending mutation together. Reuse the same opId on retry. A stale revision returns conflict and retains both values for review. Never auto-import guest records into an account. Keep guest drafts device-local until an explicit reviewed import. Under the local-only adapter show “Saved on this device”; show “Synced” only after server acknowledgement. Scope all reads and queues to the active principal, clear private in-memory data on logout and prevent late requests from painting the next session. Retain the legacy progress and replay adapters and keys.

## 14. Integration instructions

Start from /account/ + private Academy editors. Account writes use versionFilter and requireUpdatedRow. Academy progress has syncWrite and mergeRemote. Verify prerequisites 10, 11, 12, 13, 17, 21, 22 from merged behavior on the base branch. Use the verified source owners above and leave unrelated feature contracts to their assigned phase.

## 15. Step-by-step implementation

1. Check out the latest default branch, record its SHA and reproduce the current journey at the entry point. Capture IDs, URLs, visible actions and existing saved state.
2. Inspect `assets/account.js`, `assets/academy-learning.js`, `tests/database_contracts.sql`, `.github/workflows/database-contracts.yml`. Confirm applicable dependencies and branch from the verified base.
3. Establish the contract in section 13 and write a focused regression for this condition: A stale expected revision cannot overwrite a newer version. Replaying an acknowledged operation is harmless and another account sees zero rows.
4. Map local feature records to existing tables first. Add missing private types using the schema below, then test with separate owner sessions.
5. Integrate the actual data path, navigation, responsive layout and failure recovery. Exercise keyboard, narrow viewport and reload.
6. Run section 18 and compare preservation baselines. Repair regressions, update the relevant documentation and submit one focused PR.

## 16. Security and privacy

Scope persisted drafts to their principal. Validate decoded data before use, sanitize exports and never include private content in public indexes, logs or shared caches. Use disposable fixtures for testing.

## 17. Performance

Load detail and history on selection; page long histories and debounce draft writes while flushing before navigation. Avoid duplicate fetches and remove listeners or timers when leaving a view. Disclose field-measurement gaps separately from laboratory evidence.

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




Against disposable PostgreSQL 17 with the repository CI fixture, run `psql -v ON_ERROR_STOP=1 -h localhost -U postgres -d postgres -f tests/database_contracts.sql`.

## 19. Acceptance criteria

- A stale expected revision cannot overwrite a newer version. Replaying an acknowledged operation is harmless and another account sees zero rows.
- From /account/ + private Academy editors, exercise every requirement in section 6. Record one expected and observed result per requirement, including missing input or unavailable data.
- Verify a 320px phone viewport and a desktop viewport, keyboard-only interaction, reload and back navigation. Capture the applicable evidence with route and commit.
- The phase passes when its specific checks and applicable CI jobs pass and the preservation comparison has no unexplained differences.

## 20. Preservation requirements

Preserve stable concept, playbook, exercise and tutorial IDs; exact video URLs, timestamps, source attribution and deep links; versioned progress, journal, notes and watchlists; existing trade/risk calculations and public provider behavior. Compare both cutover modes where a route is affected. Account writes use versionFilter and requireUpdatedRow. Academy progress has syncWrite and mergeRemote.

## 21. Rollback and recovery

Revert the scoped application commit or restore its previous static artifact. Preserve persisted records and legacy readers; retain backups and pending writes. Disable any incompatible new writer, restore access through the prior reader and test the entry point before re-enabling writes. For database changes, retain owner protections and use additive forward repair.

## 22. Completion report

Return base and head SHA, changed paths, entry point, before/after behavior, test commands and exit codes, evidence, preservation differences, unresolved limitations, rollback action and PR URL. Mark untested environments explicitly.

## 23. Embedded autonomous execution prompt

> Work as the implementation owner for WHIZZ444YT/WHIZZ444-YT-OS, task 23, Supabase database and cloud synchronization. Read this supplied document in full. Check the latest default branch and dependencies 10, 11, 12, 13, 17, 21, 22. Inspect assets/account.js assets/academy-learning.js tests/database_contracts.sql .github/workflows/database-contracts.yml, reuse existing behavior and create a dedicated branch. Map local feature records to existing tables first. Add missing private types using the schema below, then test with separate owner sessions. Implement sections 6–17, including accessible layouts, persistence, offline and error behavior where specified. Verify from /account/ + private Academy editors. Required regression: A stale expected revision cannot overwrite a newer version. Replaying an acknowledged operation is harmless and another account sees zero rows. Preserve educational material, routes, financial calculations and private records. Run the specified tests, resolve defects, audit the diff, update documentation and report evidence. Commit, push and open one focused PR against the default branch for manual merge. Use a closing keyword only for a matching issue fully resolved. If a prerequisite blocks verified behavior, record the specific gap. Deliver working behavior and truthful status for every action.
