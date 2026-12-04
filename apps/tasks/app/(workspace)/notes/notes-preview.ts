import { notFound } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  ACCESS_PREVIEW_PARAM,
  applyAccessPreview,
  notesForPreview,
  USER_ACCESS_PREVIEW_PARAM,
} from "@/lib/access/access-preview";
import { canViewWorkspaceArea } from "@/lib/access/workspace-areas";
import type { Note } from "@/lib/resources/resource-types";
import { resolveAccessPreview } from "@/lib/server/access-preview";
import { requireQueryData } from "@/lib/server/workspace-loader";
import type { WorkspaceData } from "@/lib/workspace/workspace-types";

/**
 * Narrows the workspace and its notes to an owner's requested access preview,
 * for the notes list and a note's own page. Returns both unchanged when no
 * preview applies.
 */
export async function previewNotes(
  supabase: SupabaseClient,
  query: Record<string, string | string[] | undefined>,
  data: WorkspaceData,
  notes: Note[],
): Promise<{ data: WorkspaceData; notes: Note[] }> {
  const group = query[ACCESS_PREVIEW_PARAM];
  const user = query[USER_ACCESS_PREVIEW_PARAM];
  const groupId = typeof group === "string" ? group : undefined;
  const userName = typeof user === "string" ? user : undefined;
  if (!groupId && !userName) return { data, notes };

  const isOwner = requireQueryData(
    "owner access",
    await supabase.rpc("is_app_owner"),
  );
  if (!isOwner) return { data, notes };
  const resolved = await resolveAccessPreview(supabase, {
    groupId,
    userName,
    allProjectIds: data.projects.map((project) => project.id),
  });
  if (!resolved) return { data, notes };

  const previewed = applyAccessPreview(
    data,
    resolved.preview,
    resolved.projectIds,
  );
  // Previewing a group that cannot reach this page must answer the way the
  // member does, the way a task outside the preview's projects already 404s.
  if (!canViewWorkspaceArea(previewed.accessibleAreas, "notes")) notFound();
  return { data: previewed, notes: notesForPreview(notes, resolved.preview) };
}
