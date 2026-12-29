import type { SupabaseClient } from "@supabase/supabase-js";
import {
  TASK_ASSIGNEE_COLUMNS,
  TASK_CATEGORY_COLUMNS,
  TASK_COLUMNS,
} from "@/lib/workspace/database-shapes";
import type { SavedTask } from "./task-mutations";
import type { Task } from "./task-types";

/**
 * One task as it is saved right now, or null when it was deleted or the
 * reader lost access. Throws when it could not be read.
 */
export async function loadLatestTask(
  supabase: SupabaseClient,
  id: string,
  signal: AbortSignal,
): Promise<SavedTask | null> {
  const [task, assignees, categories] = await Promise.all([
    supabase
      .from("tasks")
      .select(TASK_COLUMNS)
      .eq("id", id)
      .abortSignal(signal)
      .maybeSingle(),
    supabase
      .from("task_assignees")
      .select(TASK_ASSIGNEE_COLUMNS)
      .eq("task_id", id)
      .abortSignal(signal),
    supabase
      .from("task_categories")
      .select(TASK_CATEGORY_COLUMNS)
      .eq("task_id", id)
      .abortSignal(signal),
  ]);
  const error = task.error ?? assignees.error ?? categories.error;
  if (error) throw error;
  if (!task.data) return null;
  return {
    task: task.data as unknown as Task,
    assignees: (assignees.data ?? []) as unknown as SavedTask["assignees"],
    categories: (categories.data ?? []) as unknown as SavedTask["categories"],
  };
}
