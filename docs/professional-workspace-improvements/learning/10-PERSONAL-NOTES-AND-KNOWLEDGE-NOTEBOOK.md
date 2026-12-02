# 10 · Personal notes and knowledge notebook

## 1. Document metadata

| Field | Value |
|---|---|
| Repository and baseline | WHIZZ444YT/WHIZZ444-YT-OS · main · `3d21118dd3fa95e82b99d7d40d8d812443813a80` |
| Phase / version / priority | 3 / 1.0 / planned feature |
| Direct prerequisites | 08 |
| Product surface | lesson detail → /academy/notes/ (proposed) |
| Deliverable | Add contextual capture, searchable notebook and return-to-lesson link; recover local drafts before applying newer remote state. |

## 2. Autonomous agent role

Own personal notes and knowledge notebook as the product and integration engineer for Finance Intelligence OS.

## 3. Task objective

Add contextual capture, searchable notebook and return-to-lesson link; recover local drafts before applying newer remote state. Deliver the observable result through lesson detail → /academy/notes/ (proposed).

## 4. Existing repository analysis

saveNote in account.js serves research notes. Lesson annotations need their own filter and owner namespace. Primary source: `assets/academy-learning.js`. The website uses Python generation, static HTML and progressive JavaScript. Review the current default branch before editing generated surfaces.

## 5. Reference HTML extraction

saveNotes(i) writes one string per day on a button click. Support several independently identified notes and recover an unsaved draft. Reference symbols: `saveNotes()`, `dayPanel()`. These interaction requirements stand independently of the original reference file.

## 6. Exact feature requirements

Create an advanced personal ICT knowledge notebook.

Every lesson must provide access to its own notes.

### Editor functionality

- Note title.
- Main note body.
- Markdown formatting.
- Headings.
- Bullet points.
- Numbered lists.
- Checklists.
- Tags.
- Concept linking.
- Video timestamp references.
- Chart screenshot references.
- Autosave.
- Manual save.
- Last edited timestamp.
- Pin note.
- Favorite note.
- Archive note.
- Delete note with confirmation.
- Search and filter.
- Export.

### Central notebook

Allow users to browse notes across:

- Concepts.
- Playbooks.
- Entry Models.
- Videos.
- Practice exercises.
- Assessments.
- Market research.

Recommended note template:

```text
Concept:
Lesson:
Key Understanding:
Important Rules:
Bullish Example:
Bearish Example:
Invalidation:
Common Mistakes:
Chart Observations:
Questions:
Personal Interpretation:
Next Review:
```

Separate lesson notes from market research notes while allowing explicit links between them.

Reuse existing storage architecture where appropriate. Do not create duplicate note systems without an architectural justification.



## 7. Target UI/UX

| Context | Reading and interaction order |
|---|---|
| Desktop | Filtered notebook list → selected note editor → related lesson. Keep the selected detail adjacent to its controlling list when space permits. |
| Mobile | Stack the same sequence in document order. Put the back action and context before the detail. Reflow controls at 320px and preserve selection across rotation. |

Render one primary action for the current task. Use labeled icons beside compact controls, 16px body text, 16–24px card padding and 8px control spacing. Reuse --os-bg, --os-text, --os-muted and --os-focus; express errors and progress with text plus color. Maintain visible keyboard focus, reduced-motion behavior and a recoverable error state.

## 8. Route mapping

Entry and destination: **lesson detail → /academy/notes/ (proposed)**. An arrow marked proposed identifies a new destination. Existing aliases, fragments, query dispatch and canonical tags follow the current manifest. Resolve catalog placeholders to existing IDs before linking. Add navigation at the closest owning section. For private information, guard reads with the active session even when the HTML shell is public.

## 9. Source file mapping

- `assets/academy-learning.js` — primary inspection and integration point.
- `scripts/build_academy.py` — related implementation or contract to preserve.
- `assets/account.js` — related implementation or contract to preserve.

Proposed shared module: `assets/learning-records.mjs`. Phase 06 owns the device adapter; later phases extend its typed records. Reuse an equivalent from the merged baseline if available.

## 10. Frontend implementation specification

Add contextual capture, searchable notebook and return-to-lesson link; recover local drafts before applying newer remote state. Derive displayed state from the underlying record or request. Announce asynchronous completion in a status region. Render user input as text. Keep descriptive anchors usable when enhancement fails. For data or verification phases, implement only the status and recovery surfaces required by this contract.

## 11. Backend implementation specification

Use the local adapter for newly introduced learning record types until phase 23 connects cloud synchronization. Preserve existing authenticated paths for progress and account records. Never send drafts through the public Worker.

## 12. Database specification

