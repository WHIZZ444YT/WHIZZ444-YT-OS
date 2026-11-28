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

## Limitations and verification status

LICENSING REQUIRED applies to ungranted data. Verify exact contract product values. Research baseline is 28 November 2026 (IST).

## Related documents

[Crypto futures data](09-crypto-futures-data.md) · [COT positioning](11-cot-positioning.md) · [Security, licensing and compliance](19-security-licensing-compliance.md)
