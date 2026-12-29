import type { TaskDraft } from "./task-mutations";

/** Fields that only make sense together are kept or replaced together. */
const FIELD_GROUPS: [label: string, keys: (keyof TaskDraft)[]][] = [
  ["Title", ["title"]],
  ["Description", ["description"]],
  ["Status", ["status_id"]],
  ["Priority", ["priority"]],
  ["Project", ["project_id"]],
  ["Categories and tags", ["category_ids", "category_tags"]],
  ["Assignees", ["assignee_ids"]],
  ["Reported by", ["reported_by"]],
  ["Start date", ["start_date"]],
  ["Due date", ["due_date", "due_time"]],
  ["Reminder", ["reminder_at"]],
];

/** Order, blank text, and empty tag groups are not differences. */
function comparable(value: TaskDraft[keyof TaskDraft]): unknown {
  if (Array.isArray(value)) return [...value].sort();
  if (value && typeof value === "object")
    return Object.entries(value)
      .filter(([, tags]) => tags.length)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([category, tags]) => [category, [...tags].sort()]);
  return value ?? "";
}

export type TaskDraftMerge = {
  draft: TaskDraft;
  /** Fields that took the newer saved value. */
  updated: string[];
  /** Fields changed in both places, where the unsaved edit was kept. */
  kept: string[];
};

/**
 * Brings an open editor up to date with the saved task. `base` is what the
 * editor started from, so a field only counts as edited when it differs from
 * that; every other field follows `saved`.
 */
export function mergeTaskDraft(
  base: TaskDraft,
  mine: TaskDraft,
  saved: TaskDraft,
): TaskDraftMerge {
  const draft: TaskDraft = { ...saved, status_reason: "" };
  const updated: string[] = [];
  const kept: string[] = [];
  for (const [label, keys] of FIELD_GROUPS) {
    const same = (left: TaskDraft, right: TaskDraft) =>
      keys.every(
        (key) =>
          JSON.stringify(comparable(left[key])) ===
          JSON.stringify(comparable(right[key])),
      );
    if (same(mine, saved)) continue;
    if (same(mine, base)) {
      updated.push(label);
      continue;
    }
    for (const key of keys) Object.assign(draft, { [key]: mine[key] });
    if (label === "Status") draft.status_reason = mine.status_reason;
    if (!same(base, saved)) kept.push(label);
  }
  return { draft, updated, kept };
}
