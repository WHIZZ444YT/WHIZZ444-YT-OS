\set ON_ERROR_STOP on
begin;
create role anon;
create role authenticated;
create role service_role bypassrls;
create schema auth;
create table auth.users (id uuid primary key, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable
as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to authenticated;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean);
create table storage.objects (bucket_id text, name text);
alter table storage.objects enable row level security;
grant usage on schema storage to authenticated;
grant select, insert, update, delete on storage.objects to authenticated;
create function storage.foldername(text) returns text[] language sql immutable
as $$ select string_to_array($1, '/') $$;

\if :{?upgrade_fixture}
\else
\set upgrade_fixture off
\endif

\ir ../supabase/migrations/20261108072919_finance_intelligence_os_initial_schema.sql
\ir ../supabase/migrations/20261108073059_create_profile_on_auth_signup.sql
\ir ../supabase/migrations/20261108073153_seed_legacy_unverified_contract_specs.sql
\ir ../supabase/migrations/20261108092458_restrict_profile_trigger_function_execution.sql
\ir ../supabase/migrations/20261108094155_add_missing_foreign_key_indexes.sql
\ir ../supabase/migrations/20261108134935_add_economic_observations_and_ingestion_runs.sql
\ir ../supabase/migrations/20261108140821_deny_browser_access_to_ingestion_runs.sql
\ir ../supabase/migrations/20261108144106_add_lesson_progress_data.sql
\ir ../supabase/migrations/20261108151112_add_strategy_backtest_runs_and_trades.sql
\ir ../supabase/migrations/20261108161355_add_cloud_workspace_notes_and_alert_events.sql
\ir ../supabase/migrations/20261108162550_add_idempotent_legacy_trade_import.sql
\ir ../supabase/migrations/20261108163000_add_workspace_composite_fk_indexes.sql
\ir ../supabase/migrations/20261119125044_add_cot_report_observations.sql
\ir ../supabase/migrations/20261119125110_complete_private_workspace_records.sql
\ir ../supabase/migrations/20261120110000_add_futures_market_observations.sql
\ir ../supabase/migrations/20261126120000_preserve_economic_observation_revisions.sql
\ir ../supabase/migrations/20261126130000_gate_direct_fred_reads.sql
\ir ../supabase/migrations/20261127120000_require_futures_display_expiry.sql
\ir ../supabase/migrations/20261129123000_index_journal_trade_source_backtest.sql

create function public.fixture_assert(ok boolean, label text) returns void language plpgsql
as $$ begin if ok is distinct from true then raise exception '%', label; end if; end $$;

\if :upgrade_fixture
insert into auth.users(id, raw_user_meta_data)
values ('73000000-0000-4000-8000-000000000001', '{"display_name":"Existing owner"}');
insert into public.journal_trades(user_id, market_id, side)
values ('73000000-0000-4000-8000-000000000001', 'nq', 'long');
create temporary table pre_upgrade_trades as
  select * from public.journal_trades;
savepoint before_learning_sync;
\ir ../supabase/migrations/20261204120000_add_private_learning_sync.sql
select public.fixture_assert(to_regclass('public.learning_records') is not null,
  'learning schema applies before rollback');
rollback to savepoint before_learning_sync;
select public.fixture_assert(
  to_regclass('public.learning_records') is null
  and to_regclass('public.learning_mutations') is null,
  'rolling back the learning migration removes both new tables');
\endif

\ir ../supabase/migrations/20261204120000_add_private_learning_sync.sql
\if :upgrade_fixture
select public.fixture_assert(
  (select jsonb_agg(to_jsonb(trade) order by id) from public.journal_trades as trade)
  = (select jsonb_agg(to_jsonb(trade) order by id) from pre_upgrade_trades as trade),
  'learning migration preserves the full pre-existing journal row');
select public.fixture_assert(
  (select display_name = 'Existing owner' from public.profiles
   where id = '73000000-0000-4000-8000-000000000001'),
  'learning migration preserves the signup profile');
