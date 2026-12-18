# Collective Design System v1.0 — Finance Intelligence OS

**Status:** Maintainer-approved visual baseline · 18 December 2026  
**Scope:** Every active Finance Intelligence OS route, nested tab, dialog, form, public and private dashboard, and future feature.  
**Authority:** Bhavesh Soni's Collective product family; the eight automation product demos supply the visual direction. The Finance OS adaptation is the canonical implementation for this repository.

## 1. Design stability policy

The current forest-green and lime visual identity is the default, not an optional inspiration. A feature request, bug fix, new page, automation integration, browser change, or new AI session does **not** authorize a redesign. Read this file, the [implementation notes](docs/automation/COLLECTIVE-DESIGN.md), and [agent instructions](AGENTS.md) before changing frontend files. Inspect the latest merged source and any explicitly requested feature branch first.

- Preserve the shared design, branding, layout hierarchy, light/dark behaviors, and accessible states. Extend existing components; avoid parallel themes, page-specific resets, arbitrary colors, or unnecessary UI libraries.
- Maintain and repair usability and accessibility; a targeted contrast, overflow, keyboard, or responsive fix is allowed when it preserves the visual language. Describe and justify its scope in the PR.
- A change to the approved palette, common geometry, global typography, theme default/storage, navigation concept, logo, or design system version requires explicit maintainer approval for that change. Record the decision, affected routes, before/after evidence, updated standard and tests in a focused PR. Do not change the regression guard merely to make an unapproved redesign pass.
- Design documentation is not a runtime permission system. The automated palette test and existing browser checks detect regressions; maintainer review remains necessary. No permission to merge, change branch protection, or deploy production is implied by this document.

## 2. Canonical sources and precedence

| Source | Responsibility |
|---|---|
| [assets/site-shell.css](assets/site-shell.css) | Shared tokens, shell, cards, sidebar/topbar, typography, responsive and feature overrides. Use its existing semantic variables and Collective overrides. |
| [assets/site-shell.js](assets/site-shell.js) | Theme, navigation, drawer, menu, persistence. |
| [scripts/build_site.py](scripts/build_site.py) and [index.html](index.html) | Generated shared app shell and dashboard source. |
| [Futures Desk](futures-intelligence/index.html) and [ICT terminal](ict-futures/index.html) | Product-specific entry points; keep their finance behavior and compatibility layouts. |
| [Collective adaptation notes](docs/automation/COLLECTIVE-DESIGN.md) | Finance-specific decisions and palette context. |
| [Design contract test](tests/test_design_contract.py) | Locked common token values; automatically run by existing Python CI. |
| [Browser UI checks](scripts/check_public_ui.mjs) and [compatibility checks](scripts/check_browser_compat.mjs) | Real rendered behavior, visual and accessibility regression checks. |

This document defines design policy; source CSS is the implementation. If source and policy diverge, report and repair the inconsistency rather than inventing a third design. Do not edit generated `dist/` files manually.

## 3. Approved palette and tokens

These are Finance OS values, including intentional contrast adjustments relative to the general Collective family.

| Role / token | Light | Dark |
|---|---|---|
| App background · `--os-bg` | `#F4F6F3` | `#10221B` |
| Surface · `--os-surface` | `#FFFFFF` | `#193129` |
| Secondary/control surface · `--os-control-surface` | `#F0F4F0` | `#223C31` |
| Text · `--os-text` | `#172923` | `#E5F0E6` |
| Muted text · `--os-muted` | `#53675D` | `#9DB7A8` |
| Border · `--os-line` | `#DBE5DD` | `#304C40` |
| Interactive border · `--os-line-strong` | `#718C7E` | `#739888` |
| Action · `--os-action` | `#17624F` | `#A5EBAD` |
| Action text · `--os-action-ink` | `#FFFFFF` | `#15382A` |
| Active panel · `--os-card-interactive` | `#E6F1E9` | `#244536` |
| Sidebar · `--collective-side` | `#172D26` | `#172D26` |
| Sidebar text · `--collective-side-ink` | `#DAE8DC` | `#DAE8DC` |
| Sidebar active · `--collective-side-active` | `#304F40` | `#304F40` |
| Hero · `--collective-hero` | `#193D32` | `#234637` |
| Lime · `--collective-lime` | `#CEF493` | `#CDF394` |
| Positive · `--os-positive` | `#17624F` | `#A5EBAD` |
| Warning · `--os-warning` | `#8A5A15` | `#EED18A` |
| Negative · `--os-negative` | `#A33E3E` | `#F1A3A0` |
| Information · `--os-info` | `#35679A` | `#B5D6FF` |
| Focus · `--os-focus` | `#17624F` | `#7FC487` |

Do not replace semantic status colors with green everywhere. Reserve lime highlights for the dark sidebar/hero and high-contrast accents. Dark heroes use locally scoped readable text/control colors in both themes. Financial series, candle directions, risk states, chart units, legends, technical annotations, and third-party widgets keep their meaningful colors; shell branding does not override them. Never encode meaning through color alone.

## 4. Typography, spacing and shape

- Use Inter with existing system sans-serif fallback; the shared body starts at 15px/1.6. Use the existing title, body, label, meta and metric size tokens (`--os-page-title-size`, `--os-section-title-size`, `--os-body-size`, etc.). Use tabular numerals and retain units/currency/timezone alongside finance values.
- Build on the 4/8/12/16/20/24/32/40/48/64px spacing scale. Shared cards: 15px radius, 16px padding and semantic 1px borders; small/medium controls use 8/12px token radii where appropriate. Dark heroes: 17px radius and responsive padding. Avoid unnecessary heavy shadows, oversaturated gradients or excessive rounding.
- Preserve the desktop sidebar: 246px wide above 1120px and 220px at 851–1120px when expanded. Preserve the mobile drawer at 850px and below, including scrim, close and keyboard focus return.
- Maintain compact, readable density suitable for data-rich finance tables. Respect current page-specific chart sizes, long labels, large numbers, nested tabs and workspace-specific layouts.

