# 21 · Trading journal and review workspace

## 1. Document metadata

| Field | Value |
|---|---|
| Repository and baseline | WHIZZ444YT/WHIZZ444-YT-OS · main · `3d21118dd3fa95e82b99d7d40d8d812443813a80` |
| Phase / version / priority | 6 / 1.0 / planned feature |
| Direct prerequisites | 20 |
| Product surface | /account/ → Journal |
| Deliverable | Add reviewed setup, process evidence and filters to the trade detail; route edits through the existing account save flow. |

## 2. Autonomous agent role

Own trading journal and review workspace as the product and integration engineer for Finance Intelligence OS.

## 3. Task objective

Add reviewed setup, process evidence and filters to the trade detail; route edits through the existing account save flow. Deliver the observable result through /account/ → Journal.

## 4. Existing repository analysis

saveTrade, exportRows, importLocal and attachment handling are owned by the existing account workspace. Primary source: `assets/account.js`. The website uses Python generation, static HTML and progressive JavaScript. Review the current default branch before editing generated surfaces.

## 5. Reference HTML extraction

saveAssignment() and analytics() illustrate entry and review. Trade records need account ownership, instrument identity, costs and currency. Reference symbols: `saveAssignment()`, `analytics()`. These interaction requirements stand independently of the original reference file.

## 6. Exact feature requirements

Improve the existing cloud Trading Journal.

Do not create a second incompatible trade database.

### Trade recording fields

- Date and time.
- Instrument.
- Contract identity.
- Contract month.
- Session.
- Trade direction.
- ICT model.
- Higher-timeframe bias.
- Liquidity target.
- Entry price.
- Stop price.
- Target price.
- Exit price.
- Position size.
- Planned risk.
- Fees.
- Slippage.
- Realized P&L where known.
- Realized R-multiple where calculable.
- Setup screenshot.
- Entry reasoning.
- Exit reasoning.
- Invalidation.
- Rule adherence.
- Emotional observations.
- Mistakes.
- Post-trade review.
- Related lesson.
- Related playbook.
- Simulated or actual classification.

### Journal views

- Trade table.
- Calendar.
- Performance overview.
- Individual trade detail.
- Weekly review.
- Monthly review.
- Model-specific review.
- Session-specific review.
- Instrument-specific review.
- Mistake analysis.

### Performance metrics

- Win rate.
- Average win.
- Average loss.
- Profit factor.
- Expectancy.
- Net P&L.
- Drawdown.
- Average R.
- Rule adherence rate.

Define denominators, missing-data handling and financial calculation rules.

Do not display simulated trading performance as broker-verified results.



## 7. Target UI/UX

| Context | Reading and interaction order |
|---|---|
| Desktop | Trade filters → trade list → review detail → evidence. Keep the selected detail adjacent to its controlling list when space permits. |
| Mobile | Stack the same sequence in document order. Put the back action and context before the detail. Reflow controls at 320px and preserve selection across rotation. |

Render one primary action for the current task. Use labeled icons beside compact controls, 16px body text, 16–24px card padding and 8px control spacing. Reuse --os-bg, --os-text, --os-muted and --os-focus; express errors and progress with text plus color. Maintain visible keyboard focus, reduced-motion behavior and a recoverable error state.

## 8. Route mapping

Entry and destination: **/account/ → Journal**. An arrow marked proposed identifies a new destination. Existing aliases, fragments, query dispatch and canonical tags follow the current manifest. Resolve catalog placeholders to existing IDs before linking. Add navigation at the closest owning section. For private information, guard reads with the active session even when the HTML shell is public.

## 9. Source file mapping

- `assets/account.js` — primary inspection and integration point.
- `assets/ict-practice-state.mjs` — related implementation or contract to preserve.
- `tests/database_contracts.sql` — related implementation or contract to preserve.


## 10. Frontend implementation specification

Add reviewed setup, process evidence and filters to the trade detail; route edits through the existing account save flow. Derive displayed state from the underlying record or request. Announce asynchronous completion in a status region. Render user input as text. Keep descriptive anchors usable when enhancement fails. For data or verification phases, implement only the status and recovery surfaces required by this contract.

## 11. Backend implementation specification

Use the local adapter for newly introduced learning record types until phase 23 connects cloud synchronization. Preserve existing authenticated paths for progress and account records. Never send drafts through the public Worker.

## 12. Database specification

No new database migration belongs to this task. Preserve historical migrations and owner controls. New learning-domain data works locally before the shared cloud rollout. Existing supported account and progress fields continue through their current APIs.

## 13. Data and state contracts

Reuse journal_trades identity and revision predicate; carry an optional practice reference without including simulated activity in real performance.

Use a versioned record adapter with get/list/save/remove operations, owner scope (guest device or authenticated user UUID), record UUID, schemaVersion=1, revision starting at 1, opId, UTC updatedAt and optional tombstone. New collections start empty. IndexedDB transactions commit the record plus pending mutation together. Reuse the same opId on retry. A stale revision returns conflict and retains both values for review. Never auto-import guest records into an account. Keep guest drafts device-local until an explicit reviewed import. Under the local-only adapter show “Saved on this device”; show “Synced” only after server acknowledgement. Scope all reads and queues to the active principal, clear private in-memory data on logout and prevent late requests from painting the next session. Retain the legacy progress and replay adapters and keys.

