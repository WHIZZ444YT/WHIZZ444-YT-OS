# 02 · Professional design system

## 1. Document metadata

| Field | Value |
|---|---|
| Repository and baseline | WHIZZ444YT/WHIZZ444-YT-OS · main · `3d21118dd3fa95e82b99d7d40d8d812443813a80` |
| Phase / version / priority | 1 / 1.0 / release gate |
| Direct prerequisites | 01 |
| Product surface | /futures-intelligence/ + /academy/ |
| Deliverable | Measure actual color pairs on the Desk and lesson pages, map their roles, replace scoped overrides in cascade order and compare computed styles. |

## 2. Autonomous agent role

Own professional design system as the design systems engineer for Finance Intelligence OS.

## 3. Task objective

Measure actual color pairs on the Desk and lesson pages, map their roles, replace scoped overrides in cascade order and compare computed styles. Deliver the observable result through /futures-intelligence/ + /academy/.

## 4. Existing repository analysis

Futures Desk and Academy load separate page styling around the shared shell. Primary source: `assets/site-shell.css`. The website uses Python generation, static HTML and progressive JavaScript. Review the current default branch before editing generated surfaces.

## 5. Reference HTML extraction

The dark CSS uses --panel, --line and --text and collapses grids at 1050, 760 and 380 CSS pixels. Translate those roles into OS tokens. Reference symbols: `pageHead()`, `dashboard()`. These interaction requirements stand independently of the original reference file.

## 6. Exact feature requirements

Create a unified, premium financial and educational design system for the entire OS.

### Design direction

The visual experience should feel:

- Professional.
- Modern.
- Minimal.
- Information-rich.
- Focused.
- Educational.
- Consistent.
- Fast.
- Mature.
- Suitable for long research and learning sessions.

Use reference HTML design patterns where useful, but create a distinct Finance Intelligence OS identity.

Avoid:

- Excessive gradients.
- Random colors.
- Unnecessary glowing effects.
- Oversized headings.
- Excessive empty space.
- Inconsistent boxes.
- Decorative animations.
- Cluttered dashboards.
- Generic AI-generated website aesthetics.

### Proposed dark-theme palette

Reconcile these proposed tokens with existing branding and verify contrast before adoption.

| Design token | Proposed value |
|---|---|
| Primary background | `#0B1220` |
| Secondary background | `#0F172A` |
| Primary surface | `#111C2E` |
| Elevated surface | `#16243A` |
| Hover surface | `#1E3048` |
| Border | `#263750` |
| Primary text | `#E8EEF8` |
| Secondary text | `#A3B2C7` |
| Primary blue | `#60A5FA` |
| Secondary teal | `#2DD4BF` |
| Success | `#34D399` |
| Warning | `#FBBF24` |
| Error | `#F87171` |
| Informational | `#38BDF8` |

Support the existing light theme if available. Ensure semantic colors work consistently in both themes.

### Color meaning

- Blue: primary action, navigation and learning.
- Teal: progress and informational highlights.
- Green: success and valid completion.
- Amber: warnings, pending actions and caution.
- Red: errors, invalidation and losses.
- Neutral: inactive, unavailable and secondary information.

Do not rely on color alone to communicate status.

### Spacing system

Use a consistent spacing scale:

`4px, 8px, 12px, 16px, 20px, 24px, 32px, 40px, 48px, 64px`

### Component geometry

- Small controls: 6–8px radius.
- Standard buttons: 8–10px radius.
- Cards: 12–16px radius.
- Dialogs: 14–18px radius.
- Standard card padding: 16–24px.
- Standard section spacing: 24–32px.

Use subtle borders and controlled shadows.

Create centralized CSS variables and reusable components.

Avoid copying separate design styles into individual pages.



## 7. Target UI/UX

| Context | Reading and interaction order |
|---|---|
| Desktop | Token swatches and text pairs → rendered control → state samples. Keep the selected detail adjacent to its controlling list when space permits. |
| Mobile | Stack the same sequence in document order. Put the back action and context before the detail. Reflow controls at 320px and preserve selection across rotation. |

Render one primary action for the current task. Use labeled icons beside compact controls, 16px body text, 16–24px card padding and 8px control spacing. Reuse --os-bg, --os-text, --os-muted and --os-focus; express errors and progress with text plus color. Maintain visible keyboard focus, reduced-motion behavior and a recoverable error state.

## 8. Route mapping

