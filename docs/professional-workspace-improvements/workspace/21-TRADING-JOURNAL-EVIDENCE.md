# Task 21 implementation and verification

The entry point is **Account → Trade journal**. Review filters and the paged trade ledger precede the detail form in the reading order. A selected trade has a private Account fragment that can be reloaded or revisited with browser Back. A stale edit remains in the form and offers an explicit reload of the current cloud record.

| Requirement | Implementation | Verification |
|---|---|---|
| Trade date, instrument, contract and month, session, direction, model, bias and liquidity target | Existing trade columns plus instrument symbol and contract month. Instrument filters can group multiple expiries. Open and close timestamps retain the existing IANA timezone conversion. UTC date filters use the close date, falling back to the open date. | Account browser fixture and UTC filter tests. |
| Entry, stop, target, exit, size, planned risk, fees, slippage, P&L and R | Existing fields and versioned review metadata. The detail shows computed results or “Unavailable.” Explicit slippage treatment distinguishes costs included in fills from modeled expenses. | Tests for long, short, off-tick and cost cases, confirmed zero fees, missing fees, and zero planned risk. |
| Chart evidence and reasoning | Owner-scoped chart uploads, entry and exit reasons, invalidation, emotions, mistake, adherence, plan and post-trade review. Stored links resolve to existing lesson and playbook routes. The optional practice reference is recorded as an ID. | Evidence payload assertion on a rejected stale update. Existing private storage and account policies remain in use. |
| Table, detail, calendar and weekly/monthly reviews | Paged account records, UTC calendar month and day selection, week and month presets, and explicit custom boundaries. Model, session, contract, currency and classification filters apply to the same sample. | Filter, week-boundary, date and viewport checks. |
| Performance and mistake analysis | Separate actual, simulated, hypothetical and unclassified cohorts per currency. Closed, excluded, open, valid-R and evaluated-adherence counts explain the denominators. Mistake analysis counts recorded labels in the selected sample. | Regression fixture uses +100, −50, 0 and an excluded unknown outcome. |
| Private persistence, retries and revisions | Cloud saves remain in `journal_trades`. Additional review data uses `evidence.journalReview` version 1. Pending edits are device drafts under the signed-in owner in the existing versioned IndexedDB adapter. An explicit restore action exposes drafts for review. Browser files must be reselected after a reload. | Browser fixture checks draft recovery, a stale cloud revision, owner predicates, and an import retry after the browser completion marker is removed. |

## Calculation and compatibility

New classified trades use signed price movement in integer ticks multiplied by tick value and quantity. Net subtracts known fees and modeled slippage once. Unknown terms or costs exclude a closed trade from net metrics. Zero is a known outcome and remains in the win-rate denominator. Legacy unclassified records remain readable with their recorded USD values, and imported backtest references are classified as hypothetical. Non-USD review amounts remain in the versioned evidence field and stay out of the USD columns.

The journal shows up to 1,000 recent account rows. The existing paged backup still exports the full account history and private attachments. Existing legacy import identities are preserved. A duplicate retry leaves the current cloud review intact.

## Release verification and rollback

Use the quality and database-contract workflows and the Account browser fixture. Live hosted sign-in, a second hosted principal, production chart storage and assistive-technology speech require hosted acceptance. Browser fixtures use disposable data. Entries are manually recorded.

Revert the scoped application changes to roll back the UI. Existing account rows, revision predicates, RLS policies, attachments and versioned review evidence remain in place. The prior reader can still read the existing cloud columns.
