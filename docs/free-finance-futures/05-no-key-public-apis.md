# No-key public APIs

Lists eligible integrations that use anonymous publisher access.

[Documentation index](README.md)

## Anonymous baseline

1. Preserve CFTC PRE, BLS v1, Treasury XML/Fiscal Data, NY Fed, ECB, World Bank, and publisher calendars.
2. Keep Fed RSS and add SEC read-only filing metadata after a fair-access and reuse check. Set a descriptive User-Agent with contact on SEC calls and operate well below the 10 requests/second guideline.
3. Use YouTube official iframe on existing verified videos. Use the channel Atom feed for discovery and treat its contents as recent candidates, not a complete archive.
4. Treat CME reference pages as source-linked, TradingView as widget-only under publisher terms, and public exchange feeds as technically accessible candidates subject to display permission and geography.
5. GDELT is fallback-capable discovery. Leave it degraded when upstream status remains unavailable. [SEC fair access](https://www.sec.gov/about/developer-resources) · [YouTube player](https://developers.google.com/youtube/iframe_api_reference) · [YouTube Atom feed guidance](https://developers.google.com/youtube/data/guides/push_notifications)

## Worker access and page mapping

| Source | Bounded upstream access | Destination / limit |
|---|---|---|
| CFTC | GET official PRE JSON by report dataset and query variant | Positioning, Desk and Volume & OI; anonymous fair-use controls |
| BLS | POST https://api.bls.gov/publicAPI/v1/timeseries/data/ with bounded series and years | Macro; 25 requests/day |
| Treasury | GET [Fiscal Data API](https://fiscaldata.treasury.gov/api-documentation/) JSON or [daily curve feed](https://home.treasury.gov/treasury-daily-interest-rate-xml-feed) XML | Macro; independent datasets and quotas to verify |
| NY Fed | GET [latest reference rates](https://markets.newyorkfed.org/api/rates/all/latest.json) | Funding; upstream JSON observed |
| ECB | GET documented SDMX data by series, format and period | Global Macro; reference only |
| World Bank | GET [Indicators v2](https://datahelpdesk.worldbank.org/knowledgebase/articles/889392) by country/indicator | Global Macro; annual series and pagination |
| SEC | GET official submissions and company facts by CIK; contact User-Agent | Proposed Reports; stay below 10 requests/s aggregate |
| Fed RSS / GDELT | GET allowlisted feeds or bounded DOC query | News; GDELT prior unavailable; link-only fallback |

These listed upstream routes require no third-party API key or registration. Use snapshots with explicit publisher date, receipt date, provenance and independent outage status.

## Implement or repair the anonymous path

1. Add at most one missing source-specific adapter at a time. Reuse the existing anonymous adapters for CFTC, BLS, Treasury, NY Fed, ECB and World Bank. Put scheduled refresh in the existing Worker dispatcher, failure classification in its provider helpers, and health in the current provider registry/state response.
2. For a first probe use CFTC PRE resource gpe5-46if with $limit=1, Treasury payload for one nominal curve year, NY Fed /api/rates/all/latest.json, ECB EXR/D.USD.EUR.SP00.A with a small date range, and World Bank /v2/country/USA/indicator/NY.GDP.MKTP.CD?format=json&per_page=1. Use publisher hosts in the preceding table and source docs; no request takes a user-provided upstream URL.
3. Read the exact type and data fields before mapping. Check CFTC report date, BLS series ID/period, Treasury rates date, NY Fed effectiveDate/percentRate, ECB TIME_PERIOD/OBS_VALUE for SDMX-CSV, and World Bank indicator/country/date/value. An empty response is a distinct state.
4. Render results in Positioning, Macro, Energy or Global Macro using [page owners](17-website-integration-map.md). Exercise a known response, malformed response, timeout and 429. On unavailable publisher, render eligible retained data with its date or a reference card; the rest of the page stays interactive.

## Limitations and verification status

The NY Fed sample was reachable; see the provider matrix for probe gaps. Research baseline is 28 November 2026 (IST).

## Related documents

[Existing API inventory](03-existing-api-inventory.md) · [Non-API data sources](07-non-api-data-sources.md) · [Website integration map](17-website-integration-map.md)
