-- Private Academy records. Existing workspace tables keep their own contracts.
create table public.learning_records (
  user_id uuid not null references auth.users(id) on delete cascade,
  id uuid not null,
  kind text not null check (kind in ('note','reflection','checkpoint','assessment','assignment','practice','scenario','goal','bookmark','preference')),
  content_id text check (content_id ~ '^[a-zA-Z0-9:_-]{1,160}$'),
  schema_version integer not null default 1 check (schema_version > 0),
  revision bigint not null default 1 check (revision between 1 and 9007199254740991),
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 262144),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  last_op_id uuid not null,
  primary key (user_id,id)
);
create index learning_records_kind_idx on public.learning_records(user_id,kind,updated_at desc);
create index learning_records_content_idx on public.learning_records(user_id,content_id);
create index learning_records_cursor_idx on public.learning_records(user_id,updated_at,id);
create unique index learning_records_bookmark_idx on public.learning_records(user_id,content_id)
where kind='bookmark' and deleted_at is null;

create table public.learning_mutations (
  user_id uuid not null references auth.users(id) on delete cascade,
  op_id uuid not null,
  record_id uuid not null,
  result_revision bigint not null check (result_revision > 0),
  request_hash text not null check (request_hash ~ '^[a-f0-9]{64}$'),
  acknowledged_at timestamptz not null,
  primary key (user_id,op_id),
  foreign key (user_id,record_id) references public.learning_records(user_id,id) on delete cascade
);
create index learning_mutations_record_idx on public.learning_mutations(user_id,record_id);

alter table public.learning_records enable row level security;
alter table public.learning_mutations enable row level security;
create policy learning_records_owner_read on public.learning_records for select to authenticated using (user_id = (select auth.uid()));
create policy learning_mutations_owner_read on public.learning_mutations for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.learning_records,public.learning_mutations from public,anon,authenticated;
grant select on public.learning_records,public.learning_mutations to authenticated;

create function public.apply_learning_mutation(
  record_id uuid, operation_id uuid, expected_revision bigint, record_type text,
  record_schema integer, record_value jsonb, remove_record boolean
) returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare
  owner_id uuid := auth.uid();
  category text;
  target text;
  shape boolean;
  packet jsonb;
  request_digest text;
  stamp timestamptz;
  current_record public.learning_records%rowtype;
  receipt public.learning_mutations%rowtype;