Entry and destination: **/futures-intelligence/ + /academy/**. An arrow marked proposed identifies a new destination. Existing aliases, fragments, query dispatch and canonical tags follow the current manifest. Resolve catalog placeholders to existing IDs before linking. Add navigation at the closest owning section. For private information, guard reads with the active session even when the HTML shell is public.

## 9. Source file mapping

- `assets/site-shell.css` — primary inspection and integration point.
- `assets/futures-intelligence.css` — related implementation or contract to preserve.
- `assets/academy-learning.css` — related implementation or contract to preserve.
- `scripts/build_site.py` — related implementation or contract to preserve.


## 10. Frontend implementation specification

Measure actual color pairs on the Desk and lesson pages, map their roles, replace scoped overrides in cascade order and compare computed styles. Derive displayed state from the underlying record or request. Announce asynchronous completion in a status region. Render user input as text. Keep descriptive anchors usable when enhancement fails. For data or verification phases, implement only the status and recovery surfaces required by this contract.

## 11. Backend implementation specification

Use established static build, gateway and account endpoints as applicable. This task introduces no new backend service.

## 12. Database specification

No new database migration belongs to this task. Preserve historical migrations and owner controls. Check dependent schemas read-only wherever this journey displays private data.

## 13. Data and state contracts

Semantic role → foreground, surface, focus and state token; alias existing variable names during migration.

Represent absent, loading, restricted, empty and failed observations distinctly. Retain route and content identity across refresh. Unknown input must leave existing state intact.

## 14. Integration instructions

Start from /futures-intelligence/ + /academy/. Futures Desk and Academy load separate page styling around the shared shell. Verify prerequisites 01 from merged behavior on the base branch. Use the verified source owners above and leave unrelated feature contracts to their assigned phase.

## 15. Step-by-step implementation

1. Check out the latest default branch, record its SHA and reproduce the current journey at the entry point. Capture IDs, URLs, visible actions and existing saved state.
2. Inspect `assets/site-shell.css`, `assets/futures-intelligence.css`, `assets/academy-learning.css`, `scripts/build_site.py`. Confirm applicable dependencies and branch from the verified base.
3. Establish the contract in section 13 and write a focused regression for this condition: Normal text reaches 4.5:1 and large text 3:1 in each supported theme; error and pending states retain labels.
4. Measure actual color pairs on the Desk and lesson pages, map their roles, replace scoped overrides in cascade order and compare computed styles.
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

- Normal text reaches 4.5:1 and large text 3:1 in each supported theme; error and pending states retain labels.
- From /futures-intelligence/ + /academy/, exercise every requirement in section 6. Record one expected and observed result per requirement, including missing input or unavailable data.
- Verify a 320px phone viewport and a desktop viewport, keyboard-only interaction, reload and back navigation. Capture the applicable evidence with route and commit.
- The phase passes when its specific checks and applicable CI jobs pass and the preservation comparison has no unexplained differences.

## 20. Preservation requirements

Preserve stable concept, playbook, exercise and tutorial IDs; exact video URLs, timestamps, source attribution and deep links; versioned progress, journal, notes and watchlists; existing trade/risk calculations and public provider behavior. Compare both cutover modes where a route is affected. Futures Desk and Academy load separate page styling around the shared shell.

## 21. Rollback and recovery

Revert the scoped application commit or restore its previous static artifact. Preserve persisted records and legacy readers; retain backups and pending writes. Disable any incompatible new writer, restore access through the prior reader and test the entry point before re-enabling writes. For database changes, retain owner protections and use additive forward repair.

## 22. Completion report

Return base and head SHA, changed paths, entry point, before/after behavior, test commands and exit codes, evidence, preservation differences, unresolved limitations, rollback action and PR URL. Mark untested environments explicitly.

## 23. Embedded autonomous execution prompt

> Work as the implementation owner for WHIZZ444YT/WHIZZ444-YT-OS, task 02, Professional design system. Read this supplied document in full. Check the latest default branch and dependencies 01. Inspect assets/site-shell.css assets/futures-intelligence.css assets/academy-learning.css scripts/build_site.py, reuse existing behavior and create a dedicated branch. Measure actual color pairs on the Desk and lesson pages, map their roles, replace scoped overrides in cascade order and compare computed styles. Implement sections 6–17, including accessible layouts, persistence, offline and error behavior where specified. Verify from /futures-intelligence/ + /academy/. Required regression: Normal text reaches 4.5:1 and large text 3:1 in each supported theme; error and pending states retain labels. Preserve educational material, routes, financial calculations and private records. Run the specified tests, resolve defects, audit the diff, update documentation and report evidence. Commit, push and open one focused PR against the default branch for manual merge. Use a closing keyword only for a matching issue fully resolved. If a prerequisite blocks verified behavior, record the specific gap. Deliver working behavior and truthful status for every action.