delete from auth.users where id = '73000000-0000-4000-8000-000000000001';
\endif

select public.fixture_assert(exists (
  select 1
  from pg_index
  where indexrelid = 'public.journal_trades_source_backtest_owner_idx'::regclass
    and indrelid = 'public.journal_trades'::regclass
    and indisvalid
    and pg_get_indexdef(indexrelid, 1, false) = 'source_backtest_id'
    and pg_get_indexdef(indexrelid, 2, false) = 'user_id'
), 'journal trades source backtest foreign key index');

set local role service_role;
insert into public.economic_observations
  (provider,dataset_id,series_id,series_name,frequency,observation_date,value,retrieved_at,source_url,raw_payload)
values ('fixture','macro','series','Fixture','daily','2026-11-01',10,'2026-11-02T00:00:00Z','https://provider.example','{"private":true}');
update public.economic_observations set retrieved_at='2026-11-03T00:00:00Z' where provider='fixture';
update public.economic_observations set retrieved_at='2026-11-04T00:00:00Z',value=12 where provider='fixture';
with affected as (
  insert into public.economic_observations
    (provider,dataset_id,series_id,series_name,frequency,observation_date,value,retrieved_at,source_url)
  values ('fixture','macro','series','Fixture','daily','2026-11-01',10,'2026-11-03T00:00:00Z','https://provider.example')
  on conflict (provider,dataset_id,series_id,frequency,observation_date) do update
    set value=excluded.value,retrieved_at=excluded.retrieved_at
  returning id
)
select public.fixture_assert((select count(*)=0 from affected),'stale upsert returned affected rows');

with affected as (
  insert into public.economic_observations
    (provider,dataset_id,series_id,series_name,frequency,observation_date,value,retrieved_at,source_url)
  values
    ('fixture','macro','series','Fixture','daily','2026-11-01',10,'2026-11-03T00:00:00Z','https://provider.example'),
    ('fixture-mixed','macro','series','Fixture','daily','2026-11-02',20,'2026-11-03T00:00:00Z','https://provider.example')
  on conflict (provider,dataset_id,series_id,frequency,observation_date) do update
    set value=excluded.value,retrieved_at=excluded.retrieved_at
  returning id
)
select public.fixture_assert((select count(*)=1 from affected),'mixed upsert did not return exactly one affected row');
update public.economic_observations set retrieved_at='2026-11-04T00:00:00Z',value=12 where provider='fixture';
select public.fixture_assert((select count(*)=1 and min(value)=10 from public.economic_observation_revisions),'revision history');
select public.fixture_assert((select value=12 from public.economic_observations where provider='fixture'),'late retry overwrote latest');
reset role;

insert into public.futures_market_data_entitlements (
  provider_id, venue, instrument_root, delay_class, public_display_status,
  rights_reference, reviewed_at, reviewed_by, is_active, valid_until
) values ('fixture','CME','NQ','end-of-day','public-display-approved','fixture-review',now(),'fixture-owner',true,now()+interval '1 hour');
insert into public.futures_market_observations (
  provider_id, venue, instrument_root, contract_month, exchange_instrument_id,
  observation_type, interval_code, observed_at, data_as_of, volume, volume_unit,
  source_url, source_record_id, delay_class
) values ('fixture','CME','NQ','202612','fixture-nq','daily_volume','1d',now(),now(),24,'contracts',
 'https://provider.example','fixture-observation','end-of-day');
set local role anon;
select public.fixture_assert((select count(*)=1 from public.futures_market_observations),'approved observation hidden');
reset role;
update public.futures_market_data_entitlements set valid_until=null where provider_id='fixture';
set local role anon;
select public.fixture_assert((select count(*)=0 from public.futures_market_observations),'undated entitlement exposed data');
reset role;
update public.futures_market_data_entitlements set valid_until=now() where provider_id='fixture';
set local role anon;
select public.fixture_assert((select count(*)=0 from public.futures_market_observations),'expired entitlement exposed data');
reset role;
update public.futures_market_data_entitlements set valid_until=now()+interval '1 hour', is_active=false where provider_id='fixture';
set local role anon;
select public.fixture_assert((select count(*)=0 from public.futures_market_observations),'revoked observation visible');
reset role;

