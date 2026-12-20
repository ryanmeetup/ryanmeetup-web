"use client";

import { useState } from "react";
import { useQueryParamState, useSearchFilter } from "@ryanmeetup/hooks";
import {
  Button,
  DropdownSelect,
  EmptyState,
  FilterBar,
  ManagementSurface,
  PendingResults,
  SearchInput,
  toast,
} from "@ryanmeetup/ui";
import { FiArchive, FiFileText, FiPlus, FiSearch, FiX } from "react-icons/fi";
import {
  CountBadge,
  ResponsiveTable,
  WorkspacePageShell,
} from "@/components/global";
import {
  filterNotes,
  groupNotesByCategory,
  isNoteSort,
  noteSorts,
  noteTitle,
  sortNotes,
  type NoteDraft,
  type NoteSort,
} from "@/lib/resources/notes";
import type { Note, NoteComment } from "@/lib/resources/resource-types";
import type { WorkspaceData } from "@/lib/workspace/workspace-types";
import { mutate } from "@/lib/mutation-client";
import { archiveFilter } from "@/lib/resources/resource-management";
import { NoteRow, noteColumns } from "./NoteRow";
import { NoteCard } from "./NoteCard";
import { NoteActionDialogs } from "./NoteActionDialogs";
import { useNoteActions } from "./useNoteActions";
import { useNotesView } from "./useNotesView";
import { NewNoteModal } from "./NewNoteModal";
import { errorMessage } from "@/lib/presentation";
export function NotesPageClient({
  initialData,
  initialNotes,
  comments,
  demoMode,
}: {
  initialData: WorkspaceData;
  initialNotes: Note[];
  comments: NoteComment[];
  demoMode: boolean;
}) {
  const [data, setData] = useState(initialData);
  const [notes, setNotes] = useState(initialNotes);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [creatingNote, setCreatingNote] = useState(false);
  const [noteStatusParam, setNoteStatus] = useQueryParamState(
    "note-status",
    "active",
  );
  const [noteCategoryParam, setNoteCategory] = useQueryParamState(
    "note-category",
    "all",
  );
  const [noteSortParam, setNoteSort] = useQueryParamState(
    "note-sort",
    "updated",
  );
  const noteSort: NoteSort = isNoteSort(noteSortParam)
    ? noteSortParam
    : "updated";
  const [noteView, setNoteView] = useNotesView();
  const cardsView = noteView === "cards";
  const NoteItem = cardsView ? NoteCard : NoteRow;
  const showArchived = archiveFilter(noteStatusParam) === "archived";
  const noteActions = useNoteActions({
    demoMode,
    canConvertToProject: demoMode || data.currentProfile.app_role === "owner",
    onUpdate: (updated) =>
      setNotes((current) =>
        current.map((note) => (note.id === updated.id ? updated : note)),
      ),
    onRemove: (removed) =>
      setNotes((current) => current.filter((note) => note.id !== removed.id)),
  });

  async function createNote({ title, body, categoryId }: NoteDraft) {
    if (!title.trim() || !body.trim()) return false;
    try {
      const note: Note = demoMode
        ? {
            id: crypto.randomUUID(),
            title: title.trim(),
            body: body.trim(),
            created_by: data.currentProfile.id,
            category_id: categoryId || null,
            converted_task_id: null,
            converted_project_id: null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            archived_at: null,
          }
        : (
            await mutate<{ note: Note }>("/api/notes", {
              method: "POST",
              body: JSON.stringify({ title, body, categoryId }),
            })
          ).note;
      setNotes((current) => [note, ...current]);
      toast.success("Note saved.");
      return true;
    } catch (error) {
      toast.error(errorMessage(error, "The note could not be saved."));
      return false;
    }
  }

  const activeNotes = filterNotes(notes, showArchived);
  const noteGroups = groupNotesByCategory(activeNotes, data.categories);
  const selectedGroup = noteGroups.find((group) => {
    if (!group.category) return noteCategoryParam === "uncategorized";
    return (
      group.category.name === noteCategoryParam ||
      group.category.id === noteCategoryParam
    );
  });
  const categoryNotes = sortNotes(
    noteCategoryParam === "all" ? activeNotes : (selectedGroup?.notes ?? []),
    noteSort,
    data.categories,
  );
  const authorNames = new Map(
    data.profiles.map((profile) => [profile.id, profile.full_name ?? ""]),
  );
  // Keep the placeholder in step with these fields.
  const {
    query,
    setQuery,
    filtered: visibleNotes,
    isPending: searchPending,
  } = useSearchFilter({
    data: categoryNotes,
    buildHaystack: (note: Note) =>
      [noteTitle(note), note.body, authorNames.get(note.created_by ?? "") ?? ""]
        .join(" ")
        .toLowerCase(),
    queryParam: "note-search",
  });
  const noteItems = visibleNotes.map((note) => {
    const item = (
      <NoteItem
        key={note.id}
        note={note}
        category={
          data.categories.find(
            (category) => category.id === note.category_id,
          ) ?? null
        }
        profiles={data.profiles}
        {...noteActions.menuActions}
        commentCount={
          comments.filter((comment) => comment.note_id === note.id).length
        }
        convertedTask={data.tasks.find(
          (task) => task.id === note.converted_task_id,
        )}
        convertedProject={data.projects.find(
          (project) => project.id === note.converted_project_id,
        )}
      />
    );
    return cardsView ? (
      <li key={note.id} className="min-w-0">
        {item}
      </li>
    ) : (
      item
    );
  });

  const viewSelect = (
    <DropdownSelect
      label="View"
      variant="compact"
      className="w-full sm:w-auto"
      value={cardsView ? "cards" : "table"}
      onChange={setNoteView}
      options={[
        { label: "Cards", value: "cards" },
        { label: "Table", value: "table" },
      ]}
    />
  );

  return (
    <>
      <WorkspacePageShell
        data={data}
        setData={setData}
        demoMode={demoMode}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        contentClassName="p-3 sm:p-6 lg:p-6 xl:p-8"
      >
        <ManagementSurface
          title={
            <>
              Notes <CountBadge size="lg">{activeNotes.length}</CountBadge>
            </>
          }
          description="Catch quick thoughts before they escape. When an idea becomes real work, turn it into a task."
          actions={
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="w-full sm:w-auto"
                onClick={() =>
                  setNoteStatus(showArchived ? "active" : "archived")
                }
              >
                {showArchived ? "View active" : "View archive"}
              </Button>
              <Button
                type="button"
                size="sm"
                className="w-full sm:w-auto"
                leftIcon={<FiPlus aria-hidden />}
                onClick={() => setCreatingNote(true)}
              >
                New note
              </Button>
            </div>
          }
        >
          <section
            className="@container"
            aria-label={showArchived ? "Archived notes" : "Notes"}
          >
            {/* Only the archive needs saying; the page title already names active notes. */}
            {showArchived && (
              <h2 className="mb-4 text-sm font-semibold tracking-caps uppercase">
                Archived notes
              </h2>
            )}

            {/* The view applies to the empty state too, so it stays without notes. */}
            {activeNotes.length > 0 ? (
              <FilterBar
                inlineFrom="xl"
                className="mb-4"
                search={
                  <SearchInput
                    label="Search notes"
                    name="note-search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search by title, details, or author..."
                    pending={searchPending}
                    pendingLabel="Loading note results"
                  />
                }
                actions={
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <DropdownSelect
                      label="Category"
                      variant="compact"
                      className="w-full sm:w-auto"
                      active={noteCategoryParam !== "all"}
                      value={
                        selectedGroup
                          ? (selectedGroup.category?.name ?? "uncategorized")
                          : "all"
                      }
                      onChange={setNoteCategory}
                      options={[
                        {
                          label: `All categories (${activeNotes.length})`,
                          value: "all",
                        },
                        ...noteGroups.map((group) => ({
                          label: `${group.category?.name ?? "Uncategorized"} (${group.notes.length})`,
                          value: group.category?.name ?? "uncategorized",
                          color: group.category?.color ?? "#8a8a8a",
                        })),
                      ]}
                    />
                    <DropdownSelect
                      label="Sort"
                      variant="compact"
                      className="w-full sm:w-auto"
                      value={noteSort}
                      onChange={setNoteSort}
                      options={Object.entries(noteSorts).map(
                        ([value, label]) => ({ value, label }),
                      )}
                    />
                    {viewSelect}
                  </div>
                }
              />
            ) : (
              <div className="mb-4 flex">{viewSelect}</div>
            )}

            {activeNotes.length ? (
              <div>
                <PendingResults pending={searchPending} label="Loading notes">
                  {visibleNotes.length ? (
                    cardsView ? (
                      <ul
                        aria-label="Note cards"
                        className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3"
                      >
                        {noteItems}
                      </ul>
                    ) : (
                      <ResponsiveTable
                        caption={showArchived ? "Archived notes" : "Notes"}
                        columns={noteColumns}
                        layout="auto"
                      >
                        {noteItems}
                      </ResponsiveTable>
                    )
                  ) : (
                    <EmptyState
                      icon={<FiSearch />}
                      message="No notes match"
                      description="Try another phrase or category, or clear your filters to see all notes."
                      action={
                        <Button
                          size="sm"
                          variant="secondary"
                          leftIcon={<FiX aria-hidden />}
                          onClick={() => {
                            setQuery("");
                            setNoteCategory("all");
                          }}
                        >
                          View all notes
                        </Button>
                      }
                    />
                  )}
                </PendingResults>
              </div>
            ) : (
              <EmptyState
                icon={showArchived ? <FiArchive /> : <FiFileText />}
                message={
                  showArchived ? "Nothing archived" : "No loose thoughts yet"
                }
                description={
                  showArchived
                    ? "Archived notes will wait here."
                    : "Capture an idea now. Turn it into a task or project when it’s ready."
                }
                action={
                  showArchived ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      leftIcon={<FiFileText aria-hidden />}
                      onClick={() => setNoteStatus("active")}
                    >
                      View active notes
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      leftIcon={<FiPlus aria-hidden />}
                      onClick={() => setCreatingNote(true)}
                    >
                      New note
                    </Button>
                  )
                }
              />
            )}
          </section>
        </ManagementSurface>
      </WorkspacePageShell>

      <NewNoteModal
        open={creatingNote}
        setOpen={setCreatingNote}
        categories={data.categories}
        onCreate={createNote}
      />

      <NoteActionDialogs
        actions={noteActions}
        data={data}
        setData={setData}
        demoMode={demoMode}
      />
    </>
  );
}
