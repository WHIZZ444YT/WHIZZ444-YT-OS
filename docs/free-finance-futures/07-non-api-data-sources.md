# Non-API data sources

Identifies useful public files, feeds, archives and hosted embeds.

[Documentation index](README.md)

## File, feed and embed sources

| Format | Source and use | Ingestion and validation |
|---|---|---|
| ICS | BLS official schedule | Cache per publisher; handle date-only events, holidays, cancellations, DST and revisions. |
| RSS | Fed monetary releases; approved agency or publisher feeds | Allowlisted domains, bounded XML, stable permalink/date dedupe, sanitized titles and permitted descriptions, conditional requests where supported. |
| Atom | YouTube channel discovery and Treasury daily yield feed | Curated channel IDs, review queue, bounded payloads; Treasury validates accrued date and nominal vs real series. |
| CSV and ZIP | CFTC historical compressed releases and PRE export; publisher BLS/BEA series downloads; ECB SDMX CSV | Asynchronous bootstrap, verify header/schema and row counts, cap decompression, track publication and revisions. |
| Bulk JSON / archives | EIA public bulk archives and SEC submissions/company facts archives | Narrow extraction ahead of time; avoid downloading entire archives on public page requests. |
| Public static tables | CME product/expiry pages, Federal Reserve policy calendars, BEA GDP/PCE release tables, USDA WASDE | Prefer documented file exports. For HTML publishers maintain a reviewed parser or link-only path where permission/format is unclear. |
| Official widget | TradingView and YouTube | Provider-hosted interface with branding and permission. No widget DOM scraping or extraction. |
| Local file | User’s own authorized OHLCV CSV | Browser import with strict dates/columns, local persistence and no public redistribution. |

[CFTC historical data](https://www.cftc.gov/MarketReports/CommitmentsofTraders/HistoricalCompressed/index.htm) · [BLS download files](https://download.bls.gov/pub/time.series/) · [EIA bulk](https://www.eia.gov/opendata/bulkfiles.php) · [SEC developer resources](https://www.sec.gov/about/developer-resources)

Keep metadata for publisher cadence, format, revision, last successful retrieval and allowed retention. Use scoped bootstrap jobs for archives, then incremental refresh. Scheduled ingestion must leave the last valid snapshot available only while its grant and age permit.

## File ingestion procedure

Configure publisher URL, allowed redirects, media type, compressed/uncompressed limits, cache key, dedupe key and update interval per dataset. Pull a known fixture first. For RSS/Atom reject unsafe declarations, validate timestamps and HTTPS links; for CSV require named headers and explicit separators; for ZIP cap entry count and expansion and select exact expected members; for structured JSON/XML enforce field types and schema. Retain a dated last-good snapshot only when the grant allows it. Use CFTC historical archives for initial COT history, Treasury XML for curve charts, EIA bulk for approved energy series, Fed RSS for news and Atom for Academy discovery. CI should prove duplicate ingestion is idempotent and a malformed feed cannot replace valid content.

## Limitations and verification status

Formats and update behavior are dataset-specific. Research baseline is 28 November 2026 (IST).

## Related documents

[No-key public APIs](05-no-key-public-apis.md) · [Data architecture and caching](18-data-architecture-and-caching.md) · [Sources and references](25-sources-and-references.md)