begin
  if owner_id is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  if record_id is null or operation_id is null or expected_revision is null
     or expected_revision not between 0 and 9007199254740990 or remove_record is null
     or record_schema is distinct from 1 or record_type is null then
    raise exception 'Invalid learning operation' using errcode = '22023';
  end if;
  category := case record_type
    when 'learning-note' then 'note' when 'lesson-draft' then 'note'
    when 'learning-reflection' then 'reflection' when 'video-checkpoint' then 'checkpoint'
    when 'assessment-attempt' then 'assessment'
    when 'assignment-draft' then 'assignment' when 'assignment-submission' then 'assignment'
    when 'assignment-self-review' then 'assignment'
    when 'practice-attempt' then 'practice' when 'chart-practice' then 'practice'
    when 'scenario-attempt' then 'scenario' when 'strategy-learning-review' then 'scenario'
    when 'roadmap-goals' then 'goal' when 'library-resource' then 'bookmark'
    when 'personal-workspace' then 'preference' when 'model-study' then 'preference'
    when 'resume' then 'preference' when 'study-interval' then 'preference' end;
  if category is null then raise exception 'Unknown learning type' using errcode = '22023'; end if;
  if remove_record then
    if record_value is not null and record_value <> 'null'::jsonb then raise exception 'Deletion requires an empty payload' using errcode = '22023'; end if;
    record_value := '{}'::jsonb;
  else
    if jsonb_typeof(record_value) is distinct from 'object' or octet_length(record_value::text) > 260000 then
      raise exception 'Invalid or oversized learning payload' using errcode = '22023';
    end if;
    if exists (
      with recursive nodes(node) as (
        select record_value
        union all
        select children.value from nodes cross join lateral (
          select value from jsonb_each(case when jsonb_typeof(node)='object' then node else '{}'::jsonb end)
          union all
          select value from jsonb_array_elements(case when jsonb_typeof(node)='array' then node else '[]'::jsonb end)
        ) children
      )
      select 1 from nodes cross join lateral jsonb_object_keys(
        case when jsonb_typeof(node)='object' then node else '{}'::jsonb end
      ) as item(key)
      where item.key ~* '^(access[_-]?token|refresh[_-]?token|service[_-]?role([_-]?key)?|authorization|password|attachment[_-]?bytes)
    shape := case record_type
      when 'learning-note' then jsonb_typeof(record_value->'title')='string' and jsonb_typeof(record_value->'body')='string' and jsonb_typeof(record_value->'tags')='array'
      when 'lesson-draft' then jsonb_typeof(record_value->'lesson')='string' and jsonb_typeof(record_value->'version')='number'
        and jsonb_typeof(record_value->'note')='string' and jsonb_typeof(record_value->'assignment')='string'
      when 'learning-reflection' then jsonb_typeof(record_value->'studyDate')='string' and jsonb_typeof(record_value->'timeZone')='string'
      when 'video-checkpoint' then record_value ?& array['lesson','video','prompt','version'] and jsonb_typeof(record_value->'video')='string'
      when 'assessment-attempt' then jsonb_typeof(record_value->'items')='array' and jsonb_typeof(record_value->'review')='array'
        and jsonb_typeof(record_value->'submittedAt')='string' and record_value ? 'version'
      when 'assignment-draft' then jsonb_typeof(record_value->'body')='string' and jsonb_typeof(record_value->'anchors')='array'
      when 'assignment-submission' then jsonb_typeof(record_value->'submittedAt')='string' and jsonb_typeof(record_value->'criteria')='array'
        and jsonb_typeof(record_value->'rubricVersion')='string' and jsonb_typeof(record_value->'anchors')='array'
      when 'assignment-self-review' then jsonb_typeof(record_value->'selfRatings')='object' and jsonb_typeof(record_value->'rubricVersion')='string'
      when 'practice-attempt' then record_value->>'attemptId'=record_id::text and record_value ?& array['exerciseId','datasetVersion','rubricVersion']
        and record_value->>'status' in ('draft','submitted') and jsonb_typeof(record_value->'answers')='object'
      when 'chart-practice' then record_value->>'attemptId'=record_id::text and record_value ?& array['exercise','datasetVersion']
        and jsonb_typeof(record_value->'decisions')='array' and jsonb_typeof(record_value->'drawings')='array'
      when 'scenario-attempt' then record_value->>'attemptId'=record_id::text and record_value ?& array['scenarioId','scenarioVersion']
        and jsonb_typeof(record_value->'responses')='array'
      when 'strategy-learning-review' then record_value ?& array['attemptId','scenarioId','scenarioVersion','fingerprint']
        and jsonb_typeof(record_value->'notes')='string'
      when 'roadmap-goals' then jsonb_typeof(record_value->'daily')='number' and jsonb_typeof(record_value->'weekly')='number'
      when 'library-resource' then record_value->>'key' ~ '^[a-f0-9]{32}$'
        and replace(record_id::text,'-','') = record_value->>'key' and jsonb_typeof(record_value->'saved')='boolean'
        and jsonb_typeof(record_value->'openedAt') in ('null','string')
      when 'personal-workspace' then record_id='26a066fc-b60c-4189-8bec-cd8579ad5d9a'::uuid
        and jsonb_typeof(record_value->'order')='array' and jsonb_typeof(record_value->'hidden')='array'
        and jsonb_typeof(record_value->'pins')='array'
      when 'model-study' then jsonb_typeof(record_value->'key')='string' and jsonb_typeof(record_value->'revisions')='array'
      when 'resume' then record_id='6a19e001-e0fe-43b1-8604-978bbf36b1dd'::uuid and jsonb_typeof(record_value->'id')='string'
      when 'study-interval' then jsonb_typeof(record_value->'active')='boolean' and jsonb_typeof(record_value->'startedAt')='string'
        and jsonb_typeof(record_value->'endedAt')='string' end;
    if shape is distinct from true then raise exception 'Invalid learning record fields' using errcode = '22023'; end if;
    target := case record_type
      when 'learning-note' then record_value->>'context'
      when 'lesson-draft' then record_value->>'lesson'
      when 'learning-reflection' then record_value->>'relatedLesson'
      when 'video-checkpoint' then record_value->>'video'
      when 'assessment-attempt' then record_value->>'setId'
      when 'assignment-draft' then record_value->>'assignmentId'
      when 'assignment-submission' then record_value->>'assignmentId'
      when 'assignment-self-review' then record_value->>'assignmentId'
      when 'practice-attempt' then record_value->>'exerciseId'
      when 'chart-practice' then record_value->>'exercise'
      when 'scenario-attempt' then record_value->>'scenarioId'
      when 'strategy-learning-review' then record_value->>'scenarioId'
      when 'library-resource' then record_value->>'key'
      when 'model-study' then record_value->>'key'
      when 'resume' then record_value->>'id' end;
    target := nullif(target,'');
    if target is not null and target !~ '^[a-zA-Z0-9:_-]{1,160}$' then
      raise exception 'Invalid learning content ID' using errcode = '22023';
    end if;
  end if;
  packet := jsonb_build_object('type',record_type,'value',record_value);
  request_digest := encode(sha256(convert_to(jsonb_build_array(record_id,expected_revision,record_schema,remove_record,packet)::text,'UTF8')),'hex');

  -- Serialize only one principal's writes, including concurrent first inserts and duplicate operations.
  perform pg_advisory_xact_lock(hashtextextended(owner_id::text, 3812));
  select m.* into receipt from public.learning_mutations m where m.user_id=owner_id and m.op_id=operation_id;
  if found then
    if receipt.request_hash <> request_digest then raise exception 'Operation ID already used' using errcode='22023'; end if;
    return jsonb_build_object('status','saved','revision',receipt.result_revision,'updated_at',receipt.acknowledged_at);
  end if;
  select r.* into current_record from public.learning_records r where r.user_id=owner_id and r.id=record_id for update;
  if coalesce(current_record.revision,0) <> expected_revision then
    return jsonb_build_object('status','conflict','record',
      case when current_record.id is not null then to_jsonb(current_record) end);
  end if;
  if (remove_record and current_record.id is null) or
     (current_record.id is not null and current_record.payload->>'type' <> record_type) then
    raise exception 'Record type is immutable' using errcode='22023';
  end if;
  if not remove_record and current_record.id is not null and (
     current_record.deleted_at is not null or record_type in ('assessment-attempt','assignment-submission','assignment-self-review','study-interval')
     or (record_type='practice-attempt' and current_record.payload->'value'->>'status'='submitted')) then
    raise exception 'Saved submission cannot be edited' using errcode='22023';
  end if;
  select greatest(clock_timestamp(),max(r.updated_at)+interval '1 microsecond') into stamp
    from public.learning_records r where r.user_id=owner_id;
  insert into public.learning_records(user_id,id,kind,content_id,schema_version,revision,payload,updated_at,deleted_at,last_op_id)
  values(owner_id, record_id, category, case when remove_record then current_record.content_id else target end,
         record_schema, expected_revision+1, packet, stamp, case when remove_record then stamp end, operation_id)
  on conflict (user_id,id) do update set content_id=excluded.content_id, revision=excluded.revision,
    payload=excluded.payload, updated_at=excluded.updated_at, deleted_at=excluded.deleted_at, last_op_id=excluded.last_op_id;
  insert into public.learning_mutations(user_id,op_id,record_id,result_revision,request_hash,acknowledged_at)
  values(owner_id,operation_id,record_id,expected_revision+1,request_digest,stamp);
  return jsonb_build_object('status','saved','revision',expected_revision+1,'updated_at',stamp);
end;
$function$;
revoke all on function public.apply_learning_mutation(uuid,uuid,bigint,text,integer,jsonb,boolean) from public,anon,authenticated;
grant execute on function public.apply_learning_mutation(uuid,uuid,bigint,text,integer,jsonb,boolean) to authenticated;

    ) then raise exception 'Credential or attachment field is not permitted' using errcode = '22023'; end if;
    shape := case record_type
      when 'learning-note' then jsonb_typeof(record_value->'title')='string' and jsonb_typeof(record_value->'body')='string' and jsonb_typeof(record_value->'tags')='array'
      when 'lesson-draft' then jsonb_typeof(record_value->'lesson')='string' and jsonb_typeof(record_value->'version')='number'
        and jsonb_typeof(record_value->'note')='string' and jsonb_typeof(record_value->'assignment')='string'
      when 'learning-reflection' then jsonb_typeof(record_value->'studyDate')='string' and jsonb_typeof(record_value->'timeZone')='string'
      when 'video-checkpoint' then record_value ?& array['lesson','video','prompt','version'] and jsonb_typeof(record_value->'video')='string'
      when 'assessment-attempt' then jsonb_typeof(record_value->'items')='array' and jsonb_typeof(record_value->'review')='array'
        and jsonb_typeof(record_value->'submittedAt')='string' and record_value ? 'version'
      when 'assignment-draft' then jsonb_typeof(record_value->'body')='string' and jsonb_typeof(record_value->'anchors')='array'
      when 'assignment-submission' then jsonb_typeof(record_value->'submittedAt')='string' and jsonb_typeof(record_value->'criteria')='array'
        and jsonb_typeof(record_value->'rubricVersion')='string' and jsonb_typeof(record_value->'anchors')='array'
      when 'assignment-self-review' then jsonb_typeof(record_value->'selfRatings')='object' and jsonb_typeof(record_value->'rubricVersion')='string'
      when 'practice-attempt' then record_value->>'attemptId'=record_id::text and record_value ?& array['exerciseId','datasetVersion','rubricVersion']
        and record_value->>'status' in ('draft','submitted') and jsonb_typeof(record_value->'answers')='object'
      when 'chart-practice' then record_value->>'attemptId'=record_id::text and record_value ?& array['exercise','datasetVersion']
        and jsonb_typeof(record_value->'decisions')='array' and jsonb_typeof(record_value->'drawings')='array'
      when 'scenario-attempt' then record_value->>'attemptId'=record_id::text and record_value ?& array['scenarioId','scenarioVersion']
        and jsonb_typeof(record_value->'responses')='array'
      when 'strategy-learning-review' then record_value ?& array['attemptId','scenarioId','scenarioVersion','fingerprint']
        and jsonb_typeof(record_value->'notes')='string'
      when 'roadmap-goals' then jsonb_typeof(record_value->'daily')='number' and jsonb_typeof(record_value->'weekly')='number'
      when 'library-resource' then record_value->>'key' ~ '^[a-f0-9]{32}$'
        and replace(record_id::text,'-','') = record_value->>'key' and jsonb_typeof(record_value->'saved')='boolean'
        and jsonb_typeof(record_value->'openedAt') in ('null','string')
      when 'personal-workspace' then record_id='26a066fc-b60c-4189-8bec-cd8579ad5d9a'::uuid
        and jsonb_typeof(record_value->'order')='array' and jsonb_typeof(record_value->'hidden')='array'
        and jsonb_typeof(record_value->'pins')='array'
      when 'model-study' then jsonb_typeof(record_value->'key')='string' and jsonb_typeof(record_value->'revisions')='array'
      when 'resume' then record_id='6a19e001-e0fe-43b1-8604-978bbf36b1dd'::uuid and jsonb_typeof(record_value->'id')='string'
      when 'study-interval' then jsonb_typeof(record_value->'active')='boolean' and jsonb_typeof(record_value->'startedAt')='string'
        and jsonb_typeof(record_value->'endedAt')='string' end;
    if shape is distinct from true then raise exception 'Invalid learning record fields' using errcode = '22023'; end if;
    target := case record_type
      when 'learning-note' then record_value->>'context'
      when 'lesson-draft' then record_value->>'lesson'
      when 'learning-reflection' then record_value->>'relatedLesson'
      when 'video-checkpoint' then record_value->>'video'
      when 'assessment-attempt' then record_value->>'setId'
      when 'assignment-draft' then record_value->>'assignmentId'
      when 'assignment-submission' then record_value->>'assignmentId'
      when 'assignment-self-review' then record_value->>'assignmentId'
      when 'practice-attempt' then record_value->>'exerciseId'
      when 'chart-practice' then record_value->>'exercise'
      when 'scenario-attempt' then record_value->>'scenarioId'
      when 'strategy-learning-review' then record_value->>'scenarioId'
      when 'library-resource' then record_value->>'key'
      when 'model-study' then record_value->>'key'
      when 'resume' then record_value->>'id' end;
    target := nullif(target,'');
    if target is not null and target !~ '^[a-zA-Z0-9:_-]{1,160}$' then
      raise exception 'Invalid learning content ID' using errcode = '22023';
    end if;
  end if;
  packet := jsonb_build_object('type',record_type,'value',record_value);
  request_digest := encode(sha256(convert_to(jsonb_build_array(record_id,expected_revision,record_schema,remove_record,packet)::text,'UTF8')),'hex');

  -- Serialize only one principal's writes, including concurrent first inserts and duplicate operations.
  perform pg_advisory_xact_lock(hashtextextended(owner_id::text, 3812));
  select m.* into receipt from public.learning_mutations m where m.user_id=owner_id and m.op_id=operation_id;
  if found then
    if receipt.request_hash <> request_digest then raise exception 'Operation ID already used' using errcode='22023'; end if;
    return jsonb_build_object('status','saved','revision',receipt.result_revision,'updated_at',receipt.acknowledged_at);
  end if;
  select r.* into current_record from public.learning_records r where r.user_id=owner_id and r.id=record_id for update;
  if coalesce(current_record.revision,0) <> expected_revision then
    return jsonb_build_object('status','conflict','record',
      case when current_record.id is not null then to_jsonb(current_record) end);
  end if;
  if (remove_record and current_record.id is null) or
     (current_record.id is not null and current_record.payload->>'type' <> record_type) then
    raise exception 'Record type is immutable' using errcode='22023';
  end if;
  if not remove_record and current_record.id is not null and (
     current_record.deleted_at is not null or record_type in ('assessment-attempt','assignment-submission','assignment-self-review','study-interval')
     or (record_type='practice-attempt' and current_record.payload->'value'->>'status'='submitted')) then
    raise exception 'Saved submission cannot be edited' using errcode='22023';
  end if;
  select greatest(clock_timestamp(),max(r.updated_at)+interval '1 microsecond') into stamp
    from public.learning_records r where r.user_id=owner_id;
  insert into public.learning_records(user_id,id,kind,content_id,schema_version,revision,payload,updated_at,deleted_at,last_op_id)
  values(owner_id, record_id, category, case when remove_record then current_record.content_id else target end,
         record_schema, expected_revision+1, packet, stamp, case when remove_record then stamp end, operation_id)
  on conflict (user_id,id) do update set content_id=excluded.content_id, revision=excluded.revision,
    payload=excluded.payload, updated_at=excluded.updated_at, deleted_at=excluded.deleted_at, last_op_id=excluded.last_op_id;
  insert into public.learning_mutations(user_id,op_id,record_id,result_revision,request_hash,acknowledged_at)
  values(owner_id,operation_id,record_id,expected_revision+1,request_digest,stamp);
  return jsonb_build_object('status','saved','revision',expected_revision+1,'updated_at',stamp);
end;
$function$;
revoke all on function public.apply_learning_mutation(uuid,uuid,bigint,text,integer,jsonb,boolean) from public,anon,authenticated;
grant execute on function public.apply_learning_mutation(uuid,uuid,bigint,text,integer,jsonb,boolean) to authenticated;
