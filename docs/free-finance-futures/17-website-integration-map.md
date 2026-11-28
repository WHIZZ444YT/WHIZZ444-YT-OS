# Website integration map

Maps existing and proposed sources to site components.

[Documentation index](README.md)

## Current and proposed page mapping

All paths with “proposed” are design candidates. Public panels require no login. Account and server-assisted user persistence require the existing authentication controls.

| Page / owner | Source / gateway | Storage, response and unavailable behavior |
|---|---|---|
| / and /futures-intelligence/; assets/overview-dashboard.js plus generated Desk | Existing /macro, /news, /cot, /market-data/status; calendar and venue references | Read snapshots with provenance and independent errors. No package of inferred live movement; render published facts/delay badges. |
| /markets/, /contract-specs/, /charts/; scripts/build_public_futures.py and build_site.py | Existing catalog, official contract reference, approved TradingView; optional native private CSV chart | Canonical contract IDs and static catalog. Widget loading only after selection; unavailable symbols retain source links. |
| /volume-open-interest/, /research/positioning/ | Existing /cot, /volume-open-interest, /futures-observations | KV CFTC and eligible Supabase data; label report type, totals, dates, units, scope and entitlement state. |
| /sessions/ | Existing /events and publisher-specific routes | Publisher schedule KV with timezone/holiday state. Leave actual/forecast/previous and impact null absent evidence from the matching release. |
| /macro/, /macro/energy/, /macro/global/ | Existing /macro, /macro/funding, /economic/<provider>, /economic/history | Snapshot and eligible revisions; reference rates and dated releases remain visible as such. |
| /news/, /research/reports/ | Existing /news, /news/official, /news/sources, sources; proposed /sec/filings and /sec/facts API under /api/v1 | Official releases and SEC summaries with time, search/filters and links; licensed images and full text only when explicit. Keep standalone company page optional until demand warrants it. |
| /academy/, /ict-lab/ | Curated entries/verified embed; optional scheduled Atom discovery | Static catalog and search, privacy notice and click-to-load; player restriction or mobile failure yields watch fallback without removing lesson context. |
| /data-health/, /data-health/integrations/, /sources/ | Existing /providers, /economic/providers, /health, /market-data/status | Configuration redacted; show last attempt/success, expiry, retry, provenance and clear reason; CORS and status smoke required. |
| /strategy-lab/, /risk/, /account/ | Existing private workspace, local calculations, explicitly authorized historical series or user CSV | No service-worker caching of account payloads. Approval for every externally imported or exported dataset. |
| /markets/crypto/ (proposed) | Proposed /api/v1/crypto/markets and /api/v1/crypto/candles; approved public browser WS | Separate instrument IDs with venue/contract type; one venue at launch; show delayed/last observed and stop polling when hidden. |

## Presentation, loading, and unavailable states

Use existing navigation, typography, controls and cards. Overview gives a timestamped snapshot of Futures Desk, rates, macro releases, latest eligible news and source status. Futures Desk keeps contract intelligence, session context, positioning and vendor-hosted charts. Market tabs link to specs and show contract/continuous identity. Volume & OI presents CFTC total OI, with licensed contract volume in a distinct view once approved. Crypto has a venue selector and instrument/status summary, candles, funding, OI, mark/index and a bounded order book for permissioned products. Company research starts inside Reports and Publications with industry/issuer filters.

