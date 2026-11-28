# Financial news and SEC

Defines official economic release and filing discovery.

[Documentation index](README.md)

## Official editorial and filing sources

- **Company research:** SEC submissions and Company Facts by CIK. Display form, accession, filing date and canonical link. Show reported financial values with unit, reporting period, taxonomy, form and filing revision. Use filing metrics for earnings context without fabricating consensus or market movers. [SEC developer resources](https://www.sec.gov/about/developer-resources) · [EDGAR API](https://www.sec.gov/search-filings/edgar-application-programming-interfaces)
- **Discovery:** Official Fed releases first. GDELT can supplement with source links and indexing metadata. Neither its API nor an RSS link grants permission to copy article bodies, image assets or paywalled content. [Fed RSS](https://www.federalreserve.gov/feeds/feeds.htm) · [GDELT DOC API](https://blog.gdeltproject.org/doc-geo-2-0-api-updates-full-year-searching-and-more/)

Keep the Fed monetary feed as the first official news source. Use GDELT as a bounded discovery layer with distinct publisher and indexed-time metadata. In News, show linkable cards and only permitted excerpts and images. In Reports, start SEC research with EDGAR submissions and Company Facts, retaining CIK, accession, XBRL units, reporting period, filed date, taxonomy and form. Dedupe by accession or canonical source link and preserve revisions. Full publisher articles or attachments require verified rights. [Fed RSS](https://www.federalreserve.gov/feeds/feeds.htm) · [SEC developer resources](https://www.sec.gov/about/developer-resources)

## Build News and SEC on the website

1. Keep Fed RSS in cloudflare/src/official-news.mjs and the existing /api/v1/news/official route. Keep GDELT discovery under /api/v1/news. On /news/ extend assets/news-page.js and assets/provider-presentation.js, with visible source, published time where supplied, indexed time where applicable, headline, search/filter and permitted description. Official cards remain when discovery is unavailable.
2. Add proposed cloudflare/src/sec-edgar.mjs for SEC. Normalize CIK as ten digits, resolve from an approved issuer allowlist, fetch https://data.sec.gov/submissions/CIK0000320193.json for filing metadata and https://data.sec.gov/api/xbrl/companyfacts/CIK0000320193.json for eligible fact selection. These illustrate one issuer. Send a descriptive contact User-Agent, stay below SEC aggregate fair-access pacing, and apply caching and bounded response sizes.
3. Register proposed GET /api/v1/sec/filings?cik=320193 and /api/v1/sec/facts?cik=320193. Return bounded filing metadata keyed by accession plus report/filing date, form, source URL and accepted status. Facts include taxonomy, concept, unit, period, form, accession, filing date and value. Allowlist concepts and show reported revisions. Associate each cache snapshot with dataset, issuer and retrieval time. Keep read-only access; Supabase is unnecessary for the pilot unless approved durable research history becomes a requirement.
4. In assets/reports-page.js and the Reports template in scripts/build_site.py add an issuer selector, filings list and selected fact summary at /research/reports/. Users can read permitted facts and filing metadata directly on the page. Preserve official links for attribution and complete underlying filings.
5. Test unsupported CIK, upstream 429, amended filings, multiple units and missing/sparse timestamps. Verify hostile markup is rendered as text, update ages show, and publisher full text/images only appear when rights were approved.

## Limitations and verification status

GDELT was previously unavailable; SEC integration is proposed. Research baseline is 28 November 2026 (IST).

## Related documents

[No-key public APIs](05-no-key-public-apis.md) · [Website integration map](17-website-integration-map.md) · [Security, licensing and compliance](19-security-licensing-compliance.md)
