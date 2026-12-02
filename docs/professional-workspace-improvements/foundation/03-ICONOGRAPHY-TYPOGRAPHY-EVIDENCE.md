# Iconography and typography evidence

Base `main` was `db60c22fe03cf0bf1848f9a2dc706c5370ce75d9`. Phase 02 was merged through PR #223. This phase applies the shared navigation and type roles through `/` and `/account/`.

## Icon inventory

| Surface | Before | After |
|---|---|---|
| Shared navigation | Two-letter boxes such as OV, FD and JW. Child boxes use initials. | A named Lucide symbol for each live route in `NAV_ICONS`, including opt-in children. Visible link text supplies the accessible name. The matching title supplies it when the rail collapses. |
| Shared menu, close and theme controls | Menu and theme use Unicode symbols. The close control uses text. | Local 18px outline icons. Icon-only buttons retain a single action name, and the theme button updates its symbol and label together. |
| Overview | Text-only search and headings. | A 32px dashboard mark, 24px market section mark and 18px labeled search action. |
| Account | Text-only submit, sync, workspace tabs and trade-row actions. | Labeled 18px controls, six tab icons and a 16px Edit icon. Sign-in, account creation and reset use distinct symbols. |
| App mark, learning charts and provider graphics | Branded favicon and content-specific graphics. | Existing asset ownership and visuals are preserved. |

The single local sprite selects 34 symbols from [Lucide 0.468.0](https://github.com/lucide-icons/lucide/tree/0.468.0/icons). The published asset carries the Lucide ISC and Feather MIT notices. All symbol references use the same origin, a 24-unit view box and stroke width 2. SVG instances use `aria-hidden="true"` and `focusable="false"`. Feature mappings for future routes can use the same bundle convention when their routes are introduced.

## Type and interaction

| Role | Expected | Observed |
|---|---|---|
| Page titles | 28–32px | Overview was 25/36px and Account 26/38px at 320/1440px. Both now render at 28/32px. |
| Section and card titles | 20–24px and 16–18px | The updated Overview and Account sections use 22px headings and 16px card headings. |
| Body and metadata | 14–16px and 12–13px | The updated overview and account reading copy use 16px. Scoped form controls are 14px and compact table text is 13px. |
| Sidebar label | 13–14px | Chromium measured 13px with requests for fonts blocked. The existing sans-serif stack includes system fallbacks. |
| Important metric | 28–36px | Workspace metric values use 28–32px. Trade values use tabular numerals and keep their existing currency formatting. |
| Named controls and keyboard access | Each interactive icon has one accessible name. | Chromium checked icon-bearing links and buttons, including the mobile drawer and collapsed desktop rail, Overview search, Account form and fixture trade row. The table region is keyboard focusable. |
| Recovery and navigation | Missing input and rejected credentials leave a recoverable path. Back and reload preserve the chosen route or preference. | Browser fixtures covered email/password form states, Account navigation and return to Overview, theme reload and disposable trade rendering. |

The account sign-in form and authenticated sample were exercised with disposable responses. Those checks cover rendered state and request handling. Hosted authentication, screen-reader speech and field performance are untested. Existing auth, owner policies, financial computations and session records remain part of the original data paths.

## Performance and preservation

One intercepted sample at 320px measured DOMContentLoaded for Overview at 467 → 50 ms and Account at 80 → 52 ms. At 1440px the readings were 56 → 190 ms and 36 → 41 ms. These are single samples gathered under varying local load. They do not establish a performance trend. The local sprite adds one reusable asset and no font dependency.

Use the static builder in both cutover modes with the same site URL and source revision. The Phase 01 manifest audit compares route sets, canonical tags, links and education IDs. The browser regression is in `scripts/check_public_ui.mjs` and runs in Quality Gates.

Rollback by reverting the scoped commit or restoring the preceding static artifact. No persisted-record conversion is required.
