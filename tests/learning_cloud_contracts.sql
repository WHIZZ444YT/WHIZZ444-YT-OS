-- Disposable Academy fixtures exercise the API as separate owner sessions.
insert into auth.users(id) values
  ('72000000-0000-4000-8000-000000000001'),('72000000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claim.sub','72000000-0000-4000-8000-000000000001',true);
do $fixture$
declare
  record_key constant uuid := '72000000-0000-4000-8000-000000000010';
  attempt constant uuid := '72000000-0000-4000-8000-000000000011';
  first_op constant uuid := '72000000-0000-4000-8000-000000000020';
  second_op constant uuid := '72000000-0000-4000-8000-000000000021';
  stale_op constant uuid := '72000000-0000-4000-8000-000000000022';
  before jsonb := '{"title":"Original","body":"Disposable note","tags":[]}';
  edited jsonb := '{"title":"Cloud edit","body":"Disposable note","tags":[]}';
  answer jsonb := '{"items":[],"review":[],"submittedAt":"2026-12-04T10:00:00Z","version":"fixture"}';
  ack jsonb;
  stale jsonb;
begin
  ack := public.apply_learning_mutation(record_key,first_op,0,'learning-note',1,before,false);
  perform public.fixture_assert(ack->>'revision'='1','owner create succeeds');
  perform public.fixture_assert(public.apply_learning_mutation(record_key,second_op,1,'learning-note',1,edited,false)->>'revision'='2','owner update succeeds');
  stale := public.apply_learning_mutation(record_key,stale_op,1,'learning-note',1,before,false);
  perform public.fixture_assert(stale->>'status'='conflict' and stale #>> '{record,payload,value,title}'='Cloud edit','stale write cannot overwrite cloud');
  perform public.fixture_assert(public.apply_learning_mutation(record_key,first_op,0,'learning-note',1,before,false)=ack,'replay returns original acknowledgement');
  perform public.fixture_assert((select count(*)=2 from public.learning_mutations),'replay and conflict create no duplicate receipt');
  begin
    perform public.apply_learning_mutation(record_key,first_op,0,'learning-note',1,edited,false);
    raise exception 'Modified operation replay succeeded';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.apply_learning_mutation(record_key,stale_op,2,'learning-note',1,edited||'{"nested":{"refreshToken":"fixture"}}'::jsonb,false);
    raise exception 'Secret field was accepted';
  exception when invalid_parameter_value then null;
  end;
  perform public.apply_learning_mutation(attempt,stale_op,0,'assessment-attempt',1,answer,false);
  begin
    perform public.apply_learning_mutation(attempt,gen_random_uuid(),1,'assessment-attempt',1,answer||'{"changed":true}'::jsonb,false);
    raise exception 'Graded attempt was overwritten';
  exception when invalid_parameter_value then null;
  end;
  perform public.fixture_assert(public.apply_learning_mutation(record_key,gen_random_uuid(),2,'learning-note',1,null,true)->>'revision'='3','owner can tombstone');
  perform public.fixture_assert((select deleted_at is not null and payload->'value'='{}'::jsonb from public.learning_records where id=record_key),'owner deletion preserves tombstone only');
  begin
    update public.learning_records set revision=70 where id=record_key;
    raise exception 'Direct table update was accepted';
  exception when insufficient_privilege then null;
  end;
end;
$fixture$;

select set_config('request.jwt.claim.sub','72000000-0000-4000-8000-000000000002',true);
select public.fixture_assert((select count(*)=0 from public.learning_records),'other principal sees zero records');
select public.fixture_assert((select count(*)=0 from public.learning_mutations),'other principal sees zero receipts');
select public.fixture_assert(
  public.apply_learning_mutation('72000000-0000-4000-8000-000000000010',gen_random_uuid(),2,'learning-note',1,'{"title":"Other owner","body":"","tags":[]}',false)
       = '{"status":"conflict","record":null}'::jsonb,'other user cannot learn record_key state via stale mutation');

select public.fixture_assert(
  public.apply_learning_mutation('72000000-0000-4000-8000-000000000012',
    '72000000-0000-4000-8000-000000000023', 0, 'learning-note', 1,
    '{"title":"Second owner note","body":"","tags":[]}', false)->>'revision' = '1',
  'second owner can create their own record');
select public.fixture_assert(
  (select count(*) = 1 from public.learning_records
   where payload #>> '{value,title}' = 'Second owner note'),
  'second owner can read their own record');

select set_config('request.jwt.claim.sub','',true);
do $fixture$
begin
  perform public.apply_learning_mutation(gen_random_uuid(),gen_random_uuid(),0,'learning-note',1,'{"title":"Expired","body":"","tags":[]}',false);
  raise exception 'Missing/expired principal was accepted';
exception when insufficient_privilege then null;
end;
$fixture$;
reset role;
select public.fixture_assert(not has_table_privilege('anon','public.learning_records','select'),'anonymous cannot read');
select public.fixture_assert(not has_function_privilege('anon','public.apply_learning_mutation(uuid,uuid,bigint,text,integer,jsonb,boolean)','execute'),'anonymous cannot mutate');
delete from auth.users where id='72000000-0000-4000-8000-000000000001';
select public.fixture_assert((select count(*)=1 and count(*) filter (
  where user_id='72000000-0000-4000-8000-000000000002')=1 from public.learning_records),
  'account erasure removes only the deleted owner records');
select public.fixture_assert((select count(*)=1 and count(*) filter (
  where user_id='72000000-0000-4000-8000-000000000002')=1 from public.learning_mutations),
  'account erasure removes only the deleted owner receipts');
