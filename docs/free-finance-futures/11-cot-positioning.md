# COT positioning

Describes available CFTC reports and their date semantics.

[Documentation index](README.md)

## Report types and cadence

| Report | Scope | Futures-only / combined PRE dataset |
|---|---|---|
| TFF | Financial futures; Dealer, Asset Manager, Leveraged Funds, Other Reportables and nonreportable positioning | gpe5-46if / yw9f-hn96 |
| Disaggregated | Physical commodity markets; Producer/Merchant, Swap Dealers, Managed Money and Other Reportables | 72hh-3qpy / kh3c-gbw2 |
| Legacy | Commercial and non-commercial reportable positions, with nonreportable figures | 6dca-aqww / jun7-fc8e |

Expose long, short, net and total open interest separately. Compare only same-market/same-variant observations with stable CFTC identifiers. Store position date, release date if provided, retrieval time and revision handling independently. This is periodic positioning data.

**COT implementation change.** CFTC announced plans for Wednesday and Friday publications by the end of 2026, with Monday and Wednesday position dates respectively and 3:30 p.m. Eastern releases. Rollout was not confirmed by a live release probe here. The current Worker hard-codes frequency “weekly” and some UI copy assumes weekly changes. Derive “change since previous report” from observed consecutive reports, calculate a separate fixed seven-day comparison only when requested, and keep position date, publisher release timestamp and retrieval time distinct. Test transition weeks, holidays, late releases, stale state and requests completed out of order. [CFTC announcement](https://www.cftc.gov/PressRoom/PressReleases/9316-26) · [CFTC release schedule](https://www.cftc.gov/MarketReports/CommitmentsofTraders/ReleaseSchedule/index.htm)

## Build and verify the COT flow

1. Extend cloudflare/src/cot-contracts.mjs, cloudflare/src/economic-calendar-extended.mjs and the existing /api/v1/cot handler in cloudflare/src/index.js. Keep report + variant + market identity in queries and cache namespaces. Expose cadence as derived or unconfirmed, and preserve omitted publisher timestamps as null.
2. Update assets/cot-page.js, assets/futures-intelligence.js and assets/volume-open-interest.js for /research/positioning/, /futures-intelligence/ and /volume-open-interest/. Preserve the existing stale-request ordering guard on the Desk. Render selected report type, market, position date, publication where known, trader category, longs/shorts/net, OI and previous-report delta.
3. Test futures-only vs combined and each TFF/Disaggregated/Legacy mapping, holiday/revision, two consecutive reports in one week, older report arriving after newer selection, empty dataset and expired cache. On-site date and provenance must match the active response. The official publisher release schedule is the authority for activation of a cadence change.

## Limitations and verification status

The announced cadence change needs live confirmation. Research baseline is 28 November 2026 (IST).

## Related documents

[Traditional futures data](08-traditional-futures-data.md) · [Macro economic data](10-macro-economic-data.md) · [Testing and acceptance](22-testing-and-acceptance.md)
