# PRD: RY-D order tracking

Run both blocks in the **PRD** Supabase dashboard **SQL Editor**
(`vjsnobmfsfrsnwukfaoq`, `projects.ryanle.dev`), rather than RMT. RMT
receives this committed migration separately through the CLI.

This adds carrier, tracking number, service, and ship date columns to
`ryd_orders`, the `ryd_set_tracking` RPC, a `tracking` audit action, and
requires them in `ryd_contract_health`. PRD keeps RY-D off, so this is schema
parity only. The guard at the top refuses to run unless PRD already has every
earlier shared migration through `20261201000000`, and refuses again once
this one is recorded.

Source: `supabase/migrations/20261202000000_ryd_order_tracking.sql`, generated
with `node scripts/build-catchup-sql.mjs 20261201000000 <file>`.

```sql
-- PRD catch-up: 1 migration, 20261202000000 through 20261202000000
  --
  -- Run this whole file in the SQL Editor of the instance that is behind. It is
  -- one transaction: either all 1 migrations apply or none of them do.
  --
  -- Applying: 20261202000000.
  --
  -- Scope: shared Tasks migrations only; RMT extensions excluded.
  -- Copied verbatim from apps/tasks/supabase/migrations, in order, and ending
  -- with the rows that record them in supabase_migrations.schema_migrations so
  -- the next reading of that table is right.

  begin;

  -- Refuses to run against a database that is not where this block expects it,
  -- rather than applying half a schema to it.
  do $catchup_guard$
  declare
    missing text;
    already text;
  begin
    select string_agg(expected, ', ' order by expected) into missing
    from unnest(array[
      '20260731000000',
    '20260905000000',
    '20260906000000',
    '20260907000000',
    '20260908000000',
    '20260909000000',
    '20260910000000',
    '20260911000000',
    '20260912000000',
    '20260913000000',
    '20260914000000',
    '20260915000000',
    '20260916000000',
    '20260917000000',
    '20260918000000',
    '20260919000000',
    '20260920000000',
    '20260921000000',
    '20260922000000',
    '20260923000000',
    '20260924000000',
    '20260925000000',
    '20260926000000',
    '20260927000000',
    '20260928000000',
    '20260929000000',
    '20260930000000',
    '20261001000000',
    '20261002000000',
    '20261003000000',
    '20261004000000',
    '20261005000000',
    '20261006000000',
    '20261007000000',
    '20261008000000',
    '20261020000000',
    '20261021000000',
    '20261022000000',
    '20261023000000',
    '20261024000000',
    '20261025000000',
    '20261026000000',
    '20261027000000',
    '20261028000000',
    '20261029000000',
    '20261030000000',
    '20261031000000',
    '20261101000000',
    '20261102000000',
    '20261103000000',
    '20261104000000',
    '20261105000000',
    '20261106000000',
    '20261107000000',
    '20261109000000',
    '20261110000000',
    '20261111000000',
    '20261111000100',
    '20261112000000',
    '20261113000000',
    '20261114000000',
    '20261115000000',
    '20261116000000',
    '20261117000000',
    '20261118000000',
    '20261119000000',
    '20261120120000',
    '20261201000000'
    ]::text[]) as expected
    where not exists (
      select 1 from supabase_migrations.schema_migrations applied
      where applied.version = expected
    );
    if missing is not null then
      raise exception
        'This block expects these to be applied here already, and they are not: %. Send that back and ask for a block built from what this database actually holds.', missing;
    end if;

    select string_agg(version, ', ' order by version) into already
    from supabase_migrations.schema_migrations
    where version in (
        '20261202000000'
    );
    if already is not null then
      raise exception
        'Already applied here: %. Send that back and ask for a block built from what this database actually holds.', already;
    end if;
  end
  $catchup_guard$;

  -- -------------------------------------------------------------------------
  -- 20261202000000  ryd_order_tracking
  -- -------------------------------------------------------------------------

  -- Shipment tracking on RY-D orders. Fulfillment ships each order with one
-- label; the order keeps its carrier, tracking number, service, and ship date
-- so the queue can link out to the carrier's live tracking page. Status is not
-- stored: the carrier's page is the only place it stays current.
--
-- Saving needs an order already with fulfillment; moving an order back later
-- leaves its tracking alone. A null number clears it.
-- `ryd_set_tracking` writes a batch atomically, with one `tracking` audit
-- event per changed order.
begin;

alter table public.ryd_orders
  add column if not exists tracking_carrier text,
  add column if not exists tracking_number text,
  add column if not exists tracking_service text,
  add column if not exists shipped_on date,
  add column if not exists tracking_saved_by uuid
    references public.profiles (id) on delete set null,
  add column if not exists tracking_saved_at timestamptz;

alter table public.ryd_orders drop constraint if exists ryd_orders_tracking_shape;
alter table public.ryd_orders add constraint ryd_orders_tracking_shape check (
  (tracking_number is null) = (tracking_carrier is null)
  and (tracking_number is null or (
    tracking_carrier in ('ups', 'usps', 'fedex', 'dhl')
    and tracking_number ~ '^[A-Z0-9]{8,40}$'
  ))
  and char_length(tracking_service) <= 80
  and (tracking_number is not null or (tracking_service is null and shipped_on is null))
);

alter table public.ryd_order_events drop constraint if exists ryd_order_events_action_check;
alter table public.ryd_order_events add constraint ryd_order_events_action_check check (
  action in ('imported', 'status', 'note', 'linked', 'unlinked', 'emailed', 'sent', 'production', 'card', 'tracking')
);

-- `requested_tracking` is an array of
-- {orderId, carrier, number, service?, shippedOn?}; a null number clears.
-- Every entry must name an order with fulfillment, or nothing is saved.
create or replace function public.ryd_set_tracking(
  requested_actor uuid, requested_tracking jsonb
) returns jsonb language plpgsql security invoker set search_path = '' as $function$
declare
  entry jsonb;
  current_order public.ryd_orders;
  next_carrier text;
  next_number text;
  next_service text;
  next_shipped date;
  changed_orders jsonb := '[]';
begin
  perform public.ryd_require_operator(requested_actor);
  if jsonb_typeof(requested_tracking) is distinct from 'array'
    or jsonb_array_length(requested_tracking) not between 1 and 500 then
    raise exception using errcode = 'RY400', message = 'Send between 1 and 500 tracking entries.';
  end if;
  if (select count(distinct e->>'orderId') from jsonb_array_elements(requested_tracking) e)
    <> jsonb_array_length(requested_tracking) then
    raise exception using errcode = 'RY400', message = 'Each order can have one tracking entry.';
  end if;
  for entry in select e from jsonb_array_elements(requested_tracking) e
    order by e->>'orderId' loop
    if jsonb_typeof(entry) <> 'object'
      or exists (select 1 from jsonb_object_keys(entry) k
        where k not in ('orderId', 'carrier', 'number', 'service', 'shippedOn'))
      or jsonb_typeof(entry->'orderId') is distinct from 'string' then
      raise exception using errcode = 'RY400', message = 'Send each tracking entry with its order.';
    end if;
    next_number := nullif(upper(regexp_replace(coalesce(entry->>'number', ''), '\s', '', 'g')), '');
    next_carrier := case when next_number is null then null else lower(entry->>'carrier') end;
    next_service := case when next_number is null then null else nullif(btrim(entry->>'service'), '') end;
    begin
      next_shipped := case when next_number is null then null else (entry->>'shippedOn')::date end;
    exception when others then
      raise exception using errcode = 'RY400', message = 'Ship dates are YYYY-MM-DD.';
    end;
    select * into current_order from public.ryd_orders
      where order_id = entry->>'orderId' for update;
    if not found then
      raise exception using errcode = 'RY404', message = 'Order ' || (entry->>'orderId') || ' no longer exists.';
    end if;
    if next_number is not null and current_order.production_sent_at is null then
      raise exception using errcode = 'RY409', message = 'Order ' || current_order.order_id || ' is not with fulfillment yet.';
    end if;
    if next_carrier is not distinct from current_order.tracking_carrier
      and next_number is not distinct from current_order.tracking_number
      and next_service is not distinct from current_order.tracking_service
      and next_shipped is not distinct from current_order.shipped_on then
      continue;
    end if;
    -- The shape constraint refuses an unknown carrier or malformed number.
    update public.ryd_orders set tracking_carrier = next_carrier,
      tracking_number = next_number, tracking_service = next_service,
      shipped_on = next_shipped,
      tracking_saved_by = case when next_number is null then null else requested_actor end,
      tracking_saved_at = case when next_number is null then null else clock_timestamp() end,
      updated_at = clock_timestamp()
      where order_id = current_order.order_id;
    insert into public.ryd_order_events(order_id, action, detail, actor_id)
      values (current_order.order_id, 'tracking', jsonb_build_object(
        'carrier', next_carrier, 'number', next_number,
        'service', next_service, 'shippedOn', next_shipped), requested_actor);
    changed_orders := changed_orders || to_jsonb(current_order.order_id);
  end loop;
  return jsonb_build_object('savedCount', jsonb_array_length(changed_orders), 'orderIds', changed_orders);
end;
$function$;

revoke all on function public.ryd_set_tracking(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.ryd_set_tracking(uuid, jsonb) to service_role;

-- The queue reads the tracking columns, and saving needs the RPC.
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
  ('ryd_orders','order_id,sales_order,ordered_at,first_name,last_name,email,contact_method,raw,first_import_id,import_position,status,note,decided_by,decided_at,cleared_batch_id,last_emailed_at,created_at,updated_at,production_sent_at,production_sent_by,production_started_at,production_started_by,done_at,done_by,card_first_name,card_last_name,card_location,card_ryan_since,card_saved_by,card_saved_at,tracking_carrier,tracking_number,tracking_service,shipped_on,tracking_saved_by,tracking_saved_at','order_id'),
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
  ('ryd_set_tracking(uuid,jsonb)',true),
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
  ('ryd_orders','ryd_orders_tracking_shape', $$CHECK ((((tracking_number IS NULL) = (tracking_carrier IS NULL)) AND ((tracking_number IS NULL) OR ((tracking_carrier = ANY (ARRAY['ups'::text, 'usps'::text, 'fedex'::text, 'dhl'::text])) AND (tracking_number ~ '^[A-Z0-9]{8,40}$'::text))) AND (char_length(tracking_service) <= 80) AND ((tracking_number IS NOT NULL) OR ((tracking_service IS NULL) AND (shipped_on IS NULL)))))$$),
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

notify pgrst, 'reload schema';
commit;

  -- -------------------------------------------------------------------------
  -- Record what this block applied.
  -- -------------------------------------------------------------------------

  insert into supabase_migrations.schema_migrations (version, name)
  values
    ('20261202000000', 'ryd_order_tracking');

  commit;
```

Then run this separate verification query on **PRD**:

```sql
select
  exists(select 1 from supabase_migrations.schema_migrations where version='20261202000000') as recorded,
  to_regprocedure('public.ryd_set_tracking(uuid,jsonb)') is not null as rpc,
  (select count(*) from information_schema.columns where table_schema='public'
    and table_name='ryd_orders' and column_name in
    ('tracking_carrier','tracking_number','tracking_service','shipped_on','tracking_saved_by','tracking_saved_at')) as columns,
  public.ryd_contract_health() as health;
```

Expected: one row with `recorded = true`, `rpc = true`, `columns = 6`, and
`health = {"contractOk": true, "failures": []}`.
