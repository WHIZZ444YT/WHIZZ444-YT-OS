# Task 27 release verification

Baseline `e690db25dd0cc955ba92e34bf9a479738383d910`. Tasks 24, 25 and 26
are merged. Start at `/`, `/account/`, `/charts/` and
`/ict-futures/academy/ifvg.html`. The representative audit uses WCAG 2.2 AA
as its target and the WAI [modal dialog interaction pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/).

| Check | Expected and observed evidence |
|---|---|
| Semantics, headings, accessible names and alternatives | The main and named navigation landmarks, page headings, search field and plot alternatives are exercised by role in the public Chromium suite. Charts expose symbol, exchange, direct source and contract context independently of the provider iframe. The Academy example has labelled chart steps and descriptive text. |
| Keyboard and dialog focus | At 320px the last command-palette control previously sent focus to the body. Tab and Shift+Tab now wrap, and Escape restores the search opener. Trade deletion begins on Cancel, wraps in both directions and restores its opener without issuing a delete. Global Search leaves an existing trade confirmation in place. |
| Visible focus, responsive text, touch and reduced motion | Chromium exercises focus indication, the 320px viewport, larger desktop layouts, root text scaling, and reduced-motion components. The palette retains its normal keyboard and direct-link flows after reload and Back. |
| Form validation and error recovery | Account rejects an invalid quantity at the named field, preserves the user's value, focuses the field and exposes the error. A failed private chart module now offers a reachable reload control, announces the error, and retains market and interval in the URL. |
| Screen reader compatibility | Browser roles, names, statuses and DOM focus were inspected. Screen reader speech, reading order in individual AT products, and a sitewide WCAG conformance claim remain unverified. |
| JavaScript, CSS, layout shifts and downloads | Static pages retain the shared shell and CSS. Sign-in uses the final public shell from first render, avoiding the loading-card replacement that shifted nearby panels. Its credentials form stays inert until initialized. |
| Images and lazy loading | The build retains existing dimensions, responsive source media and optimized images. The chart provider remains opt-in, with a named frame, loading status and links. Provider playback and image quality on other device classes were not measured. |
| List size, fetches and lifecycle | Existing bounded search results, trade journal pages and debounced editors were inspected. The search index loads on demand, with an abort on close or page exit. Chart unmount disconnects its observer and clears the timeout. The regression verifies a superseded palette request has no effect. |
| Input-to-render, Markdown, URLs and exports | Search renders text and known internal paths, journal labels use escaping, and Markdown and CSV helpers retain their existing validation and export tests. Imports keep owner and schema validation from Task 24. |
| Authentication, private uploads, attachment ownership and RLS | Browser-account fixtures exercise isolated transport and upload/attachment handling. Disposable PostgreSQL checks cover owner-bound records and storage paths. A read-only staging catalog check found RLS enabled on progress, trade journal, research notes, watchlists and storage objects. The two Phase 23 cloud tables were absent in that staging catalog. Hosted owner sessions remain unverified. |
| Public caching, CSP and secrets | The Chromium test fetches a disposable owner response with no-store and verifies the exact public cache contents. The Account shell, private REST response, and runtime configuration remain excluded. The existing global CSP is report-only and charts retain their enforced frame policy. No deployment secrets or real private payloads were used. |

## Mobile laboratory results

Chromium at 390 x 844, 4x CPU slowdown, 150 ms latency, 1.6 Mbps downstream,
and third-party requests blocked. One cold and two repeat navigations per
route. LCP is in milliseconds. Repeat LCP values are shown individually. CLS
is the maximum across all three navigations per route.

| Route | Cold LCP base  candidate | Repeat LCP base  candidate | CLS base  candidate |
|---|---:|---:|---:|
| Home | 1,404  1,560 | 1,144 / 1,144  1,112 / 1,148 | 0.0035  0.0035 |
| Account sign-in | 1,596  1,612 | 1,476 / 1,500  1,444 / 1,464 | 0.5949  0.0043 |
| IFVG lesson | 2,096  2,016 | 1,584 / 1,540  1,528 / 1,532 | 0  0 |
| Charts | 1,104  1,164 | 1,004 / 980  1,044 / 992 | 0.0038  0.0038 |

The profiler and CI evidence report lab results separately from field metrics.
No field sample window or p75 LCP, INP or CLS was available. Keyboard
operation is functional evidence and does not measure INP. Release targets
are LCP � 2.5 s, INP � 200 ms and CLS � 0.1.

No database migration was changed. Revert the scoped commits or restore the
previous static artifact, keeping account data and device storage intact.
