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

## Limitations and verification status

The announced cadence change needs live confirmation. Research baseline is 28 November 2026 (IST).

## Related documents

[Traditional futures data](08-traditional-futures-data.md) · [Macro economic data](10-macro-economic-data.md) · [Testing and acceptance](22-testing-and-acceptance.md)
