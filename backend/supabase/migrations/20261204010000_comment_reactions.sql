-- Emoji reactions on task and note comments. One table serves both, because
-- the app shows both through one comment thread. Each row names exactly one
-- comment, and a person reacts with each emoji at most once.
begin;

create table if not exists public.comment_reactions (
  id uuid primary key default gen_random_uuid(),
  task_comment_id uuid references public.task_comments (id) on delete cascade,
  note_comment_id uuid references public.note_comments (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  -- The app decides which emoji it offers, so the list can change without SQL.
  emoji text not null check (char_length(emoji) between 1 and 16),
  created_at timestamptz not null default now(),
  constraint comment_reactions_one_comment
    check (num_nonnulls(task_comment_id, note_comment_id) = 1),
  constraint comment_reactions_task_once
    unique (task_comment_id, profile_id, emoji),
  constraint comment_reactions_note_once
    unique (note_comment_id, profile_id, emoji)
);

alter table public.comment_reactions enable row level security;
revoke all on public.comment_reactions from anon, authenticated;
grant select, insert, delete on public.comment_reactions to authenticated;
grant all on public.comment_reactions to service_role;

-- Whoever reads a comment reads its reactions.
drop policy if exists "members read comment reactions" on public.comment_reactions;
create policy "members read comment reactions" on public.comment_reactions
  for select to authenticated using (
    exists (select 1 from public.task_comments c where c.id = task_comment_id)
    or exists (select 1 from public.note_comments c where c.id = note_comment_id)
  );

-- Whoever may comment may react.
drop policy if exists "members add own comment reactions" on public.comment_reactions;
create policy "members add own comment reactions" on public.comment_reactions
  for insert to authenticated with check (
    profile_id = (select auth.uid())
    and (
      exists (
        select 1 from public.task_comments c
        where c.id = task_comment_id and public.can_edit_task(c.task_id)
      )
      or exists (select 1 from public.note_comments c where c.id = note_comment_id)
    )
  );

drop policy if exists "members remove own comment reactions" on public.comment_reactions;
create policy "members remove own comment reactions" on public.comment_reactions
  for delete to authenticated using (profile_id = (select auth.uid()));

notify pgrst, 'reload schema';

commit;
