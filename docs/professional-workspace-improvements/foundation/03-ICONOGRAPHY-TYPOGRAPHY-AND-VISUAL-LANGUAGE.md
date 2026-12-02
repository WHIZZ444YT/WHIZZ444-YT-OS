# 03 · Iconography, typography and visual language

## 1. Document metadata

| Field | Value |
|---|---|
| Repository and baseline | WHIZZ444YT/WHIZZ444-YT-OS · main · `3d21118dd3fa95e82b99d7d40d8d812443813a80` |
| Phase / version / priority | 1 / 1.0 / planned feature |
| Direct prerequisites | 02 |
| Product surface | / + /account/ |
| Deliverable | Inventory current glyphs, create a licensed SVG sprite if necessary and apply the size table to a sidebar, form and compact table. |

## 2. Autonomous agent role

Own iconography, typography and visual language as the design systems engineer for Finance Intelligence OS.

## 3. Task objective

Inventory current glyphs, create a licensed SVG sprite if necessary and apply the size table to a sidebar, form and compact table. Deliver the observable result through / + /account/.

## 4. Existing repository analysis

nav_markup generates shared navigation while standalone lessons have their own header. Primary source: `scripts/build_site.py`. The website uses Python generation, static HTML and progressive JavaScript. Review the current default branch before editing generated surfaces.

## 5. Reference HTML extraction

pageHead() separates a kicker, heading and optional action. Keep that hierarchy and replace ambiguous compact controls with named SVG controls. Reference symbols: `pageHead()`, `go()`. These interaction requirements stand independently of the original reference file.

## 6. Exact feature requirements

### Icon system

Use a single consistent open-source SVG icon system, preferably Lucide Icons or the existing suitable icon system after repository verification.

Do not use random emojis as primary application navigation icons.

Use:

- Consistent outlined icons.
- Consistent stroke width.
- Meaningful icons for every navigation item.
- Accessible labels.
- Locally bundled or vendored assets where practical.
- Existing compatible license requirements.

### Icon sizing

| Usage | Size |
|---|---:|
| Inline actions | 16px |
| Standard controls | 18px |
| Sidebar navigation | 20px |
| Page sections | 24px |
| Feature illustrations | 28–32px |

### Proposed icon mapping

| Feature | Icon |
|---|---|
| Overview | `layout-dashboard` |
| Futures Desk | `chart-candlestick` |
| Markets | `chart-no-axes-combined` |
| Charts | `chart-line` |
| Contract Specifications | `file-text` |
| ICT Academy | `graduation-cap` |
| Learning Roadmap | `route` |
| Learn Concepts | `book-open` |
| Playbooks | `book-marked` |
| Entry Models | `workflow` |
| Practice Studio | `pencil-ruler` |
| Assessments | `clipboard-check` |
| Assignments | `file-pen-line` |
| Market Simulations | `flask-conical` |
| Learning Progress | `chart-column` |
| My Notes | `notebook-pen` |
| Learning Journal | `notebook` |
| Resource Library | `library-big` |
| Podcasts | `headphones` |
| Mentors | `users` |
| Sessions | `clock` |
| Calendar | `calendar-days` |
| Futures News | `newspaper` |
| Macro Research | `globe` |
| COT & Positioning | `chart-bar` |
| Volume & OI | `activity` |
| Strategy Lab | `flask-conical` |
| Risk Management | `shield-check` |
| Trading Journal | `book-open-check` |
| Watchlists | `list-checks` |
| Bookmarks | `bookmark` |
| Data Health | `database` |
| Cloud Sync | `cloud-upload` |
| Search | `search` |
| Settings | `settings` |
| Account | `circle-user-round` |

Verify icon availability against the selected library version.

### Typography

Use a professional sans-serif font family such as the existing system font or Inter.

Use tabular numerals for financial values and performance metrics.

Typography hierarchy:

| Element | Recommended size |
|---|---:|
| Main page title | 28–32px |
| Section title | 20–24px |
| Card title | 16–18px |
| Main body | 14–16px |
| Sidebar label | 13–14px |
| Metadata | 12–13px |
| Important metric | 28–36px |

Ensure readable line height, contrast and spacing.



## 7. Target UI/UX

| Context | Reading and interaction order |
|---|---|
| Desktop | Type specimen and icon inventory → sidebar, table and form examples. Keep the selected detail adjacent to its controlling list when space permits. |
| Mobile | Stack the same sequence in document order. Put the back action and context before the detail. Reflow controls at 320px and preserve selection across rotation. |

Render one primary action for the current task. Use labeled icons beside compact controls, 16px body text, 16–24px card padding and 8px control spacing. Reuse --os-bg, --os-text, --os-muted and --os-focus; express errors and progress with text plus color. Maintain visible keyboard focus, reduced-motion behavior and a recoverable error state.

