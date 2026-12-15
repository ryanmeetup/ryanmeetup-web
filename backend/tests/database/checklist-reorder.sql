begin;
set local role postgres;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000501', 'reorder-owner@example.test', '{}'),
  ('00000000-0000-4000-8000-000000000502', 'reorder-teammate@example.test', '{}'),
  ('00000000-0000-4000-8000-000000000503', 'reorder-outsider@example.test', '{}');

set local session_replication_role = replica;
update public.profiles set app_role = 'member', onboarding_completed = true
where id::text like '00000000-0000-4000-8000-00000000050%';
update public.profiles set app_role = 'owner'
where id = '00000000-0000-4000-8000-000000000501';
set local session_replication_role = origin;

insert into public.projects (id, name, created_by, access_mode) values
  ('30000000-0000-4000-8000-000000000501', 'Reorder test project',
   '00000000-0000-4000-8000-000000000501', 'restricted');
insert into public.tasks (id, title, status_id, project_id, created_by, reported_by, board_position) values
  ('50000000-0000-4000-8000-000000000501', 'Reorder test task',
   (select id from public.statuses order by sort_order limit 1),
   '30000000-0000-4000-8000-000000000501',
   '00000000-0000-4000-8000-000000000501', '00000000-0000-4000-8000-000000000501', 1);
-- The middle item belongs to a teammate, which the subtask update policy
-- alone would refuse to move for anyone else.
insert into public.subtasks (id, task_id, title, sort_order, created_by) values
  ('60000000-0000-4000-8000-000000000501', '50000000-0000-4000-8000-000000000501', 'First', 0,
   '00000000-0000-4000-8000-000000000501'),
  ('60000000-0000-4000-8000-000000000502', '50000000-0000-4000-8000-000000000501', 'Second', 1,
   '00000000-0000-4000-8000-000000000502'),
  ('60000000-0000-4000-8000-000000000503', '50000000-0000-4000-8000-000000000501', 'Third', 2,
   '00000000-0000-4000-8000-000000000501');

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000503', true);
select throws_ok($$
  select public.reorder_subtasks_with_activity(
    '50000000-0000-4000-8000-000000000501',
    array['60000000-0000-4000-8000-000000000503',
          '60000000-0000-4000-8000-000000000501',
          '60000000-0000-4000-8000-000000000502']::uuid[])
$$, '42501', null, 'someone who cannot edit the task cannot reorder its checklist');
select throws_ok($$
  select public.reorder_subtasks_with_activity(
    '50000000-0000-4000-8000-0000000005ff',
    array['60000000-0000-4000-8000-000000000501']::uuid[])
$$, '42501', null, 'a task that does not exist is refused, not treated as editable');

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000501', true);
select throws_ok($$
  select public.reorder_subtasks_with_activity(
    '50000000-0000-4000-8000-000000000501',
    array['60000000-0000-4000-8000-000000000503',
          '60000000-0000-4000-8000-000000000501']::uuid[])
$$, '40001', null, 'an order missing an item is stale');
select throws_ok($$
  select public.reorder_subtasks_with_activity(
    '50000000-0000-4000-8000-000000000501',
    array['60000000-0000-4000-8000-000000000503',
          '60000000-0000-4000-8000-000000000503',
          '60000000-0000-4000-8000-000000000501']::uuid[])
$$, '40001', null, 'an order that repeats an item is stale');

select is(
  jsonb_path_query_array(
    public.reorder_subtasks_with_activity(
      '50000000-0000-4000-8000-000000000501',
      array['60000000-0000-4000-8000-000000000503',
            '60000000-0000-4000-8000-000000000501',
            '60000000-0000-4000-8000-000000000502']::uuid[]),
    '$.subtasks[*].title'),
  '["Third", "First", "Second"]'::jsonb,
  'the whole checklist comes back in its new order, teammate''s item included'
);
select is(
  (select count(*)::integer from public.task_activity
   where task_id = '50000000-0000-4000-8000-000000000501'
     and action = 'reordered the checklist'),
  1,
  'a reorder records one activity row'
);
select is(
  public.reorder_subtasks_with_activity(
    '50000000-0000-4000-8000-000000000501',
    array['60000000-0000-4000-8000-000000000503',
          '60000000-0000-4000-8000-000000000501',
          '60000000-0000-4000-8000-000000000502']::uuid[]) -> 'activity',
  'null'::jsonb,
  'saving an unchanged order records nothing'
);

select * from finish();
rollback;
