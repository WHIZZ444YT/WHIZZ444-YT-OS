# 15 · Resource library, podcasts and mentors

## 1. Document metadata

| Field | Value |
|---|---|
| Repository and baseline | WHIZZ444YT/WHIZZ444-YT-OS · main · `3d21118dd3fa95e82b99d7d40d8d812443813a80` |
| Phase / version / priority | 4 / 1.0 / planned feature |
| Direct prerequisites | 08, 09 |
| Product surface | /academy/podcasts/ + /academy/mentors/ + /ict-lab/resources/ |
| Deliverable | Render filterable source cards, keep verified deep links, separate discovery searches from direct media and preserve related lessons. |

## 2. Autonomous agent role

Own resource library, podcasts and mentors as the product and integration engineer for Finance Intelligence OS.

## 3. Task objective

Render filterable source cards, keep verified deep links, separate discovery searches from direct media and preserve related lessons. Deliver the observable result through /academy/podcasts/ + /academy/mentors/ + /ict-lab/resources/.

## 4. Existing repository analysis

The lab builder emits mentor, podcast and resource views; official-source mappings carry editorial attribution. Primary source: `scripts/build_ict_lab.py`. The website uses Python generation, static HTML and progressive JavaScript. Review the current default branch before editing generated surfaces.

## 5. Reference HTML extraction

library() includes search-result URLs. Treat discovery links and verified media as separate resource types and retain attribution. Reference symbols: `library()`, `dayPanel()`. These interaction requirements stand independently of the original reference file.

## 6. Exact feature requirements

Build a centralized educational resource library by extending existing catalogs.

Resource categories:

- Official ICT lessons.
- Concept tutorials.
- Playbook tutorials.
- Entry Model tutorials.
- Practical chart examples.
- Podcasts.
- Mentors.
- Educational documentation.
- Saved resources.
- Recently opened resources.

Include:

- Resource title.
- Channel or creator.
- Related concepts.
- Resource category.
- Difficulty.
- Verified timestamp.
- Duration where verified.
- Description.
- Watch or open button.
- Bookmark.
- Related lesson.
- Availability status.
- Attribution.
- Search and filters.

Preserve existing verified educational resources.

Prefer existing approved English-language ICT sources.

Do not replace exact video URLs with generic YouTube search URLs unless explicitly labeled as a discovery fallback.

Do not add unverified mentors, fabricated videos or unsupported timestamps.



## 7. Target UI/UX

| Context | Reading and interaction order |
|---|---|
| Desktop | Resource filters → attributed cards → verified source. Keep the selected detail adjacent to its controlling list when space permits. |
| Mobile | Stack the same sequence in document order. Put the back action and context before the detail. Reflow controls at 320px and preserve selection across rotation. |

Render one primary action for the current task. Use labeled icons beside compact controls, 16px body text, 16–24px card padding and 8px control spacing. Reuse --os-bg, --os-text, --os-muted and --os-focus; express errors and progress with text plus color. Maintain visible keyboard focus, reduced-motion behavior and a recoverable error state.

## 8. Route mapping

