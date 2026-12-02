# 26 · Global search, filters and command palette

## 1. Document metadata

| Field | Value |
|---|---|
| Repository and baseline | WHIZZ444YT/WHIZZ444-YT-OS · main · `3d21118dd3fa95e82b99d7d40d8d812443813a80` |
| Phase / version / priority | 7 / 1.0 / planned feature |
| Direct prerequisites | 04, 10, 15, 22, 25 |
| Product surface | /search/ + shell command palette |
| Deliverable | Normalize public index entries, query lazily on palette open, cancel stale requests and return focus to the opener on Escape. |

## 2. Autonomous agent role

Own global search, filters and command palette as the product and integration engineer for Finance Intelligence OS.

## 3. Task objective

Normalize public index entries, query lazily on palette open, cancel stale requests and return focus to the opener on Escape. Deliver the observable result through /search/ + shell command palette.

## 4. Existing repository analysis

Public results use a small client renderer; Academy also has a separate search surface. Primary source: `assets/public-search.js`. The website uses Python generation, static HTML and progressive JavaScript. Review the current default branch before editing generated surfaces.

## 5. Reference HTML extraction

library() presents curated links, and go() uses in-memory view changes. Build canonical results and filter public and private collections separately. Reference symbols: `library()`, `go()`. These interaction requirements stand independently of the original reference file.

## 6. Exact feature requirements

Improve search and discoverability.

Search categories:

- Public pages.
- ICT concepts.
- Lessons.
- Playbooks.
- Entry Models.
- Practice modules.
- Resources.
- Videos.
- Podcasts.
- Mentors.
- Futures instruments.
- Public reports.

Authenticated private search may include:

- Personal notes.
- Learning Journal.
- Trading Journal.
- Bookmarks.
- Saved research.

Private records must never be included in a public search index.

Add:

- Category filters.
- Search suggestions.
- Recent searches where appropriate.
- Keyboard navigation.
- Search result highlighting.
- Meaningful no-result states.
- Canonical route links.
- Command palette.
- Ctrl+K / Cmd+K shortcut.
- Quick navigation actions.

Prefer existing static indexes and lightweight local search techniques.

No paid search service should be mandatory.



## 7. Target UI/UX

| Context | Reading and interaction order |
|---|---|
| Desktop | Search input → grouped results → selected result action. Keep the selected detail adjacent to its controlling list when space permits. |
| Mobile | Stack the same sequence in document order. Put the back action and context before the detail. Reflow controls at 320px and preserve selection across rotation. |

Render one primary action for the current task. Use labeled icons beside compact controls, 16px body text, 16–24px card padding and 8px control spacing. Reuse --os-bg, --os-text, --os-muted and --os-focus; express errors and progress with text plus color. Maintain visible keyboard focus, reduced-motion behavior and a recoverable error state.

## 8. Route mapping

Entry and destination: **/search/ + shell command palette**. An arrow marked proposed identifies a new destination. Existing aliases, fragments, query dispatch and canonical tags follow the current manifest. Resolve catalog placeholders to existing IDs before linking. Add navigation at the closest owning section. For private information, guard reads with the active session even when the HTML shell is public.

## 9. Source file mapping

- `assets/public-search.js` — primary inspection and integration point.
- `assets/academy-search.js` — related implementation or contract to preserve.
- `assets/site-shell.js` — related implementation or contract to preserve.
- `scripts/build_site.py` — related implementation or contract to preserve.


## 10. Frontend implementation specification

Normalize public index entries, query lazily on palette open, cancel stale requests and return focus to the opener on Escape. Derive displayed state from the underlying record or request. Announce asynchronous completion in a status region. Render user input as text. Keep descriptive anchors usable when enhancement fails. For data or verification phases, implement only the status and recovery surfaces required by this contract.

## 11. Backend implementation specification

Use established static build, gateway and account endpoints as applicable. This task introduces no new backend service.

## 12. Database specification

No new database migration belongs to this task. Preserve historical migrations and owner controls. Check dependent schemas read-only wherever this journey displays private data.

## 13. Data and state contracts

Result has stable ID, scope, type, title and canonical href. Private provider operates only inside the current session.

Represent absent, loading, restricted, empty and failed observations distinctly. Retain route and content identity across refresh. Unknown input must leave existing state intact.

## 14. Integration instructions

Start from /search/ + shell command palette. Public results use a small client renderer; Academy also has a separate search surface. Verify prerequisites 04, 10, 15, 22, 25 from merged behavior on the base branch. Use the verified source owners above and leave unrelated feature contracts to their assigned phase.

## 15. Step-by-step implementation

1. Check out the latest default branch, record its SHA and reproduce the current journey at the entry point. Capture IDs, URLs, visible actions and existing saved state.
2. Inspect `assets/public-search.js`, `assets/academy-search.js`, `assets/site-shell.js`, `scripts/build_site.py`. Confirm applicable dependencies and branch from the verified base.
3. Establish the contract in section 13 and write a focused regression for this condition: Ctrl/Cmd+K, arrows, Enter and Escape work; identical search text after sign-out never displays private titles or recent terms.
4. Normalize public index entries, query lazily on palette open, cancel stale requests and return focus to the opener on Escape.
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





## 19. Acceptance criteria

- Ctrl/Cmd+K, arrows, Enter and Escape work; identical search text after sign-out never displays private titles or recent terms.
- From /search/ + shell command palette, exercise every requirement in section 6. Record one expected and observed result per requirement, including missing input or unavailable data.
- Verify a 320px phone viewport and a desktop viewport, keyboard-only interaction, reload and back navigation. Capture the applicable evidence with route and commit.
- The phase passes when its specific checks and applicable CI jobs pass and the preservation comparison has no unexplained differences.

## 20. Preservation requirements

Preserve stable concept, playbook, exercise and tutorial IDs; exact video URLs, timestamps, source attribution and deep links; versioned progress, journal, notes and watchlists; existing trade/risk calculations and public provider behavior. Compare both cutover modes where a route is affected. Public results use a small client renderer; Academy also has a separate search surface.

## 21. Rollback and recovery

Revert the scoped application commit or restore its previous static artifact. Preserve persisted records and legacy readers; retain backups and pending writes. Disable any incompatible new writer, restore access through the prior reader and test the entry point before re-enabling writes. For database changes, retain owner protections and use additive forward repair.

## 22. Completion report

Return base and head SHA, changed paths, entry point, before/after behavior, test commands and exit codes, evidence, preservation differences, unresolved limitations, rollback action and PR URL. Mark untested environments explicitly.

## 23. Embedded autonomous execution prompt

> Work as the implementation owner for WHIZZ444YT/WHIZZ444-YT-OS, task 26, Global search, filters and command palette. Read this supplied document in full. Check the latest default branch and dependencies 04, 10, 15, 22, 25. Inspect assets/public-search.js assets/academy-search.js assets/site-shell.js scripts/build_site.py, reuse existing behavior and create a dedicated branch. Normalize public index entries, query lazily on palette open, cancel stale requests and return focus to the opener on Escape. Implement sections 6–17, including accessible layouts, persistence, offline and error behavior where specified. Verify from /search/ + shell command palette. Required regression: Ctrl/Cmd+K, arrows, Enter and Escape work; identical search text after sign-out never displays private titles or recent terms. Preserve educational material, routes, financial calculations and private records. Run the specified tests, resolve defects, audit the diff, update documentation and report evidence. Commit, push and open one focused PR against the default branch for manual merge. Use a closing keyword only for a matching issue fully resolved. If a prerequisite blocks verified behavior, record the specific gap. Deliver working behavior and truthful status for every action.
