# 22 · Personal dashboard, bookmarks and quick access

## 1. Document metadata

| Field | Value |
|---|---|
| Repository and baseline | WHIZZ444YT/WHIZZ444-YT-OS · main · `3d21118dd3fa95e82b99d7d40d8d812443813a80` |
| Phase / version / priority | 6 / 1.0 / planned feature |
| Direct prerequisites | 06, 10, 21 |
| Product surface | /account/ → Overview and Watchlists |
| Deliverable | Provide recent destinations, pins and resume actions; preserve keyboard reorder and distinguish private bookmarks from public examples. |

## 2. Autonomous agent role

Own personal dashboard, bookmarks and quick access as the product and integration engineer for Finance Intelligence OS.

## 3. Task objective

Provide recent destinations, pins and resume actions; preserve keyboard reorder and distinguish private bookmarks from public examples. Deliver the observable result through /account/ → Overview and Watchlists.

## 4. Existing repository analysis

renderOverview, renderLists and saveItem already manage account overview and lists. Primary source: `assets/account.js`. The website uses Python generation, static HTML and progressive JavaScript. Review the current default branch before editing generated surfaces.

## 5. Reference HTML extraction

dashboard() places a resume affordance beside summary cards. Pin actual destinations and hydrate the owner’s workspace after sign-in. Reference symbols: `dashboard()`, `firstIncomplete()`. These interaction requirements stand independently of the original reference file.

## 6. Exact feature requirements

Build a unified personal workspace.

Include:

- Continue Learning.
- Recent lessons.
- Recent notes.
- Recent journal entries.
- Saved playbooks.
- Favorite concepts.
- Saved videos.
- Watchlists.
- Pending assignments.
- Assessment history.
- Recent practice attempts.
- Recent research.
- Learning goals.
- Personal preferences.
- Quick actions.

Quick actions should include:

- Create note.
- Add learning journal entry.
- Add trade journal entry.
- Resume lesson.
- Open practice.
- Run assessment.
- Open charts.
- Open Risk calculator.
- Review bookmarks.

Allow users to configure appropriate dashboard sections without introducing unnecessary layout complexity.



## 7. Target UI/UX

| Context | Reading and interaction order |
|---|---|
| Desktop | Pinned actions → resume and recent → widget organizer. Keep the selected detail adjacent to its controlling list when space permits. |
| Mobile | Stack the same sequence in document order. Put the back action and context before the detail. Reflow controls at 320px and preserve selection across rotation. |

Render one primary action for the current task. Use labeled icons beside compact controls, 16px body text, 16–24px card padding and 8px control spacing. Reuse --os-bg, --os-text, --os-muted and --os-focus; express errors and progress with text plus color. Maintain visible keyboard focus, reduced-motion behavior and a recoverable error state.

## 8. Route mapping

Entry and destination: **/account/ → Overview and Watchlists**. An arrow marked proposed identifies a new destination. Existing aliases, fragments, query dispatch and canonical tags follow the current manifest. Resolve catalog placeholders to existing IDs before linking. Add navigation at the closest owning section. For private information, guard reads with the active session even when the HTML shell is public.

## 9. Source file mapping

- `assets/account.js` — primary inspection and integration point.
- `assets/overview-dashboard.js` — related implementation or contract to preserve.
- `scripts/build_site.py` — related implementation or contract to preserve.

Proposed shared module: `assets/learning-records.mjs`. Phase 06 owns the device adapter; later phases extend its typed records. Reuse an equivalent from the merged baseline if available.

## 10. Frontend implementation specification

Provide recent destinations, pins and resume actions; preserve keyboard reorder and distinguish private bookmarks from public examples. Derive displayed state from the underlying record or request. Announce asynchronous completion in a status region. Render user input as text. Keep descriptive anchors usable when enhancement fails. For data or verification phases, implement only the status and recovery surfaces required by this contract.

## 11. Backend implementation specification

Use the local adapter for newly introduced learning record types until phase 23 connects cloud synchronization. Preserve existing authenticated paths for progress and account records. Never send drafts through the public Worker.

## 12. Database specification

No new database migration belongs to this task. Preserve historical migrations and owner controls. New learning-domain data works locally before the shared cloud rollout. Existing supported account and progress fields continue through their current APIs.

## 13. Data and state contracts

Bookmark identity is owner plus normalized internal target and content ID; preferences store ordered widget IDs with known defaults.

