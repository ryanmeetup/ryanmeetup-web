"use client";

import { mutate } from "@/lib/mutation-client";
import { applyNoteDraft, type NoteDraft } from "@/lib/resources/notes";
import type { Note } from "@/lib/resources/resource-types";

/** Save a note's title, body, and category. */
export async function saveNoteDraft(
  note: Note,
  draft: NoteDraft,
  demoMode: boolean,
): Promise<Note> {
  if (demoMode) return applyNoteDraft(note, draft);
  return (
    await mutate<{ note: Note }>("/api/notes", {
      method: "PATCH",
      body: JSON.stringify({
        id: note.id,
        title: draft.title.trim() || null,
        body: draft.body,
        categoryId: draft.categoryId || null,
      }),
    })
  ).note;
}
