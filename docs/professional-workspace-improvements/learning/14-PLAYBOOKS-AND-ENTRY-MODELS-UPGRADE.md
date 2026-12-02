# 14 · Playbooks and entry models upgrade

## 1. Document metadata

| Field | Value |
|---|---|
| Repository and baseline | WHIZZ444YT/WHIZZ444-YT-OS · main · `3d21118dd3fa95e82b99d7d40d8d812443813a80` |
| Phase / version / priority | 4 / 1.0 / planned feature |
| Direct prerequisites | 07, 08 |
| Product surface | /academy/playbooks/ + /entry-models/ |
| Deliverable | Render preconditions, annotated example and invalidation before practice; link both directions through catalog IDs. |

## 2. Autonomous agent role

Own playbooks and entry models upgrade as the product and integration engineer for Finance Intelligence OS.

## 3. Task objective

Render preconditions, annotated example and invalidation before practice; link both directions through catalog IDs. Deliver the observable result through /academy/playbooks/ + /entry-models/.

## 4. Existing repository analysis

playbook_page and PUBLIC_MODELS connect source catalog entries and model references. Primary source: `scripts/build_ict_lab.py`. The website uses Python generation, static HTML and progressive JavaScript. Review the current default branch before editing generated surfaces.

## 5. Reference HTML extraction

dayPanel() groups explanation, task and resources. Model cards should bring source, invalidation and practice together. Reference symbols: `dayPanel()`, `roadmap()`. These interaction requirements stand independently of the original reference file.

## 6. Exact feature requirements

Unify Playbooks and Entry Models with the Academy design system while preserving their separate purposes and existing routes.

Every playbook or model should have:

- Model name.
- Stable ID.
- Educational overview.
- Prerequisite knowledge.
- Market conditions.
- Higher-timeframe context.
- Liquidity context.
- Session context.
- Required sequence.
- Confirmation checklist.
- Invalidation.
- Common mistakes.
- Bullish and bearish examples where appropriate.
- Risk considerations.
- Worked chart.
- Relevant tutorial.
- Related concepts.
- Practice challenge.
- Personal notes.
- Bookmark.
- Revision history.

Include a structured setup checklist that users can save as an educational or research record.

Do not represent ICT models as guaranteed profitable strategies.

Do not introduce non-ICT indicators into ICT-only educational confluence rules.



## 7. Target UI/UX

| Context | Reading and interaction order |
|---|---|
| Desktop | Model list → setup and invalidation → chart exercise. Keep the selected detail adjacent to its controlling list when space permits. |
| Mobile | Stack the same sequence in document order. Put the back action and context before the detail. Reflow controls at 320px and preserve selection across rotation. |

Render one primary action for the current task. Use labeled icons beside compact controls, 16px body text, 16–24px card padding and 8px control spacing. Reuse --os-bg, --os-text, --os-muted and --os-focus; express errors and progress with text plus color. Maintain visible keyboard focus, reduced-motion behavior and a recoverable error state.

## 8. Route mapping

