# Crypto futures data

Scopes a read-only venue-specific perpetual data pilot.

[Documentation index](README.md)

## Venue capabilities and release gates

| Crypto field | Binance USDⓈ-M | Bybit V5 linear | OKX SWAP | Policy |
|---|---|---|---|---|
| Price, candles, volume | Ticker/klines/trades, documented public streams | Market tickers/kline, public streams | Market tickers/history candles, public or business channel as documented | Quote timestamp and units; aggregate 4h locally only if contiguous closed bars support it. |
| Mark/index and funding | Mark price and funding endpoints/streams | Tickers and funding history | Public mark/index and funding data | Preserve next funding time, interval, actual vs predicted funding and exact venue. |
| OI | Current/history endpoints | Market open interest | Public open interest and channels | Preserve contracts/base/quote units; do not combine until normalized. |
| Depth and trades | Depth/trade streams, REST snapshot | Public orderbook/trade topics | Public books/trades | Apply sequence checks and resync; cap visible levels. |
| Liquidations | Venue force-order stream subject to stream limitations | Venue liquidation topics | Verify supported public liquidation path and granularity | Label venue and observed events only. Scope and access can change. |
| History | Endpoint-specific rolling limits; public Vision files under separate terms | Endpoint and product-specific | Endpoint and region-specific | Never use undocumented historical promises; paginate with cursors and bounds. |

Public routes do not require trade credentials. Test both Worker region and intended India browser path for HTTP and WS, CORS, rate limits and geographical policy. Stop on restrictions. Host only the streams and symbols permitted by written terms; fall back to stale/disconnected state or optional user CSV when no venue qualifies. [Binance USDⓈ-M market data](https://developers.binance.com/docs/derivatives/usds-margined-futures/market-data/rest-api) · [Binance Vision terms](https://github.com/binance/binance-public-data/blob/master/TERMS_AND_CONDITIONS.md) · [Bybit public WS](https://bybit-exchange.github.io/docs/v5/ws/connect) · [OKX API and regional changes](https://www.okx.com/docs-v5/log_en/)



For market data use vendor-documented public REST and stream interfaces only. Start with BTC and ETH, then add symbols if contract metadata, rights and test evidence are adequate. Use [Binance USDⓈ-M WebSocket docs](https://developers.binance.com/docs/derivatives/usds-margined-futures/websocket-market-streams), [Bybit market API](https://bybit-exchange.github.io/docs/v5/market/tickers) and [OKX API guide](https://www.okx.com/docs-v5/en/). Endpoint weights, historical windows, public redistribution and India/browser plus Worker egress reachability remain UNVERIFIED — requires confirmation for the selected interface. Never substitute exchange perpetual data into CME BTC/MBT.

## Limitations and verification status

Public technical routes do not establish display rights. India and Worker connectivity are unverified. Research baseline is 28 November 2026 (IST).

## Related documents

[Traditional futures data](08-traditional-futures-data.md) · [API provider selection matrix](16-api-provider-selection-matrix.md) · [Security, licensing and compliance](19-security-licensing-compliance.md)
