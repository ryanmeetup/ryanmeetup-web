-- Reordering a checklist renumbers every item in one transaction.
--
-- sort_order is an integer, so moving one item can shift all of its
-- neighbours; writing those rows one request at a time could leave two items
-- sharing a position if any request failed. The caller sends the whole order
-- it sees, and a stale order (an item added or removed meanwhile) is refused
-- rather than guessed at.
--
-- Security definer, with the edit check made explicit: the subtask update
-- policy's WITH CHECK also requires created_by = auth.uid(), which would refuse
-- to move an item a teammate added. Only sort_order is written here, and only
-- for a task the caller may edit.

create or replace function public.reorder_subtasks_with_activity(
  parent_task_id uuid,
  ordered_ids uuid[]
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  item_count integer;
  updated_count integer;
  saved_activity public.task_activity;
begin
  if auth.uid() is null
    or not coalesce(public.can_edit_task(parent_task_id), false)
  then
    raise exception 'You cannot edit this checklist'
      using errcode = '42501';
  end if;

  select count(*) into item_count
  from public.subtasks subtask
  where subtask.task_id = parent_task_id;

  if ordered_ids is null
    or cardinality(ordered_ids) <> item_count
    or (select count(distinct requested.id) from unnest(ordered_ids) as requested(id))
      <> item_count
    or exists (
      select 1
      from unnest(ordered_ids) as requested(id)
      where not exists (
        select 1 from public.subtasks subtask
        where subtask.id = requested.id
          and subtask.task_id = parent_task_id
      )
    )
  then
    raise exception 'The checklist changed while it was being reordered'
      using errcode = '40001';
  end if;

  update public.subtasks subtask
  set sort_order = requested.position - 1
  from unnest(ordered_ids) with ordinality as requested(id, position)
  where subtask.id = requested.id
    and subtask.task_id = parent_task_id
    and subtask.sort_order <> requested.position - 1;
  get diagnostics updated_count = row_count;

  if updated_count > 0 then
    insert into public.task_activity (task_id, actor_id, action, details)
    values (
      parent_task_id,
      auth.uid(),
      'reordered the checklist',
      '{}'::jsonb
    )
    returning * into saved_activity;
  end if;

  return jsonb_build_object(
    'subtasks', coalesce((
      select jsonb_agg(to_jsonb(subtask) order by subtask.sort_order)
      from public.subtasks subtask
      where subtask.task_id = parent_task_id
    ), '[]'::jsonb),
    'activity', to_jsonb(saved_activity)
  );
end;
$function$;

revoke all on function public.reorder_subtasks_with_activity(uuid, uuid[])
  from public, anon;
grant execute on function public.reorder_subtasks_with_activity(uuid, uuid[])
  to authenticated, service_role;
