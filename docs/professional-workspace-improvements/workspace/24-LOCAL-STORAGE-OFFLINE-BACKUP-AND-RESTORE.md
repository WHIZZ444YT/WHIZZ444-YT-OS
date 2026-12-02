# 24 · Local storage, offline, backup and restore

## 1. Document metadata

| Field | Value |
|---|---|
| Repository and baseline | WHIZZ444YT/WHIZZ444-YT-OS · main · `3d21118dd3fa95e82b99d7d40d8d812443813a80` |
| Phase / version / priority | 6 / 1.0 / planned feature |
| Direct prerequisites | 23 |
| Product surface | /account/ + Academy settings (proposed control) |
| Deliverable | Preview import counts and conflicts, stage changes, commit as one transaction and retain the previous snapshot until restore is verified. |

## 2. Autonomous agent role

Own local storage, offline, backup and restore as the product and integration engineer for Finance Intelligence OS.

## 3. Task objective

Preview import counts and conflicts, stage changes, commit as one transaction and retain the previous snapshot until restore is verified. Deliver the observable result through /account/ + Academy settings (proposed control).

## 4. Existing repository analysis

sw.js has a public-shell allowlist; the practice module supplies upgradeJournalBackup and journalRestorePlan. Primary source: `sw.js`. The website uses Python generation, static HTML and progressive JavaScript. Review the current default branch before editing generated surfaces.

## 5. Reference HTML extraction

exportData() serializes a single state blob; exportReport() emits CSV. Add schema validation, preview, transactional restore and safe spreadsheet cells. Reference symbols: `exportData()`, `exportReport()`, `loadState()`. These interaction requirements stand independently of the original reference file.

## 6. Exact feature requirements

Improve local persistence and recovery.

Include:

- Guest learning storage.
- Browser draft preservation.
- Recoverable unsaved notes.
- Offline learning progress.
- Synchronization queue.
- Retry policies.
- Versioned local storage.
- Storage quota handling.
- Corrupted data recovery.
- Safe migration from legacy local records.
- JSON backup.
- CSV export.
- Markdown export.
- Validated import.
- Duplicate detection.
- Restore preview.
- Explicit user confirmation.

Prevent private data from appearing under another user's account on a shared device.

Do not indiscriminately cache private API responses in the service worker.

Clearly distinguish:

- Saved on this device.
- Pending synchronization.
- Saved to cloud.
- Synchronization failed.
- Offline.

Do not display a successful save notification before the relevant storage operation succeeds.



## 7. Target UI/UX

| Context | Reading and interaction order |
|---|---|
| Desktop | Offline status → export or choose file → preview → restore result. Keep the selected detail adjacent to its controlling list when space permits. |
| Mobile | Stack the same sequence in document order. Put the back action and context before the detail. Reflow controls at 320px and preserve selection across rotation. |

Render one primary action for the current task. Use labeled icons beside compact controls, 16px body text, 16–24px card padding and 8px control spacing. Reuse --os-bg, --os-text, --os-muted and --os-focus; express errors and progress with text plus color. Maintain visible keyboard focus, reduced-motion behavior and a recoverable error state.

## 8. Route mapping

Entry and destination: **/account/ + Academy settings (proposed control)**. An arrow marked proposed identifies a new destination. Existing aliases, fragments, query dispatch and canonical tags follow the current manifest. Resolve catalog placeholders to existing IDs before linking. Add navigation at the closest owning section. For private information, guard reads with the active session even when the HTML shell is public.

## 9. Source file mapping

- `sw.js` — primary inspection and integration point.
- `assets/account.js` — related implementation or contract to preserve.
- `assets/academy-learning.js` — related implementation or contract to preserve.
- `assets/ict-practice-state.mjs` — related implementation or contract to preserve.

Proposed shared module: `assets/learning-records.mjs`. Phase 06 owns the device adapter; later phases extend its typed records. Reuse an equivalent from the merged baseline if available.

## 10. Frontend implementation specification

Preview import counts and conflicts, stage changes, commit as one transaction and retain the previous snapshot until restore is verified. Derive displayed state from the underlying record or request. Announce asynchronous completion in a status region. Render user input as text. Keep descriptive anchors usable when enhancement fails. For data or verification phases, implement only the status and recovery surfaces required by this contract.

## 11. Backend implementation specification

Use the local adapter for newly introduced learning record types until phase 23 connects cloud synchronization. Preserve existing authenticated paths for progress and account records. Never send drafts through the public Worker.

## 12. Database specification

No new database migration belongs to this task. Preserve historical migrations and owner controls. New learning-domain data works locally before the shared cloud rollout. Existing supported account and progress fields continue through their current APIs.