Entry and destination: **/academy/podcasts/ + /academy/mentors/ + /ict-lab/resources/**. An arrow marked proposed identifies a new destination. Existing aliases, fragments, query dispatch and canonical tags follow the current manifest. Resolve catalog placeholders to existing IDs before linking. Add navigation at the closest owning section. For private information, guard reads with the active session even when the HTML shell is public.

## 9. Source file mapping

- `scripts/build_ict_lab.py` — primary inspection and integration point.
- `scripts/ict_official_sources.py` — related implementation or contract to preserve.
- `ict-lab/catalog.json` — related implementation or contract to preserve.


## 10. Frontend implementation specification

Render filterable source cards, keep verified deep links, separate discovery searches from direct media and preserve related lessons. Derive displayed state from the underlying record or request. Announce asynchronous completion in a status region. Render user input as text. Keep descriptive anchors usable when enhancement fails. For data or verification phases, implement only the status and recovery surfaces required by this contract.

## 11. Backend implementation specification

Use the local adapter for newly introduced learning record types until phase 23 connects cloud synchronization. Preserve existing authenticated paths for progress and account records. Never send drafts through the public Worker.

## 12. Database specification

No new database migration belongs to this task. Preserve historical migrations and owner controls. New learning-domain data works locally before the shared cloud rollout. Existing supported account and progress fields continue through their current APIs.

## 13. Data and state contracts

Resource has ID, creator, type, exact source URL, optional timestamp and verification state. Deduplicate display using identity plus placement.

Use a versioned record adapter with get/list/save/remove operations, owner scope (guest device or authenticated user UUID), record UUID, schemaVersion=1, revision starting at 1, opId, UTC updatedAt and optional tombstone. New collections start empty. IndexedDB transactions commit the record plus pending mutation together. Reuse the same opId on retry. A stale revision returns conflict and retains both values for review. Never auto-import guest records into an account. Keep guest drafts device-local until an explicit reviewed import. Under the local-only adapter show “Saved on this device”; show “Synced” only after server acknowledgement. Scope all reads and queues to the active principal, clear private in-memory data on logout and prevent late requests from painting the next session. Retain the legacy progress and replay adapters and keys.

## 14. Integration instructions

Start from /academy/podcasts/ + /academy/mentors/ + /ict-lab/resources/. The lab builder emits mentor, podcast and resource views; official-source mappings carry editorial attribution. Verify prerequisites 08, 09 from merged behavior on the base branch. Use the verified source owners above and leave unrelated feature contracts to their assigned phase.

## 15. Step-by-step implementation

1. Check out the latest default branch, record its SHA and reproduce the current journey at the entry point. Capture IDs, URLs, visible actions and existing saved state.
2. Inspect `scripts/build_ict_lab.py`, `scripts/ict_official_sources.py`, `ict-lab/catalog.json`. Confirm applicable dependencies and branch from the verified base.
3. Establish the contract in section 13 and write a focused regression for this condition: Filtering by creator and type preserves exact URLs and timestamps. Missing URLs render unavailable with no empty action.
4. Render filterable source cards, keep verified deep links, separate discovery searches from direct media and preserve related lessons.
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


Run `python3 scripts/check_ict_watch_urls.py` for verified media placements.



## 19. Acceptance criteria

- Filtering by creator and type preserves exact URLs and timestamps. Missing URLs render unavailable with no empty action.
- From /academy/podcasts/ + /academy/mentors/ + /ict-lab/resources/, exercise every requirement in section 6. Record one expected and observed result per requirement, including missing input or unavailable data.
- Verify a 320px phone viewport and a desktop viewport, keyboard-only interaction, reload and back navigation. Capture the applicable evidence with route and commit.
- The phase passes when its specific checks and applicable CI jobs pass and the preservation comparison has no unexplained differences.

## 20. Preservation requirements

Preserve stable concept, playbook, exercise and tutorial IDs; exact video URLs, timestamps, source attribution and deep links; versioned progress, journal, notes and watchlists; existing trade/risk calculations and public provider behavior. Compare both cutover modes where a route is affected. The lab builder emits mentor, podcast and resource views; official-source mappings carry editorial attribution.

## 21. Rollback and recovery

Revert the scoped application commit or restore its previous static artifact. Preserve persisted records and legacy readers; retain backups and pending writes. Disable any incompatible new writer, restore access through the prior reader and test the entry point before re-enabling writes. For database changes, retain owner protections and use additive forward repair.

## 22. Completion report

Return base and head SHA, changed paths, entry point, before/after behavior, test commands and exit codes, evidence, preservation differences, unresolved limitations, rollback action and PR URL. Mark untested environments explicitly.

## 23. Embedded autonomous execution prompt

> Work as the implementation owner for WHIZZ444YT/WHIZZ444-YT-OS, task 15, Resource library, podcasts and mentors. Read this supplied document in full. Check the latest default branch and dependencies 08, 09. Inspect scripts/build_ict_lab.py scripts/ict_official_sources.py ict-lab/catalog.json, reuse existing behavior and create a dedicated branch. Render filterable source cards, keep verified deep links, separate discovery searches from direct media and preserve related lessons. Implement sections 6–17, including accessible layouts, persistence, offline and error behavior where specified. Verify from /academy/podcasts/ + /academy/mentors/ + /ict-lab/resources/. Required regression: Filtering by creator and type preserves exact URLs and timestamps. Missing URLs render unavailable with no empty action. Preserve educational material, routes, financial calculations and private records. Run the specified tests, resolve defects, audit the diff, update documentation and report evidence. Commit, push and open one focused PR against the default branch for manual merge. Use a closing keyword only for a matching issue fully resolved. If a prerequisite blocks verified behavior, record the specific gap. Deliver working behavior and truthful status for every action.
