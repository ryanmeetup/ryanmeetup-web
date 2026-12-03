import { taskChangeSnapshot } from "@/lib/activity/task-change-summary";
import type { TaskDraft } from "./task-mutations";

/** Set order is not an edit; the category owning each tag still matters. */
export function taskDraftFingerprint(draft: TaskDraft) {
  return JSON.stringify({
    ...taskChangeSnapshot(draft),
    description: draft.description ?? "",
    category_tags: Object.fromEntries(
      Object.entries(draft.category_tags)
        .filter(([, tags]) => tags.length > 0)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([category, tags]) => [category, [...tags].sort()]),
    ),
    status_reason: draft.status_reason,
  });
}
