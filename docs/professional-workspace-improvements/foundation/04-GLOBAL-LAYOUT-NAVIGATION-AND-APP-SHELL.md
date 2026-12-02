# 04 · Global layout, navigation and app shell

## 1. Document metadata

| Field | Value |
|---|---|
| Repository and baseline | WHIZZ444YT/WHIZZ444-YT-OS · main · `3d21118dd3fa95e82b99d7d40d8d812443813a80` |
| Phase / version / priority | 1 / 1.0 / release gate |
| Direct prerequisites | 02, 03 |
| Product surface | / + /academy/ |
| Deliverable | Render stable links on the server, enhance groups as disclosures, support Escape, restore focus and rederive current item on back navigation. |

## 2. Autonomous agent role

Own global layout, navigation and app shell as the design systems engineer for Finance Intelligence OS.

## 3. Task objective

Render stable links on the server, enhance groups as disclosures, support Escape, restore focus and rederive current item on back navigation. Deliver the observable result through / + /academy/.

## 4. Existing repository analysis

public_navigation_groups, AREA_ALIASES and current_area govern active parents and aliases. Primary source: `scripts/build_site.py`. The website uses Python generation, static HTML and progressive JavaScript. Review the current default branch before editing generated surfaces.

## 5. Reference HTML extraction

go() changes in-memory view and closes the sidebar. Use real links, browser history and restored focus. Reference symbols: `go()`, `openDay()`. These interaction requirements stand independently of the original reference file.

## 6. Exact feature requirements

Create a consistent application shell inspired by the reference HTML's organized sidebar and workspace layout.

### Desktop architecture

On wide screens, place the brand, search and account controls above a persistent navigation rail. Put breadcrumbs, page title and action before content. Reserve a contextual pane for selected detail.

### Layout requirements

- Expanded sidebar: approximately 240–264px.
- Collapsed sidebar: approximately 64–72px.
- Sticky top navigation.
- Clear breadcrumbs.
- Active navigation indicators.
- Collapsible navigation groups.
- Keyboard-accessible navigation.
- Consistent content width.
- Optional contextual right panel.
- Adjustable chart workspace where necessary.
- Persistent navigation preferences.
- No unnecessary nested scrolling containers.

Use the existing navigation orientation where appropriate. Do not relocate established controls without verifying usability and compatibility.

### Proposed navigation grouping

**Market Research**

- Overview
- Futures Desk
- Markets
- Charts
- Contract Specs & Expiry
- Sessions & Calendar
- Futures News
- Reports & Publications
- Macro Research
- Energy Intelligence
- Global Macro & Liquidity
- COT & Positioning
- Volume & Open Interest

**ICT Academy**

- Learning Dashboard
- Learning Roadmap
- Learn Concepts
- Playbooks
- Entry Models
- Practice Studio
- Assessments
- Market Simulations
- Learning Progress
- Resource Library
- Podcasts
- Mentors

**Personal Workspace**

- Personal Dashboard
- My Notes
- Learning Journal
- Trading Journal
- Watchlists
- Bookmarks
- Personal Analytics
- Alerts
- Account Settings

**Research Tools**

- Strategy Lab
- Risk Management
- Prop Firm Research

**System**

- Data Health
- Integration Setup
- Sources
- Platform Status
- Documentation

Use grouped secondary navigation and contextual tabs instead of unnecessarily creating dozens of top-level sidebar entries.

Preserve existing valid routes and deep links.



## 7. Target UI/UX

| Context | Reading and interaction order |
|---|---|
| Desktop | Sidebar and top search → breadcrumb → heading and action → main and context. Keep the selected detail adjacent to its controlling list when space permits. |
| Mobile | Stack the same sequence in document order. Put the back action and context before the detail. Reflow controls at 320px and preserve selection across rotation. |

Render one primary action for the current task. Use labeled icons beside compact controls, 16px body text, 16–24px card padding and 8px control spacing. Reuse --os-bg, --os-text, --os-muted and --os-focus; express errors and progress with text plus color. Maintain visible keyboard focus, reduced-motion behavior and a recoverable error state.

## 8. Route mapping

