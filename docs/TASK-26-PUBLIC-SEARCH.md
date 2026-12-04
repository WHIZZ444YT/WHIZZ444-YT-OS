# Task 26 public search and command palette

Base `6db3bb9f56025598f73ca21da2dca299c01c7314`. Entry points are `/search/`, the shell Search link, and Ctrl+K or Cmd+K.

| Requirement | Implementation and verification |
|---|---|
| Public collections | The build generates 522 records spanning public pages, concepts, lessons, playbooks, models, practice, resources, videos, podcasts, mentors, instruments and reports. A manifest check validates destinations and anchors. Existing Academy aliases, video links and content IDs remain in place. |
| Filtering and discoverability | Page and palette share token matching, title-first ranking, category filters, text-only highlighting and quick destinations. The search page retains its query and category in the address for reload and browser Back. |
| Scoped state | The public index uses published catalogs. The shared interface does not read account records or store search history. Palette input resets on close. A browser fixture verifies a browser-local private title stays out of public results after session removal. |
| Keyboard and recovery | Open with either shortcut, move through results with the arrows, activate the focused result with Enter, and dismiss with Escape. A native dialog constrains keyboard focus and restores it to the opener. Browser fixtures cover a canceled fetch, failure and retry, keyboard activation and narrow layout. |
| Loading and offline | The palette requests an index only when opened and aborts a request when closed. The search page embeds the same public records and provides a browsable directory even with JavaScript unavailable. The palette offers the full search link when its request fails. |

Use the normal quality workflows and the focused Node and Chromium checks. Hosted private search is outside this public-only implementation. Field performance and screen-reader speech require separate verification.

Roll back by reverting the application commit and rebuilding. Public search has no persisted records to migrate.
