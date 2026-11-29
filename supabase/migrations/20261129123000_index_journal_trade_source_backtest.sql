-- Support referential actions on the source backtest without scanning journal trades.
create index if not exists journal_trades_source_backtest_owner_idx
  on public.journal_trades (source_backtest_id, user_id);
