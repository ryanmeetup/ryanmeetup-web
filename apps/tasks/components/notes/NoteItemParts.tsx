"use client";

import Link from "next/link";
import {
  Avatar,
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuItems,
  DropdownMenuSeparator,
  Timestamp,
} from "@ryanmeetup/ui";
import {
  FiArchive,
  FiBriefcase,
  FiCheck,
  FiEdit2,
  FiMessageSquare,
  FiRotateCcw,
  FiTrash2,
} from "react-icons/fi";
import { PageMenuButton, ResponsiveTableMenuButton } from "@/components/global";
import { noteEditPath, notePath, noteTitle } from "@/lib/resources/notes";
import type { Category, Note, Project } from "@/lib/resources/resource-types";
import type { Task } from "@/lib/tasks/task-types";
import type { WorkspaceData } from "@/lib/workspace/workspace-types";

export type NoteItemProps = {
  note: Note;
  category: Category | null;
  profiles: WorkspaceData["profiles"];
  canConvertToProject: boolean;
  commentCount: number;
  convertedTask?: Task;
  convertedProject?: Project;
  onArchive: (note: Note) => void;
  onConvert: (note: Note) => void;
  onConvertToProject: (note: Note) => void;
  onDelete: (note: Note) => void;
  disabled?: boolean;
};

export type NoteActionsProps = Pick<
  NoteItemProps,
  | "note"
  | "canConvertToProject"
  | "onArchive"
  | "onConvert"
  | "onConvertToProject"
  | "onDelete"
  | "disabled"
> & {
  /** The note's own page, which has its Edit button beside this menu. */
  onPage?: boolean;
};

export function NoteTitle({ note }: Pick<NoteItemProps, "note">) {
  return (
    <h3 className="text-card-title font-semibold wrap-anywhere">
      <Link
        href={notePath(note.id)}
        className="rounded underline decoration-black/25 decoration-1 underline-offset-4 transition-colors hover:decoration-current focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none dark:decoration-white/30 dark:focus-visible:ring-white/30"
      >
        {noteTitle(note)}
      </Link>
    </h3>
  );
}

export function NoteActions({
  note,
  canConvertToProject,
  onPage = false,
  onArchive,
  onConvert,
  onConvertToProject,
  onDelete,
  disabled,
}: NoteActionsProps) {
  const title = noteTitle(note);
  const archived = Boolean(note.archived_at);
  const convertible =
    !note.converted_task_id && !note.converted_project_id && !archived;
  return (
    <DropdownMenu>
      {onPage ? (
        <PageMenuButton
          label={`More actions for “${title}”`}
          disabled={disabled}
        />
      ) : (
        <ResponsiveTableMenuButton
          label={`More actions for “${title}”`}
          disabled={disabled}
        />
      )}
      <DropdownMenuItems align="end">
        {convertible && (
          <>
            <DropdownMenuItem onClick={() => onConvert(note)}>
              <FiCheck aria-hidden /> Convert to task
            </DropdownMenuItem>
            {canConvertToProject && (
              <DropdownMenuItem onClick={() => onConvertToProject(note)}>
                <FiBriefcase aria-hidden /> Convert to project
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
          </>
        )}
        {!archived && !onPage && (
          <DropdownMenuItem.Link href={noteEditPath(note.id)}>
            <FiEdit2 aria-hidden /> Edit note
          </DropdownMenuItem.Link>
        )}
        <DropdownMenuItem onClick={() => onArchive(note)}>
          {archived ? <FiRotateCcw aria-hidden /> : <FiArchive aria-hidden />}
          {archived ? "Restore note" : "Archive note"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem destructive onClick={() => onDelete(note)}>
          <FiTrash2 aria-hidden /> Delete note
        </DropdownMenuItem>
      </DropdownMenuItems>
    </DropdownMenu>
  );
}

/** The category as a chip as tall as the card's menu button beside it. */
export function NoteCategoryBadge({
  category,
}: Pick<NoteItemProps, "category">) {
  const color = category?.color ?? "#8a8a8a";
  return (
    <span
      className="inline-flex h-8 min-w-0 items-center gap-2 rounded-full border px-3 text-sm font-semibold text-black/80 dark:text-white/80"
      style={{ borderColor: `${color}99`, backgroundColor: `${color}12` }}
    >
      <i
        aria-hidden
        className="h-2 w-2 shrink-0 rounded-full ring-1 ring-black/10 dark:ring-white/15"
        style={{ backgroundColor: color }}
      />
      <span className="truncate">{category?.name ?? "Uncategorized"}</span>
    </span>
  );
}

export function NoteCategory({ category }: Pick<NoteItemProps, "category">) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2 text-xs font-semibold text-black/70 dark:text-white/70">
      <i
        aria-hidden
        className="h-2 w-2 shrink-0 rounded-full ring-1 ring-black/10 dark:ring-white/15"
        style={{ backgroundColor: category?.color ?? "#8a8a8a" }}
      />
      <span className="wrap-anywhere">{category?.name ?? "Uncategorized"}</span>
    </span>
  );
}

export function NoteAuthor({
  note,
  profiles,
}: Pick<NoteItemProps, "note" | "profiles">) {
  const author = profiles.find((profile) => profile.id === note.created_by);
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <Avatar
        name={author?.full_name ?? "Unknown teammate"}
        src={author?.avatar_url}
        size="sm"
      />
      <div className="min-w-0">
        <p className="text-xs font-semibold wrap-anywhere">
          {author?.full_name ?? "Unknown teammate"}
        </p>
        <p className="mt-0.5 text-xs text-black/70 dark:text-white/70">
          <Timestamp
            icon
            label="Updated"
            format="short"
            value={note.updated_at}
          />
        </p>
      </div>
    </div>
  );
}

export function NoteCommentCount({
  commentCount,
}: Pick<NoteItemProps, "commentCount">) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap text-black/70 dark:text-white/70">
      <FiMessageSquare className="shrink-0" aria-hidden />
      {commentCount}
      <span className="sr-only">
        {commentCount === 1 ? "comment" : "comments"}
      </span>
    </span>
  );
}
