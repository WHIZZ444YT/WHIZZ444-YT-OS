# Financial news and SEC

Defines official economic release and filing discovery.

[Documentation index](README.md)

## Official editorial and filing sources

- **Company research:** SEC submissions and Company Facts by CIK. Display form, accession, filing date and canonical link. Show reported financial values with unit, reporting period, taxonomy, form and filing revision. Use filing metrics for earnings context without fabricating consensus or market movers. [SEC developer resources](https://www.sec.gov/about/developer-resources) · [EDGAR API](https://www.sec.gov/search-filings/edgar-application-programming-interfaces)
- **Discovery:** Official Fed releases first. GDELT can supplement with source links and indexing metadata. Neither its API nor an RSS link grants permission to copy article bodies, image assets or paywalled content. [Fed RSS](https://www.federalreserve.gov/feeds/feeds.htm) · [GDELT DOC API](https://blog.gdeltproject.org/doc-geo-2-0-api-updates-full-year-searching-and-more/)

Keep the Fed monetary feed as the first official news source. Use GDELT as a bounded discovery layer with distinct publisher and indexed-time metadata. In News, show linkable cards and only permitted excerpts and images. In Reports, start SEC research with EDGAR submissions and Company Facts, retaining CIK, accession, XBRL units, reporting period, filed date, taxonomy and form. Dedupe by accession or canonical source link and preserve revisions. Full publisher articles or attachments require verified rights. [Fed RSS](https://www.federalreserve.gov/feeds/feeds.htm) · [SEC developer resources](https://www.sec.gov/about/developer-resources)

## Limitations and verification status

GDELT was previously unavailable; SEC integration is proposed. Research baseline is 28 November 2026 (IST).

## Related documents

[No-key public APIs](05-no-key-public-apis.md) · [Website integration map](17-website-integration-map.md) · [Security, licensing and compliance](19-security-licensing-compliance.md)
