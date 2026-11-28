# Traditional futures data

Defines what exchange-traded futures fields the platform can present.

[Documentation index](README.md)

## Reference and constrained fields

| Requested instrument group | Free paths that can be designed now | Fields requiring a verified grant or unavailable |
|---|---|---|
| NQ/MNQ, ES/MES, YM, RTY | CME product reference, published trading hours/expiry references, TFF where the CFTC dataset maps to a relevant market, approved in-site widget for exact symbols | Raw live/delayed quotes and bid/ask; 1m/5m/15m/30m/1h/4h bars or native daily/weekly bars; daily contract volume, OI, settlement, depth, time and sales remain off without entitlement. |
| GC/MGC, SI, CL/MCL, NG | Product reference, applicable Disaggregated COT, public agency reference-price/energy reports, approved widgets. COT and public spot/energy observations have distinct semantics. | Same exchange controls, including repeated caching/distribution of preliminary or final settlements and historical bars. |
| CME BTC/MBT | CME reference and CFTC data where mapped | Crypto exchange spot or perpetual feeds cannot populate CME BTC/MBT prices or metrics. |
| BTC/ETH/BNB/SOL perpetuals | Binance USDⓈ-M, Bybit linear, OKX SWAP as technical candidates. Check instrument lists and exact venue/product combinations before enabling. | Permission to proxy, redisplay, store or export limited by venue/data product and region. Liquidation feeds are often partial or aggregated; they cannot support market-wide totals. |

For full-size and micro contracts verify CFTC identifiers independently and display report scope. Never assign a full-size series to a micro root by symbol similarity. Continuous contracts require a disclosed roll rule and adjustment method; native month bars require exact expiry/root/month identity. Show settlement timestamp and status where an approved source exists. Widget delay must come from the widget/venue for that symbol. The project has no verified ₹0 path for a native, fully redistributable, real-time CME feed. [CME historical information policy](https://www.cmegroup.com/market-data/distributor/files/cme-group-data-licensing-policy-guidelines-historical-information-distribution.pdf) · [TradingView widget data FAQ](https://my.tradingview.com/widget-docs/faq/data/) · [CFTC methodology](https://www.cftc.gov/MarketReports/CommitmentsofTraders/ExplanatoryNotes/index.htm)



Use the [official CME product catalog](https://www.cmegroup.com/markets.html), [expiration calendar](https://www.cmegroup.com/tools-information/calendars/expiration-calendar.html) and [trading hours](https://www.cmegroup.com/trading-hours.html). Record each product’s native tick size, tick value and multiplier, contract/delivery months, last trade and holiday exceptions from its exact product specification. Keep contract records tied to the exchange/root/month. Numeric values for every named contract were not independently re-audited in the source report. Display delay as DELAYED DATA only where confirmed for that widget and symbol. Native raw quotes, settlement redistribution and restricted observations remain LICENSING REQUIRED.

## Build destinations and contract acceptance

1. Extend the existing generated contract catalog and Charts path through scripts/build_site.py and scripts/build_public_futures.py. Preserve root and exact listed contract identity. Do not infer last trade or delivery dates from a generic month rule. Resolve exact dates from the approved contract lifecycle source or show them as unavailable.
2. For each product record venue, root, quote unit, multiplier, outright minimum tick, USD tick value, listing cycle, exchange-local session and source effective date. Use the official CME product specifications and exchange calendar. The values below are review fixtures for common outright contracts, with USD tick values derived from published multipliers or units. Recheck current official specs before publishing; spreads and other variants can differ.
3. On /contract-specs/ show readable static facts with provenance; on /charts/ load permitted charts in place when selected; on /futures-intelligence/ show market context and COT only for matching market codes. On /volume-open-interest/ keep periodic CFTC totals separate from authorized daily contract data.
4. Test expired, missing and malformed entitlement, micro-to-full-size mismatches, invalid YYYYMM and incorrect time zone. The test must prove an empty state appears without routing visitors to a vendor.

| Root | Common outright tick | USD/tick |
|---|---:|---:|
| NQ / MNQ | 0.25 index points | 5.00 / 0.50 |
| ES / MES | 0.25 index points | 12.50 / 1.25 |
| YM | 1 index point | 5.00 |
| RTY | 0.10 index points | 5.00 |
| GC / MGC | 0.10 USD per troy ounce | 10.00 / 1.00 |
| CL / MCL | 0.01 USD per barrel | 10.00 / 1.00 |
| NG | 0.001 USD per MMBtu | 10.00 |
| SI | 0.005 USD per troy ounce | 25.00 |

Use America/Chicago for Globex product schedules where the exchange specifies it, preserving holiday overrides and showing selected user-local time separately. A futures product specification does not grant rights to redistribute its quotes, settlements or trade history.

Official checks: [CME equity-index specifications](https://www.cmegroup.com/articles/files/2023/cme-group-micro-e-mini-futures-and-options-webinar-slides.pdf) · [MNQ contract specifications](https://www.cmegroup.com/markets/equities/nasdaq/micro-e-mini-nasdaq-100.contractSpecs.html) · [CME metals guide](https://www.cmegroup.com/markets/metals/metals-product-guide) · [WTI contract specifications](https://www.cmegroup.com/markets/energy/wti-crude-oil-futures.contractSpecs.html).

## Limitations and verification status

LICENSING REQUIRED applies to ungranted data. Verify exact contract product values. Research baseline is 28 November 2026 (IST).

## Related documents

[Crypto futures data](09-crypto-futures-data.md) · [COT positioning](11-cot-positioning.md) · [Security, licensing and compliance](19-security-licensing-compliance.md)
