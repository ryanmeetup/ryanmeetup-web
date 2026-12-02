begin;
set local role postgres;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

insert into auth.users(id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000801', 'ryd-tracking-owner@example.test', '{}'),
  ('00000000-0000-4000-8000-000000000802', 'ryd-tracking-member@example.test', '{}');
set local session_replication_role = replica;
update public.profiles set app_role = 'owner', onboarding_completed = true
  where id = '00000000-0000-4000-8000-000000000801';
update public.profiles set onboarding_completed = true
  where id = '00000000-0000-4000-8000-000000000802';
set local session_replication_role = origin;
insert into public.instance_settings(id, ryd_enabled) values(true, true)
  on conflict(id) do update set ryd_enabled = true;
update public.workspace_area_access set access_mode = 'restricted' where area = 'ryd';
delete from public.workspace_area_group_grants where area = 'ryd';
insert into public.ryd_imports(id, filename, headers, row_count, new_count, uploaded_by)
  values('20000000-0000-4000-8000-000000000801', 'tracking.csv', '[]', 3, 3, '00000000-0000-4000-8000-000000000801');
insert into public.ryd_orders(order_id, raw, first_import_id, status, production_sent_at, done_at) values
  ('ship-done', '{}', '20000000-0000-4000-8000-000000000801', 'verified', now(), now()),
  ('ship-sent', '{}', '20000000-0000-4000-8000-000000000801', 'verified', now(), null),
  ('ship-ready', '{}', '20000000-0000-4000-8000-000000000801', 'verified', null, null);

create function pg_temp.track(actor uuid, entries jsonb) returns jsonb language sql as $$
  select public.ryd_set_tracking(actor, entries)
$$;
create function pg_temp.owner_track(entries jsonb) returns jsonb language sql as $$
  select pg_temp.track('00000000-0000-4000-8000-000000000801', entries)
$$;

select throws_ok($$select pg_temp.track('00000000-0000-4000-8000-000000000802',
  '[{"orderId":"ship-done","carrier":"ups","number":"1ZXG9979YW88337718"}]')$$,
  '42501', 'RY-D access is required.', 'a member without RY-D access cannot save tracking');

select is(pg_temp.owner_track($$[
  {"orderId":"ship-done","carrier":"UPS","number":"1zxg 9979 yw88 337718","service":" UPS Ground Saver ","shippedOn":"2026-11-30"},
  {"orderId":"ship-sent","carrier":"usps","number":"9400111899223197428490"}
]$$)->>'savedCount', '2', 'a batch saves every entry');
select ok((select tracking_carrier = 'ups' and tracking_number = '1ZXG9979YW88337718'
  and tracking_service = 'UPS Ground Saver' and shipped_on = '2026-11-30'
  and tracking_saved_by = '00000000-0000-4000-8000-000000000801' and tracking_saved_at is not null
  from public.ryd_orders where order_id = 'ship-done'),
  'carrier and number are normalized, the service trimmed, and the save attributed');
select ok((select tracking_service is null and shipped_on is null
  from public.ryd_orders where order_id = 'ship-sent'), 'service and ship date are optional');
select is((select count(*) from public.ryd_order_events where action = 'tracking'), 2::bigint,
  'each saved order is audited');

select is(pg_temp.owner_track($$[
  {"orderId":"ship-done","carrier":"ups","number":"1ZXG9979YW88337718","service":"UPS Ground Saver","shippedOn":"2026-11-30"}
]$$)->>'savedCount', '0', 'saving unchanged tracking is a no-op');
select is((select count(*) from public.ryd_order_events where action = 'tracking'), 2::bigint,
  'an unchanged save adds no audit event');

select throws_ok($$select pg_temp.owner_track('[
  {"orderId":"ship-sent","carrier":"usps","number":"9400111899223197428491"},
  {"orderId":"ship-ready","carrier":"ups","number":"1ZXG9979YW55778590"}
]')$$, 'RY409', 'Order ship-ready is not with fulfillment yet.',
  'an order not yet with fulfillment refuses tracking');
select is((select tracking_number from public.ryd_orders where order_id = 'ship-sent'),
  '9400111899223197428490', 'a refused batch saves nothing');
select throws_ok($$select pg_temp.owner_track('[{"orderId":"ship-sent","carrier":"pigeon","number":"1ZXG9979YW55778590"}]')$$,
  '23514', null, 'an unknown carrier is refused');
select throws_ok($$select pg_temp.owner_track('[{"orderId":"ship-sent","carrier":"ups","number":"1Z-XG"}]')$$,
  '23514', null, 'a malformed number is refused');
select throws_ok($$select pg_temp.owner_track('[{"orderId":"ship-sent","carrier":"ups","number":"1ZXG9979YW55778590","shippedOn":"soon"}]')$$,
  'RY400', 'Ship dates are YYYY-MM-DD.', 'a bad ship date is refused');
select throws_ok($$select pg_temp.owner_track('[{"orderId":"ship-sent","carrier":"ups","number":"1ZXG9979YW55778590","status":"Delivered"}]')$$,
  'RY400', null, 'unknown fields are refused');
select throws_ok($$select pg_temp.owner_track('[{"orderId":"ship-sent","number":"1"},{"orderId":"ship-sent","number":null}]')$$,
  'RY400', 'Each order can have one tracking entry.', 'an order appears once per batch');
select throws_ok($$select pg_temp.owner_track('[{"orderId":"missing","carrier":"ups","number":"1ZXG9979YW55778590"}]')$$,
  'RY404', null, 'a missing order is refused');
select throws_ok($$select pg_temp.owner_track('[]')$$, 'RY400', null, 'an empty batch is refused');

select is(pg_temp.owner_track('[{"orderId":"ship-sent","number":null}]')->>'savedCount', '1',
  'a null number clears tracking');
select ok((select tracking_carrier is null and tracking_number is null and tracking_saved_by is null
  from public.ryd_orders where order_id = 'ship-sent'), 'clearing removes every tracking field');

select throws_ok($$update public.ryd_orders set tracking_service = 'Ground' where order_id = 'ship-sent'$$,
  '23514', null, 'a service needs a tracking number');

select is(public.ryd_contract_health()->>'contractOk', 'true', 'the contract includes tracking');

select * from finish();
rollback;
