# PRD: retire the RY-D Needs more info status

Run both blocks in the **PRD** Supabase dashboard **SQL Editor**
(`vjsnobmfsfrsnwukfaoq`, `projects.ryanle.dev`), rather than RMT. RMT
receives this committed migration separately through the CLI.

This moves any order marked Needs more info back to Pending (with an audit
event), narrows `ryd_orders_status_check` to pending, verified, and rejected,
refuses the old status in `ryd_review_order` and `ryd_review_orders`, and
requires the narrower constraint in `ryd_contract_health`. It is safe to run
again.

Source: `supabase/migrations/20261201000000_ryd_retire_needs_info.sql`, with
its migration-history insert added before commit.

```sql
-- Retire Needs more info. Missing details are chased by emailing the buyer
-- directly, so an order waits as Pending until it is verified or cancelled.
-- Orders still marked Needs more info go back to Pending, with an audit event
-- each, and the status can no longer be stored or chosen.
--
-- `ryd_record_reminders` still names the old status in its filter; with the
-- constraint below that filter means Pending only, so it is left as it is.
--
-- Same signatures as before, so existing grants carry over.
begin;

with moved as (
  update public.ryd_orders
    set status = 'pending', decided_at = null, decided_by = null,
      updated_at = clock_timestamp()
    where status = 'needs_info'
    returning order_id
)
insert into public.ryd_order_events(order_id, action, detail, actor_id)
  select order_id, 'status',
    jsonb_build_object('from', 'needs_info', 'to', 'pending', 'retired', true), null
  from moved;

alter table public.ryd_orders drop constraint if exists ryd_orders_status_check;
alter table public.ryd_orders add constraint ryd_orders_status_check
  check (status in ('pending', 'verified', 'rejected'));

create or replace function public.ryd_review_order(
  requested_actor uuid,
  requested_order text,
  requested_patch jsonb,
  requested_form text default null,
  requested_keys text[] default '{}'
)
returns jsonb
language plpgsql
set search_path to ''
as $function$
declare
  current_order public.ryd_orders;
  saved_order public.ryd_orders;
  key text;
  next_status text;
  next_note text;
  card jsonb := requested_patch->'card';
  card_changed boolean := false;
  unlock_card boolean := false;
begin
  perform public.ryd_require_operator(requested_actor);
  -- Same lock order as ryd_change_submission: settings, response keys, order.
  perform 1 from public.ryd_settings where id for share;
  if jsonb_typeof(requested_patch) <> 'object' or requested_patch is null
    or exists (select 1 from jsonb_object_keys(requested_patch) k
      where k not in ('status', 'note', 'card', 'unlockCard', 'expectedStatus', 'expectedUpdatedAt'))
    or (requested_patch ? 'unlockCard' and (jsonb_typeof(requested_patch->'unlockCard') <> 'boolean' or card is null))
    or not (requested_patch ? 'status' or requested_patch ? 'note' or requested_patch ? 'card')
    or cardinality(requested_keys) > 100
    or (cardinality(requested_keys) > 0 and requested_patch->>'status' is distinct from 'verified') then
    raise exception using errcode = 'RY400', message = 'Choose a valid decision or note.';
  end if;
  if card is not null and (
    jsonb_typeof(card) <> 'object'
    or (select count(*) from jsonb_object_keys(card)) <> 4
    or exists (select 1 from jsonb_each(card) e
      where e.key not in ('firstName', 'lastName', 'location', 'ryanSince')
        or jsonb_typeof(e.value) <> 'string')
  ) then
    raise exception using errcode = 'RY400', message = 'Send every line of the card.';
  end if;
  unlock_card := coalesce((requested_patch->'unlockCard')::boolean, false);
  for key in select distinct unnest(requested_keys) order by 1 loop
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('ryd-response:' || key, 0));
  end loop;
  select * into current_order from public.ryd_orders where order_id = requested_order for update;
  if not found then
    raise exception using errcode = 'RY404', message = 'That order no longer exists.';
  end if;
  if (requested_patch ? 'expectedStatus' and requested_patch->>'expectedStatus' is distinct from current_order.status)
    or (requested_patch ? 'expectedUpdatedAt' and (requested_patch->>'expectedUpdatedAt')::timestamptz is distinct from current_order.updated_at) then
    raise exception using errcode = 'RY409', message = 'This order changed while you were reviewing it. Refresh and review it again.';
  end if;
  next_status := case when requested_patch ? 'status' then requested_patch->>'status' else current_order.status end;
  next_note := case when requested_patch ? 'note' then nullif(btrim(requested_patch->>'note'), '') else current_order.note end;
  if next_status is null or next_status not in ('pending', 'verified', 'rejected')
    or char_length(next_note) > 2000 then
    raise exception using errcode = 'RY400', message = 'Choose a valid decision and a note of at most 2,000 characters.';
  end if;
  if next_status is distinct from current_order.status
    and (current_order.cleared_batch_id is not null or current_order.production_sent_at is not null) then
    raise exception using errcode = 'RY409', message = 'This order is already with fulfillment or in production. Its decision cannot be changed.';
  end if;

  saved_order := current_order;
  if card is not null then
    saved_order.card_first_name := btrim(card->>'firstName');
    saved_order.card_last_name := btrim(card->>'lastName');
    saved_order.card_location := btrim(card->>'location');
    saved_order.card_ryan_since := btrim(card->>'ryanSince');
    card_changed := saved_order.card_first_name is distinct from current_order.card_first_name
      or saved_order.card_last_name is distinct from current_order.card_last_name
      or saved_order.card_location is distinct from current_order.card_location
      or saved_order.card_ryan_since is distinct from current_order.card_ryan_since;
    -- A sent card changes only when the reviewer unlocks it on purpose; a
    -- finished order's card never changes.
    if card_changed and current_order.done_at is not null then
      raise exception using errcode = 'RY409', message = 'This order is done. Its card cannot be changed.';
    end if;
    if card_changed and not unlock_card and (current_order.cleared_batch_id is not null
      or current_order.production_sent_at is not null) then
      raise exception using errcode = 'RY409', message = 'This card has already gone to fulfillment. Unlock it to change it.';
    end if;
    if card_changed and next_status = 'rejected' then
      raise exception using errcode = 'RY409', message = 'A cancelled order has no card to change.';
    end if;
    if char_length(saved_order.card_first_name) > 80 or char_length(saved_order.card_last_name) > 80
      or char_length(saved_order.card_location) > 120 or saved_order.card_ryan_since !~ '^([0-9]{4})?$' then
      raise exception using errcode = 'RY400', message = 'Keep names to 80 characters, the location to 120, and Ryan since to a four-digit year.';
    end if;
  end if;
  -- A verified card is printed as stored: verifying, or changing a verified
  -- card, needs every line.
  if next_status = 'verified' and (next_status is distinct from current_order.status or card_changed)
    and not public.ryd_card_complete(saved_order) then
    raise exception using errcode = 'RY400', message = 'Fill in every line of the card, with a four-digit Ryan since year, before verifying.';
  end if;

  for key in select distinct unnest(requested_keys) order by 1 loop
    perform public.ryd_change_submission(requested_actor, requested_order, key, 'link', requested_form, 'suggested');
  end loop;
  if next_status is distinct from current_order.status or next_note is distinct from current_order.note or card_changed then
    update public.ryd_orders set status = next_status, note = next_note,
      decided_at = case when next_status = current_order.status then decided_at when next_status = 'pending' then null else now() end,
      decided_by = case when next_status = current_order.status then decided_by when next_status = 'pending' then null else requested_actor end,
      card_first_name = saved_order.card_first_name,
      card_last_name = saved_order.card_last_name,
      card_location = saved_order.card_location,
      card_ryan_since = saved_order.card_ryan_since,
      card_saved_by = case when card_changed then requested_actor else card_saved_by end,
      card_saved_at = case when card_changed then now() else card_saved_at end,
      updated_at = clock_timestamp()
      where order_id = requested_order returning * into saved_order;
    if next_status is distinct from current_order.status then
      insert into public.ryd_order_events(order_id, action, detail, actor_id)
        values (requested_order, 'status', jsonb_build_object('from', current_order.status, 'to', next_status), requested_actor);
    end if;
    if next_note is distinct from current_order.note then
      insert into public.ryd_order_events(order_id, action, detail, actor_id)
        values (requested_order, 'note', jsonb_build_object('note', next_note), requested_actor);
    end if;
    if card_changed then
      insert into public.ryd_order_events(order_id, action, detail, actor_id)
        values (requested_order, 'card', jsonb_build_object(
          'firstName', saved_order.card_first_name,
          'lastName', saved_order.card_last_name,
          'location', saved_order.card_location,
          'ryanSince', saved_order.card_ryan_since,
          -- Changing a verified card re-approves it under the same authority.
          'approved', next_status = 'verified',
          'unlocked', current_order.cleared_batch_id is not null or current_order.production_sent_at is not null
        ), requested_actor);
    end if;
  else saved_order := current_order;
  end if;
  return jsonb_build_object('ok', true, 'order', to_jsonb(saved_order));
end;
$function$;


create or replace function public.ryd_review_orders(
  requested_actor uuid, requested_decisions jsonb,
  requested_form text default null, requested_known_keys text[] default '{}'
) returns jsonb language plpgsql security invoker set search_path = '' as $function$
declare
  decision jsonb;
  key text;
  keys text[];
  review jsonb;
  reviews jsonb := '[]';
  failures jsonb := '[]';
begin
  perform public.ryd_require_operator(requested_actor);
  if jsonb_typeof(requested_decisions) is distinct from 'array' then
    raise exception using errcode = 'RY400', message = 'Choose a valid review group.';
  end if;
  if jsonb_array_length(requested_decisions) not between 1 and 100
    or requested_known_keys is null or cardinality(requested_known_keys) > 10000
    or exists (select 1 from unnest(requested_known_keys) k
      where k is null or char_length(k) not between 3 and 400) then
    raise exception using errcode = 'RY400', message = 'Review up to 100 orders together.';
  end if;
  for decision in select value from jsonb_array_elements(requested_decisions) loop
    if jsonb_typeof(decision) is distinct from 'object' then
      raise exception using errcode = 'RY400', message = 'Choose a valid order decision.';
    end if;
    if exists (select 1 from jsonb_object_keys(decision) k
        where k not in ('orderId', 'status', 'expectedStatus', 'expectedUpdatedAt', 'card', 'submissionKeys'))
      or jsonb_typeof(decision->'orderId') is distinct from 'string'
      or char_length(btrim(decision->>'orderId')) not between 1 and 64
      or coalesce(decision->>'status', '') not in ('pending', 'verified', 'rejected')
      or coalesce(decision->>'expectedStatus', '') not in ('pending', 'verified', 'rejected')
      or (decision->>'status' = 'verified' and not decision ? 'card')
      or (decision->>'status' <> 'verified' and decision ? 'card') then
      raise exception using errcode = 'RY400', message = 'Choose a valid order decision.';
    end if;
    if decision ? 'submissionKeys' then
      if decision->>'status' <> 'verified'
        or jsonb_typeof(decision->'submissionKeys') is distinct from 'array' then
        raise exception using errcode = 'RY400', message = 'Only verification can accept suggested responses.';
      end if;
      if jsonb_array_length(decision->'submissionKeys') > 100
        or exists (select 1 from jsonb_array_elements(decision->'submissionKeys') k
          where jsonb_typeof(k) <> 'string' or char_length(k #>> '{}') not between 3 and 400) then
        raise exception using errcode = 'RY400', message = 'Choose up to 100 valid responses per order.';
      end if;
    end if;
  end loop;
  if jsonb_array_length(requested_decisions) <> (
    select count(distinct d->>'orderId') from jsonb_array_elements(requested_decisions) d
  ) then
    raise exception using errcode = 'RY400', message = 'Choose each order once.';
  end if;

  -- Match the single-review lock order, across the whole group: settings,
  -- sorted response keys, then sorted orders. No review acquires a new key later.
  perform 1 from public.ryd_settings where id for share;
  for key in select distinct k from jsonb_array_elements(requested_decisions) d
    cross join lateral jsonb_array_elements_text(coalesce(d->'submissionKeys', '[]')) k
    order by 1 loop
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('ryd-response:' || key, 0));
  end loop;
  perform 1 from public.ryd_orders where order_id in (
    select d->>'orderId' from jsonb_array_elements(requested_decisions) d
  ) order by order_id for update;

  for decision in select value from jsonb_array_elements(requested_decisions) loop
    begin
      select coalesce(array_agg(distinct k order by k), '{}') into keys
        from jsonb_array_elements_text(coalesce(decision->'submissionKeys', '[]')) k;
      if exists (select 1 from unnest(keys) k where not k = any(requested_known_keys)) then
        raise exception using errcode = 'RY409',
          message = 'A response is no longer in the configured form. Refresh and choose it again.';
      end if;
      if exists (select 1 from public.ryd_orders where order_id = decision->>'orderId'
        and (cleared_batch_id is not null or production_sent_at is not null or done_at is not null)) then
        raise exception using errcode = 'RY409',
          message = 'This order is already with fulfillment or done. Its decision cannot be changed.';
      end if;
      review := public.ryd_review_order(requested_actor, decision->>'orderId',
        decision - 'orderId' - 'submissionKeys', requested_form, keys);
      -- The browser needs the canonical review fields, not the original CSV row.
      review := jsonb_set(review, '{order}', (review->'order') - 'raw');
      reviews := reviews || jsonb_build_array(jsonb_build_object('result', review, 'linkedKeys', keys));
    exception when sqlstate 'RY400' or sqlstate 'RY404' or sqlstate 'RY409' then
      failures := failures || jsonb_build_array(jsonb_build_object(
        'orderId', decision->>'orderId', 'message', sqlerrm));
    end;
  end loop;
  return jsonb_build_object('reviews', reviews, 'failures', failures);
end;
$function$;


-- Production builds require the narrower status constraint.
create or replace function public.ryd_contract_health()
returns jsonb
language sql
stable
set search_path to ''
as $function$
with required_tables(name, columns, primary_key) as (values
  ('ryd_settings','id,form_id,fulfillment_email,updated_at,updated_by','id'),
  ('ryd_google_integrations','id,encrypted_refresh_token,account_email,connected_by,connected_at,updated_at','id'),
  ('ryd_imports','id,filename,headers,row_count,new_count,uploaded_by,uploaded_at','id'),
  ('ryd_fulfillment_batches','id,recipient,order_count,verified_count,sent_by,sent_at','id'),
  ('ryd_orders','order_id,sales_order,ordered_at,first_name,last_name,email,contact_method,raw,first_import_id,import_position,status,note,decided_by,decided_at,cleared_batch_id,last_emailed_at,created_at,updated_at,production_sent_at,production_sent_by,production_started_at,production_started_by,done_at,done_by,card_first_name,card_last_name,card_location,card_ryan_since,card_saved_by,card_saved_at','order_id'),
  ('ryd_order_submissions','order_id,submission_key,source,linked_by,linked_at','order_id,submission_key'),
  ('ryd_order_events','id,order_id,action,detail,actor_id,created_at','id'),
  ('ryd_dismissed_submissions','submission_key,dismissed_by,dismissed_at','submission_key'),
  ('ryd_submitter_contacts','id,email,contacted_by,contacted_at','id'),
  ('ryd_fulfillment_snapshots','id,state,recipient,headers,order_rows,verified_ids,response_keys,form_id,prepared_by,prepared_at,finished_by,finished_at','id'),
  ('ryd_write_receipts','operation_id,actor_id,kind,input_hash,result,completed_at','operation_id'),
  ('ryd_card_batches','id,order_count,created_by,created_at','id'),
  ('ryd_card_batch_orders','batch_id,order_id,position,first_name,last_name,location,ryan_since','batch_id,order_id')
), tables as (
  select r.*, pg_catalog.to_regclass('public.' || r.name) as oid from required_tables r
), required_rpcs(signature, service_callable) as (values
  ('member_can_view_workspace_area(uuid,text)',true),
  ('workspace_area_members(text)',true),
  ('ryd_require_operator(uuid)',true),
  ('ryd_change_submission(uuid,text,text,text,text,text)',true),
  ('ryd_review_order(uuid,text,jsonb,text,text[])',true),
  ('ryd_review_orders(uuid,jsonb,text,text[])',true),
  ('ryd_set_production(uuid,text[],text)',true),
  ('ryd_fulfillment_is_ready(uuid)',true),
  ('ryd_generate_fulfillment(uuid,text[])',true),
  ('ryd_import_orders(uuid,uuid,jsonb)',true),
  ('ryd_record_reminders(uuid,uuid,jsonb)',true),
  ('ryd_bulk_receipt(uuid,uuid,text,jsonb)',true),
  ('ryd_move_production(uuid,uuid,jsonb)',true),
  ('ryd_record_contacts(uuid,uuid,text[])',true),
  ('ryd_link_submissions(uuid,text,text[],text,text)',true),
  ('ryd_card_complete(public.ryd_orders)',true),
  ('ryd_create_card_batch(uuid,uuid)',true),
  ('ryd_guard_form_change()',false),
  ('ryd_contract_health()',true)
), rpcs as (
  select r.*, pg_catalog.to_regprocedure('public.' || r.signature) as oid from required_rpcs r
), required_checks(tab, name, expression) as (values
  ('ryd_orders','ryd_orders_status_check', $$CHECK ((status = ANY (ARRAY['pending'::text, 'verified'::text, 'rejected'::text])))$$),
  ('ryd_orders','ryd_orders_done_after_production_check', $$CHECK (((done_at IS NULL) OR (production_sent_at IS NOT NULL)))$$),
  ('ryd_orders','ryd_orders_verified_production_check', $$CHECK (((production_sent_at IS NULL) OR (status = 'verified'::text)))$$),
  ('ryd_orders','ryd_orders_started_after_sent_check', $$CHECK (((production_started_at IS NULL) OR (production_sent_at IS NOT NULL)))$$),
  ('ryd_fulfillment_snapshots','ryd_fulfillment_snapshots_state_check', $$CHECK ((state = ANY (ARRAY['prepared'::text, 'sent'::text, 'cancelled'::text])))$$),
  ('ryd_fulfillment_snapshots','ryd_fulfillment_snapshots_check', $$CHECK (((state = 'prepared'::text) = (finished_at IS NULL)))$$),
  ('ryd_fulfillment_snapshots','ryd_fulfillment_snapshots_check1', $$CHECK (((finished_at IS NULL) = (finished_by IS NULL)))$$),
  ('ryd_write_receipts','ryd_write_receipts_kind_check', $$CHECK ((kind = ANY (ARRAY['import'::text, 'reminder'::text, 'production'::text, 'contact'::text, 'card-batch'::text])))$$),
  ('ryd_orders','ryd_orders_card_shape', $$CHECK (((char_length(card_first_name) <= 80) AND (char_length(card_last_name) <= 80) AND (char_length(card_location) <= 120) AND (card_ryan_since ~ '^([0-9]{4})?$'::text)))$$)
), required_indexes(tab, name, definition) as (values
  ('ryd_order_submissions','ryd_order_submissions_one_order_idx', $$CREATE UNIQUE INDEX ryd_order_submissions_one_order_idx ON public.ryd_order_submissions USING btree (submission_key)$$),
  ('ryd_fulfillment_snapshots','ryd_fulfillment_one_prepared_idx', $$CREATE UNIQUE INDEX ryd_fulfillment_one_prepared_idx ON public.ryd_fulfillment_snapshots USING btree ((true)) WHERE (state = 'prepared'::text)$$)
), required_triggers(tab, name, signature, events) as (values
  ('ryd_settings','ryd_guard_form_change','ryd_guard_form_change()',19)
), failures(message) as (
  select 'Missing table: ' || t.name from tables t where t.oid is null
  union all
  select 'Missing column: ' || t.name || '.' || col.name from tables t
  cross join lateral pg_catalog.unnest(pg_catalog.string_to_array(t.columns, ',')) col(name)
  where not exists (select 1 from pg_catalog.pg_attribute a where a.attrelid=t.oid and a.attname=col.name and a.attnum>0 and not a.attisdropped)
  union all
  select 'Unsafe table access: ' || t.name from tables t
  where t.oid is not null and (
    not exists(select 1 from pg_catalog.pg_class c where c.oid=t.oid and c.relkind='r' and c.relrowsecurity)
    or exists(select 1 from pg_catalog.pg_policy p where p.polrelid=t.oid)
    or exists(select 1 from pg_catalog.unnest(array['anon','authenticated']) role(name)
      where pg_catalog.has_table_privilege(role.name,t.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
        or pg_catalog.has_any_column_privilege(role.name,t.oid,'SELECT,INSERT,UPDATE,REFERENCES'))
    or exists(select 1 from pg_catalog.unnest(array['SELECT','INSERT','UPDATE','DELETE']) privilege(name)
      where not pg_catalog.has_table_privilege('service_role',t.oid,privilege.name)))
  union all
  select 'Missing primary key: ' || t.name from tables t where not exists
    (select 1 from pg_catalog.pg_constraint c where c.conrelid=t.oid and c.contype='p' and c.convalidated
      and (select pg_catalog.string_agg(a.attname,',' order by k.position)
        from pg_catalog.unnest(c.conkey) with ordinality k(number,position)
        join pg_catalog.pg_attribute a on a.attrelid=c.conrelid and a.attnum=k.number)=t.primary_key)
  union all
  select 'Unsafe or missing RPC: ' || r.signature from rpcs r
  where r.oid is null or pg_catalog.has_function_privilege('anon',r.oid,'EXECUTE')
    or pg_catalog.has_function_privilege('authenticated',r.oid,'EXECUTE')
    or (r.service_callable and not pg_catalog.has_function_privilege('service_role',r.oid,'EXECUTE'))
    or not exists(select 1 from pg_catalog.pg_proc p where p.oid=r.oid and p.proconfig @> array['search_path=""'])
  union all
  select 'Missing or changed constraint: ' || r.name from required_checks r where not exists
    (select 1 from pg_catalog.pg_constraint c where c.conrelid=pg_catalog.to_regclass('public.'||r.tab)
      and c.conname=r.name and c.contype='c' and c.convalidated and pg_catalog.pg_get_constraintdef(c.oid)=r.expression)
  union all
  select 'Missing or changed unique index: ' || r.name from required_indexes r where not exists
    (select 1 from pg_catalog.pg_index i where i.indrelid=pg_catalog.to_regclass('public.'||r.tab)
      and i.indexrelid=pg_catalog.to_regclass('public.'||r.name) and i.indisunique and i.indisvalid and i.indisready
      and pg_catalog.pg_get_indexdef(i.indexrelid)=r.definition)
  union all
  select 'Missing or disabled trigger: ' || r.name from required_triggers r where not exists
    (select 1 from pg_catalog.pg_trigger t where t.tgrelid=pg_catalog.to_regclass('public.'||r.tab)
      and t.tgname=r.name and t.tgfoid=pg_catalog.to_regprocedure('public.'||r.signature)
      and t.tgenabled in ('O','A') and t.tgtype=r.events and not t.tgisinternal)
  union all
  select 'Missing RY-D page access metadata' where not exists
    (select 1 from public.workspace_area_access where area='ryd' and access_mode in ('open','restricted'))
)
select pg_catalog.jsonb_build_object('contractOk',count(*)=0,'failures',coalesce(pg_catalog.jsonb_agg(message order by message),'[]'::jsonb)) from failures;
$function$;


insert into supabase_migrations.schema_migrations(version,name,statements)
values ('20261201000000','ryd_retire_needs_info',array['-- Applied from the committed dashboard handoff.'])
on conflict (version) do nothing;
notify pgrst, 'reload schema';
commit;
```

Then run this separate verification query on **PRD**:

```sql
select
  exists(select 1 from supabase_migrations.schema_migrations where version='20261201000000') as recorded,
  (select count(*) from public.ryd_orders where status = 'needs_info') as needs_info_left,
  public.ryd_contract_health() as health;
```

Expected: one row with `recorded = true`, `needs_info_left = 0`, and
`health = {"contractOk": true, "failures": []}`.