insert into auth.users values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002');
select public.fixture_assert(exists (
  select 1 from storage.buckets where id='journal-attachments' and not public
), 'journal attachment bucket is private');
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000001';
insert into public.watchlists (id,user_id,name)
values ('00000000-0000-4000-8000-000000000099',auth.uid(),'Cascade fixture');
insert into public.watchlist_items (watchlist_id,user_id,market_id)
values ('00000000-0000-4000-8000-000000000099',auth.uid(),'ESH7');
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000002';
delete from public.watchlists where id='00000000-0000-4000-8000-000000000099';
select public.fixture_assert(not exists(select from public.watchlist_items),'other owner cannot read watchlist items');
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000001';
delete from public.watchlists where id='00000000-0000-4000-8000-000000000099' and updated_at='2000-01-01';
select public.fixture_assert((select count(*)=1 from public.watchlist_items),'stale and cross-owner deletes preserve items');
delete from public.watchlists where id='00000000-0000-4000-8000-000000000099';
select public.fixture_assert(not exists(select from public.watchlist_items),'owner list deletion cascades to items');
insert into storage.objects (bucket_id, name)
values ('journal-attachments', '00000000-0000-4000-8000-000000000001/fixture.txt');
select public.fixture_assert((select count(*)=1 from storage.objects),
  'attachment owner can read their fixture object');
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000002';
select public.fixture_assert((select count(*)=0 from storage.objects),
  'another authenticated owner sees no fixture objects');
reset role;

insert into public.journal_trades(user_id,market_id,side) values
 ('00000000-0000-4000-8000-000000000001','nq','long'),('00000000-0000-4000-8000-000000000002','es','short');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000001';
select public.fixture_assert((select array_agg(market_id)=array['nq'] from public.journal_trades),'cross-account data visible');
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000002';
select public.fixture_assert((select array_agg(market_id)=array['es'] from public.journal_trades),'second account isolation');
select public.fixture_assert(not has_table_privilege(current_user,'public.ingestion_runs','SELECT'),'ingestion audit exposed');
select public.fixture_assert(not has_table_privilege(current_user,'public.economic_observation_revisions','SELECT'),'revision archive exposed');
select public.fixture_assert(not has_column_privilege(current_user,'public.economic_observations','raw_payload','SELECT'),'raw payload exposed');
reset role;
insert into public.economic_observations
  (provider,dataset_id,series_id,series_name,frequency,observation_date,value,source_url)
values ('fred','fred:series_observations','DFF','Fixture','daily','2026-11-01',1,'https://fred.stlouisfed.org/');
set local role anon;
select public.fixture_assert((select count(provider)=0 from public.economic_observations where provider='fred'),'direct FRED reads bypass approval');
select public.fixture_assert((select value=12 from public.economic_observations where provider='fixture'),'public normalized reads lost');
reset role;
select public.fixture_assert(exists (
  select 1 from pg_constraint
  where conrelid='public.learning_mutations'::regclass
    and confrelid='public.learning_records'::regclass
    and contype='f' and convalidated and confdeltype='c'
    and conkey = array[
      (select attnum from pg_attribute where attrelid=conrelid and attname='user_id'),
      (select attnum from pg_attribute where attrelid=conrelid and attname='record_id')]
    and confkey = array[
      (select attnum from pg_attribute where attrelid=confrelid and attname='user_id'),
      (select attnum from pg_attribute where attrelid=confrelid and attname='id')]
), 'learning mutation references the record under the same owner and cascades on deletion');

\ir learning_cloud_contracts.sql

rollback;
