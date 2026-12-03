# ICT Academy chart annotation and blind replay

From `/academy/practice/`, choose **Open chart annotation** or **Open replay exercise**. The chart view also opens from the briefs on the matching Academy and ICT Lab exercise routes. The original exercise links and storage keys remain available.

The bundled TradingView Lightweight Charts candlestick series receives the closed prefix of a synthetic NQ or ES teaching fixture. Its coordinate APIs place markings on a separate clipped SVG layer, so the drawings survive viewport changes without influencing the chart scale. A candle table and date-and-price drawing fields support keyboard entry and chart fallback. The export contains drawing anchors and the visible boundary.

Replay starts at four closed bars. Enter a decision and rationale before choosing Step or Play. Play waits for the selected interval, saves one decision and pauses again. Hiding the tab or navigating cancels the timer. The decision and next boundary are saved in one owner-scoped record transaction before the chart receives a new candle. A failed save keeps the previous boundary and retries with the same operation ID. A stale revision leaves the proposed operation in the adapter and requires reloading the saved attempt.

Drawings support undo, redo, clear, explicit save and debounced device persistence. Hidden tabs retain the current saved boundary. Historical market feeds and hosted synchronization are outside this feature.

Verify deterministic replays, failed writes, two tabs, instrument switching, zoom and pan, dataset anchors, export, account isolation, reload, phone width and the previous exercise links in both build modes. Roll back the scoped app change while retaining device records and the legacy readers.