No new database migration belongs to this task. Preserve historical migrations and owner controls. New learning-domain data works locally before the shared cloud rollout. Existing supported account and progress fields continue through their current APIs.

## 13. Data and state contracts

Learning note contains id, lessonId, title, plain body, tags[], updatedAt, revision and deletedAt; blank new drafts stay local.

Use a versioned record adapter with get/list/save/remove operations, owner scope (guest device or authenticated user UUID), record UUID, schemaVersion=1, revision starting at 1, opId, UTC updatedAt and optional tombstone. New collections start empty. IndexedDB transactions commit the record plus pending mutation together. Reuse the same opId on retry. A stale revision returns conflict and retains both values for review. Never auto-import guest records into an account. Keep guest drafts device-local until an explicit reviewed import. Under the local-only adapter show “Saved on this device”; show “Synced” only after server acknowledgement. Scope all reads and queues to the active principal, clear private in-memory data on logout and prevent late requests from painting the next session. Retain the legacy progress and replay adapters and keys.

Store Markdown source as plain text. Render a restricted subset that escapes raw HTML, accepts HTTPS and internal links, and rejects executable schemes. Keep pin/favorite/archive flags independent. Debounce edits 500ms, flush on blur and panel changes, compare revisions at commit, and retain a recoverable draft after failure. Associate screenshots only with authorized owner-scoped references.

## 14. Integration instructions

Start from lesson detail → /academy/notes/ (proposed). saveNote in account.js serves research notes. Lesson annotations need their own filter and owner namespace. Verify prerequisites 08 from merged behavior on the base branch. Use the verified source owners above and leave unrelated feature contracts to their assigned phase.

## 15. Step-by-step implementation

1. Check out the latest default branch, record its SHA and reproduce the current journey at the entry point. Capture IDs, URLs, visible actions and existing saved state.
2. Inspect `assets/academy-learning.js`, `scripts/build_academy.py`, `assets/account.js`. Confirm applicable dependencies and branch from the verified base.
3. Establish the contract in section 13 and write a focused regression for this condition: Two notes for one lesson remain individually editable; denied storage leaves text in the editor and shows a recovery action.
4. Add contextual capture, searchable notebook and return-to-lesson link; recover local drafts before applying newer remote state.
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

- Two notes for one lesson remain individually editable; denied storage leaves text in the editor and shows a recovery action.
- From lesson detail → /academy/notes/ (proposed), exercise every requirement in section 6. Record one expected and observed result per requirement, including missing input or unavailable data.
- Verify a 320px phone viewport and a desktop viewport, keyboard-only interaction, reload and back navigation. Capture the applicable evidence with route and commit.
- The phase passes when its specific checks and applicable CI jobs pass and the preservation comparison has no unexplained differences.

## 20. Preservation requirements

Preserve stable concept, playbook, exercise and tutorial IDs; exact video URLs, timestamps, source attribution and deep links; versioned progress, journal, notes and watchlists; existing trade/risk calculations and public provider behavior. Compare both cutover modes where a route is affected. saveNote in account.js serves research notes. Lesson annotations need their own filter and owner namespace.

## 21. Rollback and recovery

Revert the scoped application commit or restore its previous static artifact. Preserve persisted records and legacy readers; retain backups and pending writes. Disable any incompatible new writer, restore access through the prior reader and test the entry point before re-enabling writes. For database changes, retain owner protections and use additive forward repair.

## 22. Completion report

Return base and head SHA, changed paths, entry point, before/after behavior, test commands and exit codes, evidence, preservation differences, unresolved limitations, rollback action and PR URL. Mark untested environments explicitly.

## 23. Embedded autonomous execution prompt

> Work as the implementation owner for WHIZZ444YT/WHIZZ444-YT-OS, task 10, Personal notes and knowledge notebook. Read this supplied document in full. Check the latest default branch and dependencies 08. Inspect assets/academy-learning.js scripts/build_academy.py assets/account.js, reuse existing behavior and create a dedicated branch. Add contextual capture, searchable notebook and return-to-lesson link; recover local drafts before applying newer remote state. Implement sections 6–17, including accessible layouts, persistence, offline and error behavior where specified. Verify from lesson detail → /academy/notes/ (proposed). Required regression: Two notes for one lesson remain individually editable; denied storage leaves text in the editor and shows a recovery action. Preserve educational material, routes, financial calculations and private records. Run the specified tests, resolve defects, audit the diff, update documentation and report evidence. Commit, push and open one focused PR against the default branch for manual merge. Use a closing keyword only for a matching issue fully resolved. If a prerequisite blocks verified behavior, record the specific gap. Deliver working behavior and truthful status for every action.