Use a versioned record adapter with get/list/save/remove operations, owner scope (guest device or authenticated user UUID), record UUID, schemaVersion=1, revision starting at 1, opId, UTC updatedAt and optional tombstone. New collections start empty. IndexedDB transactions commit the record plus pending mutation together. Reuse the same opId on retry. A stale revision returns conflict and retains both values for review. Never auto-import guest records into an account. Keep guest drafts device-local until an explicit reviewed import. Under the local-only adapter show “Saved on this device”; show “Synced” only after server acknowledgement. Scope all reads and queues to the active principal, clear private in-memory data on logout and prevent late requests from painting the next session. Retain the legacy progress and replay adapters and keys.

## 14. Integration instructions

Start from /account/ → Overview and Watchlists. renderOverview, renderLists and saveItem already manage account overview and lists. Verify prerequisites 06, 10, 21 from merged behavior on the base branch. Use the verified source owners above and leave unrelated feature contracts to their assigned phase.

Only expose linked destinations and evidence types that exist at this phase. Register later features when their owning phase ships. A missing future feature must not produce a dead link or a zero-valued personal metric.

## 15. Step-by-step implementation

1. Check out the latest default branch, record its SHA and reproduce the current journey at the entry point. Capture IDs, URLs, visible actions and existing saved state.
2. Inspect `assets/account.js`, `assets/overview-dashboard.js`, `scripts/build_site.py`. Confirm applicable dependencies and branch from the verified base.
3. Establish the contract in section 13 and write a focused regression for this condition: Repeated pin creates one item; after logout no private labels appear; removing a pin keeps the underlying lesson or trade.
4. Provide recent destinations, pins and resume actions; preserve keyboard reorder and distinguish private bookmarks from public examples.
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





## 19. Acceptance criteria

See the [implementation evidence](22-PERSONAL-WORKSPACE-EVIDENCE.md) for the requirement map and verification details.

- Repeated pin creates one item; after logout no private labels appear; removing a pin keeps the underlying lesson or trade.
- From /account/ → Overview and Watchlists, exercise every requirement in section 6. Record one expected and observed result per requirement, including missing input or unavailable data.
- Verify a 320px phone viewport and a desktop viewport, keyboard-only interaction, reload and back navigation. Capture the applicable evidence with route and commit.
- The phase passes when its specific checks and applicable CI jobs pass and the preservation comparison has no unexplained differences.

## 20. Preservation requirements

Preserve stable concept, playbook, exercise and tutorial IDs; exact video URLs, timestamps, source attribution and deep links; versioned progress, journal, notes and watchlists; existing trade/risk calculations and public provider behavior. Compare both cutover modes where a route is affected. renderOverview, renderLists and saveItem already manage account overview and lists.

## 21. Rollback and recovery

Revert the scoped application commit or restore its previous static artifact. Preserve persisted records and legacy readers; retain backups and pending writes. Disable any incompatible new writer, restore access through the prior reader and test the entry point before re-enabling writes. For database changes, retain owner protections and use additive forward repair.

## 22. Completion report

Return base and head SHA, changed paths, entry point, before/after behavior, test commands and exit codes, evidence, preservation differences, unresolved limitations, rollback action and PR URL. Mark untested environments explicitly.

## 23. Embedded autonomous execution prompt

> Work as the implementation owner for WHIZZ444YT/WHIZZ444-YT-OS, task 22, Personal dashboard, bookmarks and quick access. Read this supplied document in full. Check the latest default branch and dependencies 06, 10, 21. Inspect assets/account.js assets/overview-dashboard.js scripts/build_site.py, reuse existing behavior and create a dedicated branch. Provide recent destinations, pins and resume actions; preserve keyboard reorder and distinguish private bookmarks from public examples. Implement sections 6–17, including accessible layouts, persistence, offline and error behavior where specified. Verify from /account/ → Overview and Watchlists. Required regression: Repeated pin creates one item; after logout no private labels appear; removing a pin keeps the underlying lesson or trade. Preserve educational material, routes, financial calculations and private records. Run the specified tests, resolve defects, audit the diff, update documentation and report evidence. Commit, push and open one focused PR against the default branch for manual merge. Use a closing keyword only for a matching issue fully resolved. If a prerequisite blocks verified behavior, record the specific gap. Deliver working behavior and truthful status for every action.