## 5. Component and workflow rules

| Component | Standard |
|---|---|
| Navigation | Existing deep-green sidebar, product identity, grouped destinations, accessible active indicators and disclosure; keep all working routes, deep links and tab states. |
| Topbar | Shared surface, clear current location, theme/menu, search and account access; dedicated Desk/legacy headers follow the same visual family. |
| Hero | Only where useful; meaningful heading, context and key action. Keep financial data provenance and timestamps explicit. |
| Cards and panels | Reuse semantic surfaces, real metrics, consistent headings, relevant action and status. Avoid duplicate headings or ornamental badges. |
| Forms, buttons and dialogs | Shared control styles, visible label and error, focus rings, actual disabled/loading state, accessible names and confirmation for destructive actions. Target 44px tap areas where practical; preserve keyboard navigation. |
| Tables and charts | Real values and units, legends and meaningful labels, sensible filters. Contain horizontal overflow inside the appropriate data wrapper instead of the page. |
| Alerts and statuses | Label available, unavailable, partial, stale, disabled, pending, connected or demo accurately. Do not fabricate data, signals, readiness or live status. |
| Automation and integrations | Use the same cards, forms and status system. Keep connection/check actions, report history, configure/verify and error states accessible in their relevant product screens. Credential-dependent behavior must be truthful; do not store secrets in public frontend data. |
| Motion | Use restrained, purposeful transitions (existing card motion 150ms); respect reduced-motion preference. No decorative animations that distract or delay operations. |

## 6. Themes and accessibility

The existing default is dark if no preference exists. Use the current `body.os-dark` / `body.os-light` controller and `fios.theme.preference.v1` local preference. Preserve the legacy ICT and Account compatibility behavior and their valid theme controls. Themes may be independently selected by a user in each browser; opening another browser must not change the repository design. Do not use separate palettes per browser, invert the page, or write theme preferences to business data.

Verify both themes, focus-visible, functional labels, accessibility contrast (WCAG AA target), keyboard-only use, a working skip link, reduced motion and usable zoom. Cover long text, empty/loading/error/disabled states, filters, modals, tab navigation, and actual data charts. Preserve finance research and education semantics; do not add trading execution or claims of guaranteed accuracy while redesigning a surface.

## 7. Required UI review and release evidence

For every frontend change:

1. Read the current rules and source. Scope the change to the requested functionality; separate an approved redesign from routine feature work.
2. Run `python3 -m unittest discover -s tests -p 'test_design_contract.py' -v`, the normal build and quality gates in [CONTRIBUTING.md](CONTRIBUTING.md). Do not disable tests to hide regressions.
3. Verify normal entry points in both light and dark modes: Dashboard, Futures Desk, Markets, Charts, Academy and nested tabs, Account/private workspace (using authorized test sessions), Data Health and the affected feature.
4. Check widths 390, 768, 1024, 1120, 1280 and 1440px (also 360px for narrow changes). Check no page-wide horizontal scrolling, keyboard navigation, chart/table readability, drawer controls and persistent theme. Run both existing cutover browser modes for shell changes.
5. Capture before/after screenshots for affected UI at desktop and phone widths in both themes. Report actual checks and unavailable credentials/fixtures. Do not treat mocked provider data as live verification.
6. Push a focused branch, open a PR with evidence, and leave merge to the maintainer. Preview only; no unapproved production changes or credential handling.

## 8. Copy-paste instruction for any coding agent

> Read AGENTS.md and DESIGN.md from WHIZZ444YT/WHIZZ444-YT-OS before editing. Follow Collective Design System v1.0 exactly. Preserve the approved global palette, typography, sidebar, topbar, forms, cards, responsive breakpoints, accessible light/dark modes and financial semantics. Implement only my requested feature or fix, reusing shared tokens and components. Do not redesign existing pages, change the theme storage/default, create a conflicting stylesheet, weaken design tests, or change the design standard without my explicit approval. Test both themes and affected desktop/mobile routes, run the existing build and regression checks, then open a focused pull request for my manual review and merge. Report any unresolved issues honestly.

## 9. Version history

- **v1.0 (2026-12-18):** Adopts the Collective product family's forest-green/lime identity for Finance OS; records the semantic tokens, compatibility exceptions, component rules and automated palette guard. Design changes require a separate approved version update.

## Collective v1.0 implementation and review

The [portable Collective v1.0 reference](docs/automation/Collective-Design-System-v1.0.md) defines shared behavior. Its existing-product exception applies to this workspace. Keep the Finance OS palette, 15px body text, dark default, legacy compatibility and 850/1120px sidebar breakpoints documented above. Use the existing shell stylesheet and controller. Do not load the starter CSS as a second theme.

Shared controls use 9px button and 18px dialog radii, with 180ms control transitions and the existing 150ms card motion. At mobile widths, allow 44px tap targets and wrapping labels. Check reduced motion and print in both themes. Printed pages should retain data and source labels while hiding navigation and interactive actions.

Data Health lists up to ten public source checks in memory per page visit. A complete check requires a responding gateway and a nonempty set of results from all status endpoints. Report failures and partial responses separately from dataset freshness. These checks do not indicate that an external n8n workflow or an AI provider has run.
