"use client";

import { useState } from "react";
import {
  Avatar,
  Button,
  Card,
  FormattedText,
  getFieldLabelClasses,
  Input,
  MetaLabel,
  ModalActions,
  RichTextarea,
  Timestamp,
} from "@ryanmeetup/ui";
import { FiEdit2 } from "react-icons/fi";
import { BackLink, EditorPageSurface, PageHeader } from "@/components/global";
import { noteTitle, type NoteDraft } from "@/lib/resources/notes";
import type {
  Category,
  Note,
  NoteComment,
  Project,
} from "@/lib/resources/resource-types";
import type { Task } from "@/lib/tasks/task-types";
import type { WorkspaceData } from "@/lib/workspace/workspace-types";
import { NoteComments } from "./NoteComments";
import { NoteLinks } from "./NoteLinks";
import { NoteActions, NoteCategory } from "./NoteItemParts";
import { NoteCategorySelect } from "./NoteCategorySelect";
import type { NoteActionHandlers } from "./useNoteActions";

/** A note read or edited in place, with its comment thread. */
export function NoteDetail({
  note,
  actions,
  category,
  categories,
  profiles,
  demoMode,
  editing,
  setEditing,
  convertedTask,
  convertedProject,
  comments,
  currentProfileId,
  onCommentsChange,
  onSave,
}: {
  note: Note;
  actions: NoteActionHandlers;
  category: Category | null;
  categories: Category[];
  profiles: WorkspaceData["profiles"];
  demoMode: boolean;
  editing: boolean;
  setEditing: (editing: boolean) => void;
  convertedTask?: Task;
  convertedProject?: Project;
  comments: NoteComment[];
  currentProfileId: string;
  onCommentsChange: (update: (current: NoteComment[]) => NoteComment[]) => void;
  onSave: (draft: NoteDraft) => Promise<boolean>;
}) {
  const [title, setTitle] = useState(note.title ?? "");
  const [body, setBody] = useState(note.body);
  const [categoryId, setCategoryId] = useState(note.category_id ?? "");
  const [saving, setSaving] = useState(false);
  const author = profiles.find((profile) => profile.id === note.created_by);
  const formId = `edit-note-form-${note.id}`;
  const archived = Boolean(note.archived_at);
  const changed =
    title.trim() !== (note.title ?? "") ||
    body !== note.body ||
    categoryId !== (note.category_id ?? "");

  function startEditing() {
    setTitle(note.title ?? "");
    setBody(note.body);
    setCategoryId(note.category_id ?? "");
    setEditing(true);
  }

  async function save() {
    if (!title.trim() || !body.trim() || saving) return;
    setSaving(true);
    const saved = await onSave({ title, body, categoryId });
    setSaving(false);
    if (saved) setEditing(false);
  }

  if (editing)
    return (
      <EditorPageSurface
        parents={[{ href: "/notes", title: "Notes" }]}
        crumb={{ title: noteTitle(note) }}
        title={`Edit ${noteTitle(note)}`}
        actions={
          <ModalActions
            cancelLabel="Cancel"
            confirmDisabled={!title.trim() || !body.trim() || !changed}
            confirmForm={formId}
            confirmLabel="Save note"
            onCancel={() => setEditing(false)}
            pending={saving}
            pendingLabel="Saving…"
          />
        }
      >
        <form
          id={formId}
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <Input
            label="Note title"
            name={`note-title-${note.id}`}
            placeholder="Give this note a clear title"
            value={title}
            maxLength={200}
            disabled={saving}
            required
            autoFocus
            onChange={(event) => setTitle(event.target.value)}
          />
          <div className="flex flex-col gap-2">
            <label
              htmlFor={`note-body-${note.id}`}
              className={getFieldLabelClasses()}
            >
              Note{" "}
              <span className="text-red-500" aria-hidden="true">
                *
              </span>
            </label>
            <RichTextarea
              id={`note-body-${note.id}`}
              aria-label="Note"
              aria-required="true"
              required
              name={`note-body-${note.id}`}
              value={body}
              rows={10}
              maxLength={10000}
              disabled={saving}
              onChange={(event) => setBody(event.target.value)}
            />
            <p className="text-xs text-black/70 dark:text-white/70">
              Format with headings, lists, links, and other Markdown.
            </p>
          </div>
          <NoteCategorySelect
            categories={categories}
            value={categoryId}
            onChange={setCategoryId}
            disabled={saving}
          />
        </form>
      </EditorPageSurface>
    );

  return (
    <div className="mx-auto w-full max-w-3xl min-w-0 space-y-6">
      <div className="min-w-0 space-y-2">
        {/* The actions share the back link's row, leaving the title the
            full width of the column. */}
        <div className="flex items-center justify-between gap-4">
          <BackLink href="/notes" title="Notes" />
          <div className="flex shrink-0 items-center gap-2">
            {!archived && (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="whitespace-nowrap"
                leftIcon={<FiEdit2 aria-hidden />}
                disabled={actions.disabled}
                onClick={startEditing}
              >
                Edit note
              </Button>
            )}
            <NoteActions {...actions} note={note} onPage />
          </div>
        </div>
        <PageHeader title={noteTitle(note)} />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs text-black/70 dark:text-white/70">
          <NoteCategory category={category} />
          <span className="inline-flex items-center gap-2 font-semibold">
            <Avatar
              name={author?.full_name ?? "Unknown teammate"}
              src={author?.avatar_url}
              size="xs"
            />
            {author?.full_name ?? "Unknown teammate"}
          </span>
          <Timestamp icon label="Updated" value={note.updated_at} />
        </div>
      </div>
      <Card size="lg" className="min-w-0 space-y-5">
        <div>
          <MetaLabel as="h2">Description</MetaLabel>
          <FormattedText
            text={note.body}
            className="mt-3 min-w-0 text-base leading-7 break-words text-black/80 dark:text-white/80"
          />
        </div>
        <NoteLinks
          note={note}
          convertedTask={convertedTask}
          convertedProject={convertedProject}
        />
      </Card>
      <NoteComments
        noteId={note.id}
        comments={comments}
        currentProfileId={currentProfileId}
        profiles={profiles}
        demoMode={demoMode}
        onChange={onCommentsChange}
      />
    </div>
  );
}
