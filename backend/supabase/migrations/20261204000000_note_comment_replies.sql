-- Replies to note comments, shaped like replies to task comments: a reply
-- belongs to the same note as its parent, and outlives it as a top-level
-- comment when the parent is deleted.
begin;

alter table public.note_comments add column if not exists parent_id uuid;

alter table public.note_comments
  drop constraint if exists note_comments_parent_note_fkey;
alter table public.note_comments
  drop constraint if exists note_comments_id_note_id_key;
alter table public.note_comments
  add constraint note_comments_id_note_id_key unique (id, note_id);
alter table public.note_comments
  add constraint note_comments_parent_note_fkey
  foreign key (parent_id, note_id)
  references public.note_comments (id, note_id)
  on delete set null (parent_id);

create index if not exists note_comments_parent_id_idx
  on public.note_comments (parent_id, created_at);

notify pgrst, 'reload schema';

commit;
