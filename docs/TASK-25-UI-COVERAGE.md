# Task 25 UI coverage

The audit uses main at `3ea6c31e05e339feaf2ceffc28d4a763c90e67d1`. The prerequisite Academy, dashboard, and device recovery work is merged. Start at Overview, the public route manifest, and the six tabs under Account.

Run `python scripts/audit_tab_coverage.py dist ui-inventory.json` after building. The inventory records each route's template, source owner, data origin, navigation group, access state, canonical URL or forwarding target, and expected interaction. It rejects missing owners, unmatched or overlapping templates, invalid destinations and Account tab drift. CI publishes the inventory for both cutover modes. The browser's route delivery pass checks every URL. Its interaction tests exercise named branches and use fixtures for provider and private account data.

| Surface | Expected interaction and evidence |
|---|---|
| Desk Daily Brief | Before loading, the two panels invite a snapshot request. While loading, they show progress. Failed requests show source fallbacks. Successfully empty calendars distinguish partial coverage, and successful headlines display source links. The browser fixture exercises failure, retry, partial coverage, and populated results with a persisted market and horizon. |
| Legacy terminal | The chart, brief, sizing and tutorial actions stay readable at 360px, 768px and 1440px. Browser assertions cover default, hover and focus colors. Existing anchors and the cutover dispatcher remain available. |
| Contract cards | Tier badges use the existing theme colors with a readable text size. The selected contract context uses the shared text palette. At 360px, 768px and 1440px, the local contrast minimum was 6.13:1 in light mode and 7.64:1 in dark mode. The Desk fixture continues to exercise filtering, selection and the contract-linked views. |
| Reports | The Apple action is a scoped metadata pilot. Missing snapshots keep the EDGAR fallback. The independent reference panel describes the approved pilot and the scope of official-source research. |
| Account | Overview, Journal, Watchlists, Research, Alerts and Account & sync use the existing verified-owner shell. Keyboard selection displays one meaningful panel at a time. Detailed fixtures cover Journal, Watchlists and learning records. |
| Other route families | Inspect the inventory's owner and expected action together with the existing browser assertions and link audit. Agriculture coverage applies when its build flag emits the route. |

The inventory distinguishes per-URL delivery from family interaction checks. It does not represent a manual review of every data state on every individual URL. Hosted private-provider access, screen reader speech and field performance still require release testing.

Local Chromium median time to DOMContentLoaded, in milliseconds, over three cold navigations per build with external requests blocked:

| Route | 320px base → candidate | 1440px base → candidate |
|---|---:|---:|
| Futures Desk | 222 → 212 | 214 → 200 |
| Legacy terminal | 316 → 314 | 286 → 317 |
| Reports | 94 → 96 | 119 → 113 |

These are same-machine lab measurements of initial document load. Provider latency and field performance were outside the measurement.

To roll back, revert the scoped application commit and rebuild. Existing record writers, database migrations and owner policies remain in place.
