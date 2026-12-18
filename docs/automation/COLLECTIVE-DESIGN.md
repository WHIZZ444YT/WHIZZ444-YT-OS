# Collective Design System v1.0 · Finance OS

The mandatory project-wide design and change-control standard is [DESIGN.md](../../DESIGN.md). Follow [AGENTS.md](../../AGENTS.md) for all future work; this document records the implementation-specific adaptation.

Finance OS retains its own product name, finance-specific icons, route structure, local theme preference, authentication, and existing source/data models. The shared site shell translates the owner's Collective palette into the existing `--os-*` semantic variables; generated pages inherit these without a framework rewrite.

| Role | Light | Dark |
|---|---|---|
| App | #F4F6F3 | #10221B |
| Panel | #FFFFFF | #193129 |
| Secondary panels/controls | #F0F4F0 | #223C31 |
| Text | #172923 | #E5F0E6 |
| Muted | #53675D | #9DB7A8 |
| Primary action | #17624F | #A5EBAD |
| Active surface | #E6F1E9 | #244536 |
| Sidebar | #172D26 | #172D26 |
| Hero | #193D32 | #234637 |
| Lime hero action | #CEF493 | #CDF394 |

Light-mode muted and interactive borders are intentionally stronger than the original product swatches for text/control contrast. Financial status colors remain distinguishable (success, loss/error, warning, info). Third-party chart/widget content retains provider-specific rendering; the page chrome is branded rather than recoloring third-party candlesticks and data. Fixed-width tables remain horizontally scrollable inside their wrappers. Legacy terminal components retain their separate compatibility preference and layout.

Theme defaults to the existing dark mode when no preference exists. Desktop/sidebar, responsive drawer, global search, chart tools, Academy and Account continue to use the original normal entry points and existing controllers. `assets/site-shell.css` is canonical, `dist/` is generated during the build and is not edited by hand.
