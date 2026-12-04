import type { Metadata } from "next";
import { NotesPageClient } from "@/components/notes";
import {
  demoData,
  demoNoteComments,
  demoNotes,
} from "@/lib/workspace/demo-data";
import { noteColumns, noteCommentColumns } from "@/lib/resources/notes";
import { requireQueryData } from "@/lib/server/workspace-loader";
import {
  isWorkspaceDemo,
  loadWorkspacePage,
} from "@/lib/server/workspace-page-loader";
import { pageTitle } from "@/lib/server/instance-settings";
import { previewNotes } from "./notes-preview";

export async function generateMetadata(): Promise<Metadata> {
  return { title: { absolute: await pageTitle("Notes") } };
}

export default async function NotesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const demoMode = await isWorkspaceDemo();
  if (demoMode)
    return (
      <NotesPageClient
        initialData={demoData}
        initialNotes={demoNotes}
        comments={demoNoteComments}
        demoMode
      />
    );
  const loaded = await loadWorkspacePage(
    [
      "profiles",
      "statuses",
      "categories",
      "projects",
      "tasks",
      "taskCategories",
    ],
    { area: "notes" },
  );
  const allNotes = requireQueryData(
    "notes",
    await loaded.supabase
      .from("notes")
      .select(noteColumns)
      .order("updated_at", { ascending: false }),
  );
  const allComments = requireQueryData(
    "note comments",
    await loaded.supabase
      .from("note_comments")
      .select(noteCommentColumns)
      .order("created_at", { ascending: true }),
  );
  const { data, notes } = await previewNotes(
    loaded.supabase,
    query,
    loaded.data,
    allNotes,
  );
  const visibleNoteIds = new Set(notes.map((note) => note.id));

  return (
    <NotesPageClient
      initialData={data}
      initialNotes={notes}
      comments={allComments.filter((comment) =>
        visibleNoteIds.has(comment.note_id),
      )}
      demoMode={false}
    />
  );
}
