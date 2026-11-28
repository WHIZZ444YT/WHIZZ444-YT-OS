# Open-source libraries

Compares chart and analytics tools for the existing stack.

[Documentation index](README.md)

## Libraries and internal analytics

| Calculation | Minimum inputs and guardrails |
|---|---|
| SMA, EMA, RSI, MACD, Bollinger Bands | Ordered closed closes, warm-up period, defined seed/source/parameter variants. |
| ATR, ADX, market structure, BOS/CHoCH, FVG, order blocks, liquidity sweeps and S/R | Complete OHLC, defined pivots/confirmation, reproducible rules and no lookahead. Distinguish ICT structure components from general technical indicators. |
| VWAP and volume statistics | Trade or explicitly suitable candle volume, defined session anchor/reset and DST. Label candle-based VWAP approximation. |
| Multi-timeframe and correlations | Contiguous licensed/user-supplied bars, common timestamps, session calendars, returns alignment, separate price benchmarks. |
| Position sizing, R:R, drawdown, expectancy and backtesting | Tick size/value, fees, slippage, fills, timestamps and equity; pin historical files and roll/adjustment rules, avoid survivorship/revision lookahead. Show missing fields before calculation. |

Use one native chart library per use case. Select [TradingView Lightweight Charts](https://github.com/tradingview/lightweight-charts) for candles with its NOTICE and TradingView creator/link attribution. [ECharts](https://github.com/apache/echarts) Apache-2.0, [Chart.js](https://github.com/chartjs/Chart.js) MIT and [Plotly.js](https://github.com/plotly/plotly.js) MIT are alternatives for macro/multiseries graphics. Prefer the existing chart where it works. Use native Intl for timezone display and native WebSocket; use existing parser/validation before introducing dependencies. Optional Papa Parse or an XML library requires license, current maintenance, Worker/browser, malformed-input and bundle review at pin time. No exact release-specific bundle size was measured. Budget a lazy chart chunk ≤100 KiB compressed and measure pinned output and mobile behavior before acceptance.

## Native chart implementation

Keep existing widget charts in scripts/build_public_futures.py and assets/public-charts.js. For native rendering use a lazy route module and first prototype Lightweight Charts with official attribution and pinned version. Accept only approved OHLCV or browser-private imported CSV. Date ordering, unique timestamps, finite OHLC, nonnegative volume where applicable, explicit series unit, and precision must be validated before drawing. Chart placement is /charts/ for markets and /macro/ for macro history. Implement chart empty, stale, market switch and resize states. Keyboard-operable timeframe and instrument controls must work without a chart gesture. Measure actual gzip size; use current package license and NOTICE before merging. Add deterministic fixtures for calculations before switching on RSI/EMA/ATR/FVG/BOS overlays. Show educational/sample or derived series labels explicitly.

## Limitations and verification status

Release-specific bundle size and browser behavior remain unmeasured. Research baseline is 28 November 2026 (IST).

## Related documents

[Website integration map](17-website-integration-map.md) · [Data architecture and caching](18-data-architecture-and-caching.md) · [Testing and acceptance](22-testing-and-acceptance.md)