## 13. Data and state contracts

Backup envelope has format, version, exportedAt, entity counts and typed records; unknown future versions fail before writes.

Use a versioned record adapter with get/list/save/remove operations, owner scope (guest device or authenticated user UUID), record UUID, schemaVersion=1, revision starting at 1, opId, UTC updatedAt and optional tombstone. New collections start empty. IndexedDB transactions commit the record plus pending mutation together. Reuse the same opId on retry. A stale revision returns conflict and retains both values for review. Never auto-import guest records into an account. Keep guest drafts device-local until an explicit reviewed import. Under the local-only adapter show “Saved on this device”; show “Synced” only after server acknowledgement. Scope all reads and queues to the active principal, clear private in-memory data on logout and prevent late requests from painting the next session. Retain the legacy progress and replay adapters and keys.

Validate an import before any write: format, size, schema version, entity types, stable IDs, relation targets and owner scope. Preview identical, new, conflicting and rejected counts. Confirm a single IndexedDB transaction; preserve local and imported variants on unresolved revision conflicts. Reject future versions intact. CSV values beginning with formula controls must be neutralized and quoted. Markdown export escapes user-controlled links. Retry transient sync with exponential backoff and jitter; pause on auth errors or conflicts.

## 14. Integration instructions

Start from /account/ + Academy settings (proposed control). sw.js has a public-shell allowlist; the practice module supplies upgradeJournalBackup and journalRestorePlan. Verify prerequisites 23 from merged behavior on the base branch. Use the verified source owners above and leave unrelated feature contracts to their assigned phase.

## 15. Step-by-step implementation

1. Check out the latest default branch, record its SHA and reproduce the current journey at the entry point. Capture IDs, URLs, visible actions and existing saved state.
2. Inspect `sw.js`, `assets/account.js`, `assets/academy-learning.js`, `assets/ict-practice-state.mjs`. Confirm applicable dependencies and branch from the verified base.
3. Establish the contract in section 13 and write a focused regression for this condition: Round-trip preserved IDs and content, reject corrupt payload with zero writes, and show local-only state when disconnected.
4. Preview import counts and conflicts, stage changes, commit as one transaction and retain the previous snapshot until restore is verified.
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

- Round-trip preserved IDs and content, reject corrupt payload with zero writes, and show local-only state when disconnected.
- From /account/ + Academy settings (proposed control), exercise every requirement in section 6. Record one expected and observed result per requirement, including missing input or unavailable data.
- Verify a 320px phone viewport and a desktop viewport, keyboard-only interaction, reload and back navigation. Capture the applicable evidence with route and commit.
- The phase passes when its specific checks and applicable CI jobs pass and the preservation comparison has no unexplained differences.

## 20. Preservation requirements

Preserve stable concept, playbook, exercise and tutorial IDs; exact video URLs, timestamps, source attribution and deep links; versioned progress, journal, notes and watchlists; existing trade/risk calculations and public provider behavior. Compare both cutover modes where a route is affected. sw.js has a public-shell allowlist; the practice module supplies upgradeJournalBackup and journalRestorePlan.

## 21. Rollback and recovery

Revert the scoped application commit or restore its previous static artifact. Preserve persisted records and legacy readers; retain backups and pending writes. Disable any incompatible new writer, restore access through the prior reader and test the entry point before re-enabling writes. For database changes, retain owner protections and use additive forward repair.

## 22. Completion report

Return base and head SHA, changed paths, entry point, before/after behavior, test commands and exit codes, evidence, preservation differences, unresolved limitations, rollback action and PR URL. Mark untested environments explicitly.

## 23. Embedded autonomous execution prompt

> Work as the implementation owner for WHIZZ444YT/WHIZZ444-YT-OS, task 24, Local storage, offline, backup and restore. Read this supplied document in full. Check the latest default branch and dependencies 23. Inspect sw.js assets/account.js assets/academy-learning.js assets/ict-practice-state.mjs, reuse existing behavior and create a dedicated branch. Preview import counts and conflicts, stage changes, commit as one transaction and retain the previous snapshot until restore is verified. Implement sections 6–17, including accessible layouts, persistence, offline and error behavior where specified. Verify from /account/ + Academy settings (proposed control). Required regression: Round-trip preserved IDs and content, reject corrupt payload with zero writes, and show local-only state when disconnected. Preserve educational material, routes, financial calculations and private records. Run the specified tests, resolve defects, audit the diff, update documentation and report evidence. Commit, push and open one focused PR against the default branch for manual merge. Use a closing keyword only for a matching issue fully resolved. If a prerequisite blocks verified behavior, record the specific gap. Deliver working behavior and truthful status for every action.
