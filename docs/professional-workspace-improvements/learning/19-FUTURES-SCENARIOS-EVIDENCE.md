# Futures market scenarios

Open **ICT Academy → Practice → Open futures market scenarios** for the four synthetic NQ, ES, GC, and CL cases. NQ covers London liquidity sweeps and structure shifts. ES covers New York bullish displacement and a gap retest. GC covers bearish displacement and a failed setup. CL covers a fictional macro event and a high-volatility no-trade decision.

The chart and accessible table show only closed candles through the current stage. Each decision saves the immutable scenario version, stage, last visible candle, selected observation, and rationale before the next stage opens. The first two stages contain no later evidence. The last decision opens the debrief and the learning outcome form.

The debrief grades exact rubric matches, including valid wait and no-trade decisions. Skipping persists the attempt at its current boundary and displays no score or later outcome. Reload resumes the latest committed stage, with older attempts available in a paged history. This uses the existing owner-scoped device record adapter.

Verification covers all four case flows, the delayed debrief, failed writes, retry, skip, reload, and account isolation using synthetic browser fixtures. No live market feed, account synchronization, or trade execution is involved. Rollback uses a scoped revert while retaining device records and existing exercise links.