Sessions and Macro share event identity, timezone and publisher clocks. Display publisher local time plus IST or user timezone, and keep publisher date-only events date-only. News cards show allowed metadata, source and separate seen/published times. Data Health shows fresh, stale, delayed, reference only, historical only, not configured, rate limited or unavailable, plus last success, error class, limits and actionable status. Academy keeps the existing English ICT catalog and lesson IDs, adds accessible in-site player controls, local category and title search, playlists, play/pause, volume, seek and keyboard-compatible selection. Preserve chapter starts. Use creator-approved embeds, applicable YouTube privacy controls and branding, and an official watch link for blocked playback. [YouTube player](https://developers.google.com/youtube/iframe_api_reference) · [YouTube embedding help](https://support.google.com/youtube/answer/171780)

Apply consistent bounded loading states by panel. On failure show last-good data and its age only while eligible, otherwise unavailable/reference status and source link. Keep private views independently authorized and separate from public cache. Attribute every chart, release and historical series to its exact source.

## Exact render owners and live URL paths

Use production origin https://finance-intelligence-os-whizz444yt-7353.vercel.app for the public paths below, subject to deployment SHA and environment confirmation. The current application also has https://finance-intelligence-os-alpha.vercel.app. Paths marked proposed require build/rollout. Render in the existing shell. Do not require the visitor to open an external source to read permitted data.

| Live path | Source files to extend | What the visitor sees directly | Failure state |
|---|---|---|---|
| / | index.html, assets/overview-dashboard.js | Compact futures, macro, releases and news cards from shared API | Per-card cache age or unavailable |
| /futures-intelligence/ | futures-intelligence/index.html, assets/futures-intelligence.js, assets/futures-brief.js | Contract context, active COT and brief | Keep current selection visible; stale response cannot replace it |
| /markets/, /contract-specs/ | scripts/build_site.py | Catalog, specifications, expiry and contract-month provenance | Reference-only / lifecycle unavailable |
| /charts/ | scripts/build_public_futures.py, assets/public-charts.js, assets/tradingview-widgets.js | In-site approved widget or native approved/user-file candles | Delayed badge, no-data panel, optional source link |
| /sessions/ | scripts/build_site.py, assets/sessions-page.js, assets/publisher-schedules.js | Sessions and calendar, IST and publisher times, countdown | Calendar stale independently; no fabricated forecasts |
| /macro/, /macro/energy/, /macro/global/ | scripts/build_site.py, assets/macro-page.js, assets/economic-data.js, assets/energy-page.js, assets/global-macro.js | Dated values, units, source and history | Not configured/reference/stale per series |
| /research/positioning/, /volume-open-interest/ | assets/cot-page.js, assets/volume-open-interest.js plus existing builder | COT scope, open interest and period comparisons | Empty/no coverage; explicit source and scope |
| /news/, /research/reports/ | assets/news-page.js, assets/reports-page.js and existing builder | News summaries; proposed SEC filings and selected facts | Official items survive degraded discovery, issuer/publisher error scoped |
| /academy/, /ict-lab/ | scripts/build_academy.py, assets/academy-learning.js and ICT Lab builder | Lesson, search, player and playlist inside site | Accessible error and optional official watch link |
| /data-health/, /data-health/integrations/ | assets/data-health.js, assets/integration-setup.js and existing builder | Source, last success, delay, status and retry/config indicators | Redacted error and per-source healthy/unhealthy state |
| /strategy-lab/, /risk/ | assets/strategy-lab.js, assets/risk-calculator.js | Backtests and position-sizing results from permitted inputs | Validation errors and no fabricated results |
| /account/, /ict-lab/practice/16/ | assets/account.js and existing account/ICT builders | Signed-in owner’s journal/watchlists or existing local practice | Sign-in, offline local behavior where supported; no cross-user/shared cache |
| /markets/crypto/ (proposed) | scripts/build_site.py, proposed assets/crypto-markets.js | Read-only pilot terminal, venue, charts/funding/OI | Disabled when unapproved; stale time on lost stream |

Every public panel uses the existing runtime API base, then the route and storage described in the preceding integration map. Begin with a loading label, render a validated success or independent partial/empty/error state, show publisher data date and retrieval time on every visible dataset, and carry attribution beside the panel. Public snapshots use Worker/KV. Use Supabase only for approved persistent data or private account state. Browser tests should show a user can complete the normal data-viewing task without leaving the site.

## Limitations and verification status

Proposed endpoints represent future work. Research baseline is 28 November 2026 (IST).

## Related documents

[Existing API inventory](03-existing-api-inventory.md) · [Free infrastructure architecture](15-free-infrastructure-architecture.md) · [Data architecture and caching](18-data-architecture-and-caching.md)
