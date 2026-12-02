# Professional design system evidence

Base `main` was `4fb0bba91a7741d06b150a2f5a195be680d3247d`. Phase 01 was merged through PR #222. The audit covered `/futures-intelligence/`, `/academy/`, and the Market Structure lesson at `/ict-futures/academy/market-structure.html`. The reference uses panel, line and text roles with progressively stacked grids. Finance Intelligence OS uses the existing blue palette for actions and learning links, teal for progress and information, green for confirmed success, amber for pending states, and red for failures.

## Theme roles and cascade

| Role | Shared CSS variable | Dark | Light |
|---|---|---|---|
| Page background | `--os-bg` | `#0c1420` | `#f5f8fc` |
| Main and elevated surfaces | `--os-section-surface`, `--os-surface-elevated` | `#111e2c`, `#172638` | `#ffffff`, `#edf5f9` |
| Primary and secondary text | `--os-text`, `--os-muted` | `#ecf3fa`, `#a9b9ca` | `#122539`, `#475c70` |
| Action and action text | `--os-primary-fill`, `--os-primary-ink` | `#9acbff`, `#0c1420` | `#174f86`, `#ffffff` |
| Informational text and progress | `--os-info`, `--os-progress` | `#86ded5`, `#5ab9b0` | `#17665f`, `#087064` |
| Success, pending and error | `--os-positive`, `--os-warning`, `--os-negative` | `#69d8a1`, `#ffd482`, `#ff9da7` | `#176548`, `#754700`, `#a12339` |
| Focus outline | `--os-focus` | `#ffcc73` | `#744600` |

`assets/site-shell.css` defines the palette and spacing from 4 to 64 CSS px. `--os-ink` remains an alias for primary text. The generated Desk loads shared CSS before its feature stylesheet. Its first-cell and tier declarations now use shared roles at the selectors that win the cascade. Standalone lessons load shared CSS before the lesson layout. Their lesson cards, callouts, checklist, quiz and tutorial links use the same roles. Standalone lesson and tutorial pages now load the shared theme preference used by the Academy and Desk.

## Computed evidence

Chromium used generated artifacts and disposable CFTC and news responses. Ratios below are foreground-to-surface contrast from resolved CSS. The earlier lesson hero had a gradient, so it is excluded from numeric before/after pairs that assume a solid surface.

| Rendered sample | Before | After |
|---|---|---|
| Desk CFTC first cell, dark, unavailable response | `rgb(28, 69, 93)` over `rgb(17, 30, 44)`, **1.65:1** | `rgb(236, 243, 250)` over `rgb(17, 30, 44)`, **15.06:1** |
| Desk CFTC first cell, light, unavailable response | **1.65:1** | **15.56:1** |
| Desk selected-contract context, dark | **3.98:1** | **8.01:1** |
| Desk tier T3 label, dark | **3.84:1** | **10.94:1** |
| Desk recovery link, light | **1.87:1** | **7.61:1** |
| Market Structure lesson body, dark | **7.43:1** on the prior light lesson card | **8.41:1** on the themed lesson card |

| Expected behavior | Observed |
|---|---|
| Common surface hierarchy and restrained emphasis | Desk and lesson introductions use a solid theme surface and bounded heading scale. Standard reading copy is 16px in the updated reading areas. Cards use shared 15px radii and 16–24px padding in those areas. |
| Normal text at least 4.5:1 and large text at least 3:1 | Scoped Playwright checks passed in both themes. The wider Academy check covered 82 lessons, 9 tutorials and the tutorial index. |
| Pending, empty and error outcomes have readable labels | The CFTC fixture exercised pending, populated, empty and failed responses and both report controls. News failure retains its recovery link. The knowledge check displays a message when no answer is selected. |
| Keyboard navigation, responsive layout and stable destinations | Both themes were exercised at 320px and 1440px. Desk state checks also cover 768px. The lesson's Academy link was activated by keyboard, browser Back restored the lesson and reload kept the theme. |
| Saved progress, provider contracts and content stability | The theme uses the existing storage key. Academy versioned records and the data requests, labels, calculations, educational IDs and route targets retain their existing contracts. |

The committed regression runs in `scripts/check_public_ui.mjs` under the Quality Gates workflow. Contrast checks measure selected text on its computed surface. The wider lesson suite checks links, captions, progress labels and tutorial cards in both themes, including hover and focus. These are laboratory results. Field performance, assistive-technology announcements and hosted provider behavior are untested.

Dark-mode DOMContentLoaded readings at 320px were 75 → 145 ms for the Desk, 49 → 52 ms for Academy and 46 → 27 ms for the lesson. At 1440px the readings were 70 → 66 ms, 46 → 76 ms and 40 → 44 ms respectively. These were single intercepted navigations with other checks running, so timing changes require isolated repeated samples.

## Verification and rollback

Build using the repository's ordinary static build and run Python tests, Node tests, structural validation, the link audit and the Chromium workflow. Build both cutover modes with a consistent `SITE_URL` and SHA, then compare the manifests and educational ID inventory with the Phase 01 audit commands. Revert the scoped commit or restore the preceding static artifact to roll back. No data migration or record conversion is involved.
