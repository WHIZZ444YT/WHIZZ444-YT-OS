# API provider selection matrix

Ranks sources by access, fit and evidence.

[Documentation index](README.md)

## Ranked decisions

No-key means anonymous public access for the cited interface. A dash means the metric does not apply; “review” marks rights, live access, account/card or endpoint quotas that were not verified. Historical range should be taken from the exact series or market response and runtime smoke. Status reflects fit for this website.

| Rank / provider | Tier / credentials / limits | Data, timing and history | WS | Public display decision | Fit |
|---|---|---|---|---|---|
| 1 [CFTC PRE](https://www.cftc.gov/MarketReports/CommitmentsofTraders/ExplanatoryNotes/index.htm) | No key or card for anonymous; throttle review | Positioning, total OI, historical reports by variant | No | Attributed normalized reports, verify agency/Socrata conditions and persistence | Keep, high priority |
| 2 [BLS](https://www.bls.gov/developers/api_FAQs.htm) | No key v1 25/day, free registration v2 500/day | Monthly releases and revisions; ten/twenty years per API request depending version | No | Agency series and publication timestamp with source ID | Keep |
| 3 [Treasury](https://home.treasury.gov/treasury-daily-interest-rate-xml-feed) / [NY Fed](https://markets.newyorkfed.org/static/docs/markets-api.html) | No key/card; cadence and quota review | Daily curves and reference rates; history by series | No | Check series-specific terms; use official attribution | Fix/keep |
| 4 [BEA](https://apps.bea.gov/api/_pdf/bea_web_service_api_user_guide.pdf) / [EIA](https://www.eia.gov/opendata/) | Free signup/keys for API; BEA 100/min, EIA review; public files alternative | GDP/PCE and historical energy series; release cadence | No | Allowlisted government observations, track exceptions | Activate after smoke |
| 5 [ECB](https://data.ecb.europa.eu/help/api/data) / [World Bank](https://www.worldbank.org/ext/en/legal/terms-conditions/datasets) | No key/card; limits review | Daily reference FX and lower-frequency global series | No | Source notices, attribution and third-party exclusions govern | Keep |
| 6 [Fed RSS](https://www.federalreserve.gov/feeds/feeds.htm) / [SEC](https://www.sec.gov/about/developer-resources) | No key/card; SEC ≤10 req/s fair access | Releases; EDGAR filings and reported facts, electronic archives | No | Render approved metadata/facts; attachments and filing content reviewed separately | Keep Fed, add SEC |
| 7 [YouTube](https://developers.google.com/youtube/iframe_api_reference) / [TradingView widgets](https://my.tradingview.com/widget-docs/faq/data/) | No Data API key required for basic embeds; limits per platform | Video and provider-hosted chart; delay per symbol | Embedded | Official embeds only; no extract/rehost | Keep & improve |
| 8 [FRED](https://fred.stlouisfed.org/docs/api/terms_of_use.html) | Registered key; throttle/card verification in setup | Series-specific history and vintages | No | Series-specific rights; reference-only if unresolved | Optional |
| 9 [GDELT](https://blog.gdeltproject.org/doc-geo-2-0-api-updates-full-year-searching-and-more/) | No key; fair-use throttle and result cap review | Discovery timestamps, links and title metadata; bounded DOC window | No | GDELT attribution plus separate publisher rights | Fix/optional |
| 10 [Binance](https://developers.binance.com/docs/derivatives/usds-margined-futures/market-data/rest-api), [Bybit](https://bybit-exchange.github.io/docs/v5/ws/connect), [OKX](https://www.okx.com/docs-v5/log_en/) | No trading credentials for eligible feeds; weight/limits per endpoint and venue; geography review | Venue perpetuals, spot, OI/funding/book and windowed history | Yes | Hold until redistribution/region/storage clears for exact interfaces | Conditional, medium/high effort |
| 11 [Frankfurter](https://frankfurter.dev/license/) / [CoinGecko](https://www.coingecko.com/en/api/pricing) | Frankfurter anonymous; Demo key/card and quota review for CoinGecko | Reference FX history or spot breadth; neither replaces exchange derivatives | Review per plan | Verify underlying rights and attribution | Optional |
| 12 [CME](https://www.cmegroup.com/market-data/files/information-license-agreement.pdf) / equity quote vendors | Public references; raw data licenses, often paid or restricted | Licensed real-time, delayed/historical and depth depending agreement | Licensed | Block ungranted public redistribution | Reference only or exclude |
| 13 Polymarket, Kalshi, IMF, USDA, NOAA | Varies by interface | Events, macro, agriculture and weather context | Optional | Verify rights, jurisdiction and scope independently | Optional |

Items in rank order assume human review of any provider terms that do not permit a clear automatic decision. Direct endpoints attempted for CFTC PRE, World Bank, Binance time, Bybit time and OKX time were inaccessible via the web probe; that tool outcome neither confirms nor rules out reachability from India or the Worker. No provider account signups or key creation were performed.

For access, distinguish anonymous without registration from free signup/key. Registration form card requirements are UNVERIFIED — requires confirmation where not confirmed. Official documentation describes technical access; commercial, cache, export and display permissions require exact dataset evidence. Complexity is lowest for already implemented adapters, medium for scoped SEC and bulk file ingestion and highest for retail crypto streaming, exchange entitlements or changing a production host.

## Selection record required per dataset

For each selected row split grouped providers into one record per dataset and deployment: provider, dataset ID, category, official URL, source request, auth/registration/card, free cap and reset, history, live/delayed classification, WebSocket availability, commercial and audience scope, display/cache/persist/export yes/no, integration status, exact UI path, difficulty, decision, evidence date and owner. Keep any unverified field explicitly unverified. The build reads only approved dataset IDs from the effective registry; completing a provider form or receiving a 200 does not grant display. Core queue is CFTC, BLS, Treasury, NY Fed, ECB, World Bank and official feeds; gated new queue is SEC, permitted media and one vetted crypto venue.

| Dataset | Access and quota baseline | Timing and history | Existing status and placement | Build order |
|---|---|---|---|---|
| CFTC PRE | No account/key/card for anonymous probe; exact anonymous or shared quota unverified | Periodic publication and historical reports by variant; no WS | Existing; Desk, Positioning and Volume & OI; approval per reuse | Baseline |
| BLS public v1 | Anonymous; 25 requests/day, 25 series, 10 years/request | Periodic observations and revisions; no WS | Existing; Macro; retain source ID and release date | Baseline |
| Treasury par curve XML | Anonymous; current throttle unverified | Business-day curves; year-based feed; no WS | Existing source; Macro and Data Health, live state unverified | Baseline fix |
| Treasury Fiscal Data | Anonymous; per-route pacing unverified | Monthly average-rate data; paginated history; no WS | Existing; Macro, distinct from par curve | Baseline |
| NY Fed funding | Anonymous; throttle unverified | Reference rates, historical window by endpoint, no WS | Existing; upstream JSON sampled; Macro | Baseline |
| ECB EXR / World Bank WDI | Anonymous; throttle per service unverified | Business-day reference FX vs annual global indicators; no WS | Existing; Global Macro; respect original series terms | Baseline |
| Fed RSS / GDELT | Anonymous; use scheduled bounded pulls | Publication feed vs discovery index; no WS | Existing; News; GDELT prior unavailable, publisher rights separate | Baseline |
| SEC submissions and Company Facts | Anonymous; aggregate below 10 requests/s, contact User-Agent | Filing history and reported XBRL facts; no WS | Proposed; Reports; source metadata and permitted facts only | First addition |
| BEA / EIA / FRED | Registered keys; per-service terms in 06; form/card confirmation open | Release, weekly and series-specific observations respectively | Optional existing; data only after approved sample | Activate individually |
| YouTube curated embed | No Data API key for playback; creator permission | On-demand player; channel Atom discovery separate | Existing catalog, proposed player enhancements; Academy | First addition |
| Binance / Bybit / OKX perpetuals | Public interfaces; weight and geography depend on endpoint | REST plus public WS; timeframe and history differ | Proposed, disabled pending display grant; Crypto Futures | Later |

## Limitations and verification status

Rows indicate evidence and fit as of the source research date. Research baseline is 28 November 2026 (IST).

## Related documents

[Public APIs research](04-public-apis-research.md) · [No-key public APIs](05-no-key-public-apis.md) · [Free API key providers](06-free-api-key-providers.md)
