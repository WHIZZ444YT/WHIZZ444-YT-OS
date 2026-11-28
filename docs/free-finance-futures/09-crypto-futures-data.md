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

## Build one approved read-only venue

Create cloudflare/src/crypto-market-data.mjs and register proposed routes /api/v1/crypto/markets and /api/v1/crypto/candles in cloudflare/src/index.js only after exact venue rights are recorded. Add generated /markets/crypto/ using scripts/build_site.py and a proposed assets/crypto-markets.js. Put one venue plus BTC/ETH in a feature-gated pilot. No trading account, API trade key, orders, or personal account connection.

| Field | Binance USDⓈ-M REST / topic | Bybit V5 linear REST / topic | OKX SWAP REST / channel |
|---|---|---|---|
| Instruments | /fapi/v1/exchangeInfo | /v5/market/instruments-info | /api/v5/public/instruments |
| Candles | /fapi/v1/klines; <symbol>@kline_<interval> | /v5/market/kline; kline.<interval>.<symbol> | /api/v5/market/candles, /api/v5/market/history-candles; candle channel on documented service |
| Ticker | /fapi/v1/ticker/24hr | /v5/market/tickers; tickers.<symbol> | /api/v5/market/ticker; tickers |
| Mark / index / funding | /fapi/v1/premiumIndex, /fapi/v1/fundingRate; <symbol>@markPrice | /v5/market/tickers, /v5/market/funding/history; tickers.<symbol> | /api/v5/public/mark-price, /api/v5/market/index-tickers, /api/v5/public/funding-rate |
| OI | /fapi/v1/openInterest; /futures/data/openInterestHist | /v5/market/open-interest; ticker where supplied | /api/v5/public/open-interest; open-interest |
| Book / trades | /fapi/v1/depth, /fapi/v1/aggTrades; <symbol>@depth, <symbol>@aggTrade | /v5/market/orderbook, /v5/market/recent-trade; orderbook.<depth>.<symbol>, publicTrade.<symbol> | /api/v5/market/books, /api/v5/market/trades; books, trades |
| Liquidation | <symbol>@forceOrder where supported | allLiquidation.<symbol> where supported | Defer unless channel scope and access are verified |

Use the official current venue/region host and stream routing for each topic. Record per-endpoint weights/limits, query ranges, history and actual header behavior for the selected region as a release checklist. Until measured, mark them UNVERIFIED. Pagination uses bounded limits and dedupe by venue, instrument, interval and start time. Preserve funding interval, price currency, volume and OI units. Unknown values stay null.

Render venue selector, timestamp, candles and separately labeled funding/mark/index/OI/book in the existing site shell. Connect one permitted socket only while the panel is visible. Bootstrap with REST, then apply stream updates without double-counting; check book sequence, clear/resnapshot on gaps, cap render rate and reconnect with bounded jitter. On disconnect show last update and stale/disconnected state. Render fixtures for loss and recovery, and smoke the authorized India browser and Worker region before production enablement.

Implementation references: [Binance USDⓈ-M](https://developers.binance.com/docs/derivatives/usds-margined-futures/market-data/rest-api) · [Bybit WS kline](https://bybit-exchange.github.io/docs/v5/websocket/public/kline) · [Bybit funding](https://bybit-exchange.github.io/docs/v5/market/history-fund-rate) · [OKX API guide](https://my.okx.com/docs-v5/en/).

## Limitations and verification status

Public technical routes do not establish display rights. India and Worker connectivity are unverified. Research baseline is 28 November 2026 (IST).

## Related documents

[Traditional futures data](08-traditional-futures-data.md) · [API provider selection matrix](16-api-provider-selection-matrix.md) · [Security, licensing and compliance](19-security-licensing-compliance.md)