For each currency and actual/simulated/hypothetical cohort separately, use closed trades with known net results. Compute signed price change in integer ticks × tick value × quantity through the existing engine. Deduct known fees and modeled slippage once, respecting whether fill prices already include slippage. Unknown fees or missing contract terms leave net unknown; display excluded count. Win rate = positive net trades / eligible closed trades including breakevens. Average win/loss = mean of the positive/negative subsets. Profit factor = sum of gains / absolute sum of losses, unavailable with zero losses. Expectancy = mean eligible net. Net P&L = sum eligible net. Drawdown = maximum peak-to-trough decline of cumulative net ordered by close time then ID, starting at zero. R = net / strictly positive planned monetary risk; average only valid R values. Rule adherence = true / explicitly evaluated true or false. Keep nulls distinct from zero and label currency, sample and window. With net outcomes +100, −50 and 0, win rate is 1/3, net +50, profit factor 2 and drawdown 50.

## 14. Integration instructions

Start from /account/ → Journal. saveTrade, exportRows, importLocal and attachment handling are owned by the existing account workspace. Verify prerequisites 20 from merged behavior on the base branch. Use the verified source owners above and leave unrelated feature contracts to their assigned phase.

## 15. Step-by-step implementation

1. Check out the latest default branch, record its SHA and reproduce the current journey at the entry point. Capture IDs, URLs, visible actions and existing saved state.
2. Inspect `assets/account.js`, `assets/ict-practice-state.mjs`, `tests/database_contracts.sql`. Confirm applicable dependencies and branch from the verified base.
3. Establish the contract in section 13 and write a focused regression for this condition: Account owner edits a trade with stale revision and receives conflict feedback. Imports repeated twice do not duplicate trades.
4. Add reviewed setup, process evidence and filters to the trade detail; route edits through the existing account save flow.
5. Integrate the actual data path, navigation, responsive layout and failure recovery. Exercise keyboard, narrow viewport and reload.
6. Run section 18 and compare preservation baselines. Repair regressions, update the relevant documentation and submit one focused PR.

## 16. Security and privacy

Scope persisted drafts to their principal. Validate decoded data before use, sanitize exports and never include private content in public indexes, logs or shared caches. Use disposable fixtures for testing.

## 17. Performance

Load detail and history on selection; page long histories and debounce draft writes while flushing before navigation. Avoid duplicate fetches and remove listeners or timers when leaving a view. Disclose field-measurement gaps separately from laboratory evidence.

## 18. Testing commands

From the repository root on the CI Linux runtime:

```sh
npm ci
python3 scripts/build_site.py
python3 -m unittest discover -s tests -v
node --test tests/*.mjs
python3 scripts/validate.py
python3 scripts/audit_internal_links.py
```




Against disposable PostgreSQL 17 with the repository CI fixture, run `psql -v ON_ERROR_STOP=1 -h localhost -U postgres -d postgres -f tests/database_contracts.sql`.

## 19. Acceptance criteria

See the [implementation evidence](21-TRADING-JOURNAL-EVIDENCE.md) for the requirement map, compatibility notes and hosted acceptance items.

- Account owner edits a trade with stale revision and receives conflict feedback. Imports repeated twice do not duplicate trades.
- From /account/ → Journal, exercise every requirement in section 6. Record one expected and observed result per requirement, including missing input or unavailable data.
- Verify a 320px phone viewport and a desktop viewport, keyboard-only interaction, reload and back navigation. Capture the applicable evidence with route and commit.
- The phase passes when its specific checks and applicable CI jobs pass and the preservation comparison has no unexplained differences.

## 20. Preservation requirements

Preserve stable concept, playbook, exercise and tutorial IDs; exact video URLs, timestamps, source attribution and deep links; versioned progress, journal, notes and watchlists; existing trade/risk calculations and public provider behavior. Compare both cutover modes where a route is affected. saveTrade, exportRows, importLocal and attachment handling are owned by the existing account workspace.

## 21. Rollback and recovery

Revert the scoped application commit or restore its previous static artifact. Preserve persisted records and legacy readers; retain backups and pending writes. Disable any incompatible new writer, restore access through the prior reader and test the entry point before re-enabling writes. For database changes, retain owner protections and use additive forward repair.

## 22. Completion report

Return base and head SHA, changed paths, entry point, before/after behavior, test commands and exit codes, evidence, preservation differences, unresolved limitations, rollback action and PR URL. Mark untested environments explicitly.

## 23. Embedded autonomous execution prompt

> Work as the implementation owner for WHIZZ444YT/WHIZZ444-YT-OS, task 21, Trading journal and review workspace. Read this supplied document in full. Check the latest default branch and dependencies 20. Inspect assets/account.js assets/ict-practice-state.mjs tests/database_contracts.sql, reuse existing behavior and create a dedicated branch. Add reviewed setup, process evidence and filters to the trade detail; route edits through the existing account save flow. Implement sections 6–17, including accessible layouts, persistence, offline and error behavior where specified. Verify from /account/ → Journal. Required regression: Account owner edits a trade with stale revision and receives conflict feedback. Imports repeated twice do not duplicate trades. Preserve educational material, routes, financial calculations and private records. Run the specified tests, resolve defects, audit the diff, update documentation and report evidence. Commit, push and open one focused PR against the default branch for manual merge. Use a closing keyword only for a matching issue fully resolved. If a prerequisite blocks verified behavior, record the specific gap. Deliver working behavior and truthful status for every action.
