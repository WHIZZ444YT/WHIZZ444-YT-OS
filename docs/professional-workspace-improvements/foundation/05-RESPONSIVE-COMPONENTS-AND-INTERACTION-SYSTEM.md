# 05 · Responsive components and interaction system

## 1. Document metadata

| Field | Value |
|---|---|
| Repository and baseline | WHIZZ444YT/WHIZZ444-YT-OS · main · `3d21118dd3fa95e82b99d7d40d8d812443813a80` |
| Phase / version / priority | 1 / 1.0 / planned feature |
| Direct prerequisites | 02, 03, 04 |
| Product surface | /markets/ + /account/ |
| Deliverable | Build shared form, card, table and dialog patterns; apply them to one dense table and one editable form before migrating consumers. |

## 2. Autonomous agent role

Own responsive components and interaction system as the design systems engineer for Finance Intelligence OS.

## 3. Task objective

Build shared form, card, table and dialog patterns; apply them to one dense table and one editable form before migrating consumers. Deliver the observable result through /markets/ + /account/.

## 4. Existing repository analysis

The generated public shell coexists with account forms and tables rendered after authentication. Primary source: `assets/site-shell.css`. The website uses Python generation, static HTML and progressive JavaScript. Review the current default branch before editing generated surfaces.

## 5. Reference HTML extraction

dayPanel() replaces panel markup and closeModal() empties the modal container. Manage focus and draft persistence across these transitions. Reference symbols: `dayPanel()`, `closeModal()`. These interaction requirements stand independently of the original reference file.

## 6. Exact feature requirements

Create reusable specifications for:

- Metric cards.
- Feature cards.
- Learning cards.
- Video cards.
- Progress cards.
- Chart containers.
- Resource cards.
- Tables.
- Search inputs.
- Dropdowns.
- Tabs.
- Breadcrumbs.
- Tooltips.
- Modal dialogs.
- Drawers.
- Forms.
- Checklists.
- Progress bars.
- Notifications.
- Status indicators.
- Pagination.
- Skeleton loading.
- Empty states.
- Error states.
- Offline states.
- Confirmation dialogs.

### Responsive requirements

Verify layouts at:

- 320px.
- 375px.
- 390px.
- 480px.
- 768px.
- 1024px.
- 1280px.
- 1440px.
- 1920px.

Mobile requirements:

- Collapsible navigation drawer.
- Readable lesson content.
- Touch-friendly controls.
- No horizontal overflow.
- Responsive video containers.
- Mobile-friendly notes editor.
- Properly handled financial tables.
- Accessible chart controls.
- Visible save and submit actions.

### Interaction requirements

- Hover feedback.
- Visible keyboard focus.
- Active and selected states.
- Loading feedback.
- Save confirmation.
- Error recovery.
- Reduced-motion support.
- Predictable transitions around 120–200ms.

No decorative animation should interfere with charts, learning or data entry.



## 7. Target UI/UX

| Context | Reading and interaction order |
|---|---|
| Desktop | Form label and error → primary action → inline feedback. Keep the selected detail adjacent to its controlling list when space permits. |
| Mobile | Stack the same sequence in document order. Put the back action and context before the detail. Reflow controls at 320px and preserve selection across rotation. |

Render one primary action for the current task. Use labeled icons beside compact controls, 16px body text, 16–24px card padding and 8px control spacing. Reuse --os-bg, --os-text, --os-muted and --os-focus; express errors and progress with text plus color. Maintain visible keyboard focus, reduced-motion behavior and a recoverable error state.

## 8. Route mapping