## 8. Route mapping

Entry and destination: **/ + /account/**. An arrow marked proposed identifies a new destination. Existing aliases, fragments, query dispatch and canonical tags follow the current manifest. Resolve catalog placeholders to existing IDs before linking. Add navigation at the closest owning section. For private information, guard reads with the active session even when the HTML shell is public.

## 9. Source file mapping

- `scripts/build_site.py` — primary inspection and integration point.
- `assets/site-shell.css` — related implementation or contract to preserve.
- `assets/site-shell.js` — related implementation or contract to preserve.
- `icon.svg` — related implementation or contract to preserve.


## 10. Frontend implementation specification

Inventory current glyphs, create a licensed SVG sprite if necessary and apply the size table to a sidebar, form and compact table. Derive displayed state from the underlying record or request. Announce asynchronous completion in a status region. Render user input as text. Keep descriptive anchors usable when enhancement fails. For data or verification phases, implement only the status and recovery surfaces required by this contract.

## 11. Backend implementation specification

Use established static build, gateway and account endpoints as applicable. This task introduces no new backend service.

## 12. Database specification

No new database migration belongs to this task. Preserve historical migrations and owner controls. Check dependent schemas read-only wherever this journey displays private data.

## 13. Data and state contracts

One locally bundled symbol per semantic name; visible label owns the accessible name; decorative glyphs use aria-hidden.

Represent absent, loading, restricted, empty and failed observations distinctly. Retain route and content identity across refresh. Unknown input must leave existing state intact.

## 14. Integration instructions

Start from / + /account/. nav_markup generates shared navigation while standalone lessons have their own header. Verify prerequisites 02 from merged behavior on the base branch. Use the verified source owners above and leave unrelated feature contracts to their assigned phase.

## 15. Step-by-step implementation

1. Check out the latest default branch, record its SHA and reproduce the current journey at the entry point. Capture IDs, URLs, visible actions and existing saved state.
2. Inspect `scripts/build_site.py`, `assets/site-shell.css`, `assets/site-shell.js`, `icon.svg`. Confirm applicable dependencies and branch from the verified base.
3. Establish the contract in section 13 and write a focused regression for this condition: Each interactive icon has exactly one accessible name; blocked external font requests leave labels readable.
4. Inventory current glyphs, create a licensed SVG sprite if necessary and apply the size table to a sidebar, form and compact table.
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

- Each interactive icon has exactly one accessible name; blocked external font requests leave labels readable.
- From / + /account/, exercise every requirement in section 6. Record one expected and observed result per requirement, including missing input or unavailable data.
- Verify a 320px phone viewport and a desktop viewport, keyboard-only interaction, reload and back navigation. Capture the applicable evidence with route and commit.
- The phase passes when its specific checks and applicable CI jobs pass and the preservation comparison has no unexplained differences.

## 20. Preservation requirements

Preserve stable concept, playbook, exercise and tutorial IDs; exact video URLs, timestamps, source attribution and deep links; versioned progress, journal, notes and watchlists; existing trade/risk calculations and public provider behavior. Compare both cutover modes where a route is affected. nav_markup generates shared navigation while standalone lessons have their own header.

## 21. Rollback and recovery

Revert the scoped application commit or restore its previous static artifact. Preserve persisted records and legacy readers; retain backups and pending writes. Disable any incompatible new writer, restore access through the prior reader and test the entry point before re-enabling writes. For database changes, retain owner protections and use additive forward repair.

## 22. Completion report

Return base and head SHA, changed paths, entry point, before/after behavior, test commands and exit codes, evidence, preservation differences, unresolved limitations, rollback action and PR URL. Mark untested environments explicitly.

## 23. Embedded autonomous execution prompt

> Work as the implementation owner for WHIZZ444YT/WHIZZ444-YT-OS, task 03, Iconography, typography and visual language. Read this supplied document in full. Check the latest default branch and dependencies 02. Inspect scripts/build_site.py assets/site-shell.css assets/site-shell.js icon.svg, reuse existing behavior and create a dedicated branch. Inventory current glyphs, create a licensed SVG sprite if necessary and apply the size table to a sidebar, form and compact table. Implement sections 6–17, including accessible layouts, persistence, offline and error behavior where specified. Verify from / + /account/. Required regression: Each interactive icon has exactly one accessible name; blocked external font requests leave labels readable. Preserve educational material, routes, financial calculations and private records. Run the specified tests, resolve defects, audit the diff, update documentation and report evidence. Commit, push and open one focused PR against the default branch for manual merge. Use a closing keyword only for a matching issue fully resolved. If a prerequisite blocks verified behavior, record the specific gap. Deliver working behavior and truthful status for every action.