Entry and destination: **/ + /academy/**. An arrow marked proposed identifies a new destination. Existing aliases, fragments, query dispatch and canonical tags follow the current manifest. Resolve catalog placeholders to existing IDs before linking. Add navigation at the closest owning section. For private information, guard reads with the active session even when the HTML shell is public.

## 9. Source file mapping

- `scripts/build_site.py` — primary inspection and integration point.
- `assets/site-shell.js` — related implementation or contract to preserve.
- `assets/site-shell.css` — related implementation or contract to preserve.


## 10. Frontend implementation specification

Render stable links on the server, enhance groups as disclosures, support Escape, restore focus and rederive current item on back navigation. Derive displayed state from the underlying record or request. Announce asynchronous completion in a status region. Render user input as text. Keep descriptive anchors usable when enhancement fails. For data or verification phases, implement only the status and recovery surfaces required by this contract.

## 11. Backend implementation specification

Use established static build, gateway and account endpoints as applicable. This task introduces no new backend service.

## 12. Database specification

No new database migration belongs to this task. Preserve historical migrations and owner controls. Check dependent schemas read-only wherever this journey displays private data.

## 13. Data and state contracts

Canonical pathname, current section, expanded groups and opener element; URL owns active destination.

Represent absent, loading, restricted, empty and failed observations distinctly. Retain route and content identity across refresh. Unknown input must leave existing state intact.

## 14. Integration instructions

Start from / + /academy/. public_navigation_groups, AREA_ALIASES and current_area govern active parents and aliases. Verify prerequisites 02, 03 from merged behavior on the base branch. Use the verified source owners above and leave unrelated feature contracts to their assigned phase.

## 15. Step-by-step implementation

1. Check out the latest default branch, record its SHA and reproduce the current journey at the entry point. Capture IDs, URLs, visible actions and existing saved state.
2. Inspect `scripts/build_site.py`, `assets/site-shell.js`, `assets/site-shell.css`. Confirm applicable dependencies and branch from the verified base.
3. Establish the contract in section 13 and write a focused regression for this condition: Deep link to an Academy child, reload, go Back and close the mobile drawer; active group and focus remain correct.
4. Render stable links on the server, enhance groups as disclosures, support Escape, restore focus and rederive current item on back navigation.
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

- Deep link to an Academy child, reload, go Back and close the mobile drawer; active group and focus remain correct.
- From / + /academy/, exercise every requirement in section 6. Record one expected and observed result per requirement, including missing input or unavailable data.
- Verify a 320px phone viewport and a desktop viewport, keyboard-only interaction, reload and back navigation. Capture the applicable evidence with route and commit.
- The phase passes when its specific checks and applicable CI jobs pass and the preservation comparison has no unexplained differences.

## 20. Preservation requirements

Preserve stable concept, playbook, exercise and tutorial IDs; exact video URLs, timestamps, source attribution and deep links; versioned progress, journal, notes and watchlists; existing trade/risk calculations and public provider behavior. Compare both cutover modes where a route is affected. public_navigation_groups, AREA_ALIASES and current_area govern active parents and aliases.

## 21. Rollback and recovery

Revert the scoped application commit or restore its previous static artifact. Preserve persisted records and legacy readers; retain backups and pending writes. Disable any incompatible new writer, restore access through the prior reader and test the entry point before re-enabling writes. For database changes, retain owner protections and use additive forward repair.

## 22. Completion report

Return base and head SHA, changed paths, entry point, before/after behavior, test commands and exit codes, evidence, preservation differences, unresolved limitations, rollback action and PR URL. Mark untested environments explicitly.

## 23. Embedded autonomous execution prompt

> Work as the implementation owner for WHIZZ444YT/WHIZZ444-YT-OS, task 04, Global layout, navigation and app shell. Read this supplied document in full. Check the latest default branch and dependencies 02, 03. Inspect scripts/build_site.py assets/site-shell.js assets/site-shell.css, reuse existing behavior and create a dedicated branch. Render stable links on the server, enhance groups as disclosures, support Escape, restore focus and rederive current item on back navigation. Implement sections 6–17, including accessible layouts, persistence, offline and error behavior where specified. Verify from / + /academy/. Required regression: Deep link to an Academy child, reload, go Back and close the mobile drawer; active group and focus remain correct. Preserve educational material, routes, financial calculations and private records. Run the specified tests, resolve defects, audit the diff, update documentation and report evidence. Commit, push and open one focused PR against the default branch for manual merge. Use a closing keyword only for a matching issue fully resolved. If a prerequisite blocks verified behavior, record the specific gap. Deliver working behavior and truthful status for every action.