Entry and destination: **/markets/ + /account/**. An arrow marked proposed identifies a new destination. Existing aliases, fragments, query dispatch and canonical tags follow the current manifest. Resolve catalog placeholders to existing IDs before linking. Add navigation at the closest owning section. For private information, guard reads with the active session even when the HTML shell is public.

## 9. Source file mapping

- `assets/site-shell.css` — primary inspection and integration point.
- `assets/account.js` — related implementation or contract to preserve.
- `scripts/build_site.py` — related implementation or contract to preserve.


## 10. Frontend implementation specification

Build shared form, card, table and dialog patterns; apply them to one dense table and one editable form before migrating consumers. Derive displayed state from the underlying record or request. Announce asynchronous completion in a status region. Render user input as text. Keep descriptive anchors usable when enhancement fails. For data or verification phases, implement only the status and recovery surfaces required by this contract.

## 11. Backend implementation specification

Use established static build, gateway and account endpoints as applicable. This task introduces no new backend service.

## 12. Database specification

No new database migration belongs to this task. Preserve historical migrations and owner controls. Check dependent schemas read-only wherever this journey displays private data.

## 13. Data and state contracts

States idle, loading, partial, empty, ready, invalid, unavailable; map real request lifecycle and validation errors to a named region.

Represent absent, loading, restricted, empty and failed observations distinctly. Retain route and content identity across refresh. Unknown input must leave existing state intact.

## 14. Integration instructions

Start from /markets/ + /account/. The generated public shell coexists with account forms and tables rendered after authentication. Verify prerequisites 02, 03, 04 from merged behavior on the base branch. Use the verified source owners above and leave unrelated feature contracts to their assigned phase.

## 15. Step-by-step implementation

1. Check out the latest default branch, record its SHA and reproduce the current journey at the entry point. Capture IDs, URLs, visible actions and existing saved state.
2. Inspect `assets/site-shell.css`, `assets/account.js`, `scripts/build_site.py`. Confirm applicable dependencies and branch from the verified base.
3. Establish the contract in section 13 and write a focused regression for this condition: At 320 CSS px header actions wrap and only the labeled table region can scroll horizontally; invalid input retains focus and value.
4. Build shared form, card, table and dialog patterns; apply them to one dense table and one editable form before migrating consumers.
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

- At 320 CSS px header actions wrap and only the labeled table region can scroll horizontally; invalid input retains focus and value.
- From /markets/ + /account/, exercise every requirement in section 6. Record one expected and observed result per requirement, including missing input or unavailable data.
- Verify a 320px phone viewport and a desktop viewport, keyboard-only interaction, reload and back navigation. Capture the applicable evidence with route and commit.
- The phase passes when its specific checks and applicable CI jobs pass and the preservation comparison has no unexplained differences.

## 20. Preservation requirements

Preserve stable concept, playbook, exercise and tutorial IDs; exact video URLs, timestamps, source attribution and deep links; versioned progress, journal, notes and watchlists; existing trade/risk calculations and public provider behavior. Compare both cutover modes where a route is affected. The generated public shell coexists with account forms and tables rendered after authentication.

## 21. Rollback and recovery

Revert the scoped application commit or restore its previous static artifact. Preserve persisted records and legacy readers; retain backups and pending writes. Disable any incompatible new writer, restore access through the prior reader and test the entry point before re-enabling writes. For database changes, retain owner protections and use additive forward repair.

## 22. Completion report

Return base and head SHA, changed paths, entry point, before/after behavior, test commands and exit codes, evidence, preservation differences, unresolved limitations, rollback action and PR URL. Mark untested environments explicitly.

## 23. Embedded autonomous execution prompt

> Work as the implementation owner for WHIZZ444YT/WHIZZ444-YT-OS, task 05, Responsive components and interaction system. Read this supplied document in full. Check the latest default branch and dependencies 02, 03, 04. Inspect assets/site-shell.css assets/account.js scripts/build_site.py, reuse existing behavior and create a dedicated branch. Build shared form, card, table and dialog patterns; apply them to one dense table and one editable form before migrating consumers. Implement sections 6–17, including accessible layouts, persistence, offline and error behavior where specified. Verify from /markets/ + /account/. Required regression: At 320 CSS px header actions wrap and only the labeled table region can scroll horizontally; invalid input retains focus and value. Preserve educational material, routes, financial calculations and private records. Run the specified tests, resolve defects, audit the diff, update documentation and report evidence. Commit, push and open one focused PR against the default branch for manual merge. Use a closing keyword only for a matching issue fully resolved. If a prerequisite blocks verified behavior, record the specific gap. Deliver working behavior and truthful status for every action.