Entry and destination: **/academy/playbooks/ + /entry-models/**. An arrow marked proposed identifies a new destination. Existing aliases, fragments, query dispatch and canonical tags follow the current manifest. Resolve catalog placeholders to existing IDs before linking. Add navigation at the closest owning section. For private information, guard reads with the active session even when the HTML shell is public.

## 9. Source file mapping

- `scripts/build_ict_lab.py` — primary inspection and integration point.
- `scripts/ict_crosswalk.py` — related implementation or contract to preserve.
- `ict-lab/catalog.json` — related implementation or contract to preserve.


## 10. Frontend implementation specification

Render preconditions, annotated example and invalidation before practice; link both directions through catalog IDs. Derive displayed state from the underlying record or request. Announce asynchronous completion in a status region. Render user input as text. Keep descriptive anchors usable when enhancement fails. For data or verification phases, implement only the status and recovery surfaces required by this contract.

## 11. Backend implementation specification

Use the local adapter for newly introduced learning record types until phase 23 connects cloud synchronization. Preserve existing authenticated paths for progress and account records. Never send drafts through the public Worker.

## 12. Database specification

No new database migration belongs to this task. Preserve historical migrations and owner controls. New learning-domain data works locally before the shared cloud rollout. Existing supported account and progress fields continue through their current APIs.

## 13. Data and state contracts

Model ID references concepts, contexts, setup conditions, invalidation and practice IDs; matching names never merge identities.

Use a versioned record adapter with get/list/save/remove operations, owner scope (guest device or authenticated user UUID), record UUID, schemaVersion=1, revision starting at 1, opId, UTC updatedAt and optional tombstone. New collections start empty. IndexedDB transactions commit the record plus pending mutation together. Reuse the same opId on retry. A stale revision returns conflict and retains both values for review. Never auto-import guest records into an account. Keep guest drafts device-local until an explicit reviewed import. Under the local-only adapter show “Saved on this device”; show “Synced” only after server acknowledgement. Scope all reads and queues to the active principal, clear private in-memory data on logout and prevent late requests from painting the next session. Retain the legacy progress and replay adapters and keys.

## 14. Integration instructions

Start from /academy/playbooks/ + /entry-models/. playbook_page and PUBLIC_MODELS connect source catalog entries and model references. Verify prerequisites 07, 08 from merged behavior on the base branch. Use the verified source owners above and leave unrelated feature contracts to their assigned phase.

## 15. Step-by-step implementation

1. Check out the latest default branch, record its SHA and reproduce the current journey at the entry point. Capture IDs, URLs, visible actions and existing saved state.
2. Inspect `scripts/build_ict_lab.py`, `scripts/ict_crosswalk.py`, `ict-lab/catalog.json`. Confirm applicable dependencies and branch from the verified base.
3. Establish the contract in section 13 and write a focused regression for this condition: Every prior model URL resolves; a model missing a worked example offers its verified text and attributed sources.
4. Render preconditions, annotated example and invalidation before practice; link both directions through catalog IDs.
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

- Every prior model URL resolves; a model missing a worked example offers its verified text and attributed sources.
- From /academy/playbooks/ + /entry-models/, exercise every requirement in section 6. Record one expected and observed result per requirement, including missing input or unavailable data.
- Verify a 320px phone viewport and a desktop viewport, keyboard-only interaction, reload and back navigation. Capture the applicable evidence with route and commit.
- The phase passes when its specific checks and applicable CI jobs pass and the preservation comparison has no unexplained differences.

## 20. Preservation requirements

Preserve stable concept, playbook, exercise and tutorial IDs; exact video URLs, timestamps, source attribution and deep links; versioned progress, journal, notes and watchlists; existing trade/risk calculations and public provider behavior. Compare both cutover modes where a route is affected. playbook_page and PUBLIC_MODELS connect source catalog entries and model references.

## 21. Rollback and recovery

Revert the scoped application commit or restore its previous static artifact. Preserve persisted records and legacy readers; retain backups and pending writes. Disable any incompatible new writer, restore access through the prior reader and test the entry point before re-enabling writes. For database changes, retain owner protections and use additive forward repair.

## 22. Completion report

Return base and head SHA, changed paths, entry point, before/after behavior, test commands and exit codes, evidence, preservation differences, unresolved limitations, rollback action and PR URL. Mark untested environments explicitly.

## 23. Embedded autonomous execution prompt

> Work as the implementation owner for WHIZZ444YT/WHIZZ444-YT-OS, task 14, Playbooks and entry models upgrade. Read this supplied document in full. Check the latest default branch and dependencies 07, 08. Inspect scripts/build_ict_lab.py scripts/ict_crosswalk.py ict-lab/catalog.json, reuse existing behavior and create a dedicated branch. Render preconditions, annotated example and invalidation before practice; link both directions through catalog IDs. Implement sections 6–17, including accessible layouts, persistence, offline and error behavior where specified. Verify from /academy/playbooks/ + /entry-models/. Required regression: Every prior model URL resolves; a model missing a worked example offers its verified text and attributed sources. Preserve educational material, routes, financial calculations and private records. Run the specified tests, resolve defects, audit the diff, update documentation and report evidence. Commit, push and open one focused PR against the default branch for manual merge. Use a closing keyword only for a matching issue fully resolved. If a prerequisite blocks verified behavior, record the specific gap. Deliver working behavior and truthful status for every action.
