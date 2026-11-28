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

## Limitations and verification status

The NY Fed sample was reachable; see the provider matrix for probe gaps. Research baseline is 28 November 2026 (IST).

## Related documents

[Existing API inventory](03-existing-api-inventory.md) · [Non-API data sources](07-non-api-data-sources.md) · [Website integration map](17-website-integration-map.md)
