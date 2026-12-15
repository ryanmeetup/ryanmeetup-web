"use client";

import type { Dispatch, SetStateAction } from "react";
import type { TaskActivity } from "@/lib/activity/activity-types";
import type { Task } from "@/lib/tasks/task-types";
import type { WorkspaceData } from "@/lib/workspace/workspace-types";
import { useTaskAttachments } from "./useTaskAttachments";
import { useTaskChecklist } from "./useTaskChecklist";
import { useTaskComments } from "./useTaskComments";
import { useTaskDetailData } from "./useTaskDetailData";

/**
 * Everything the task page's detail cards share: the rows loaded once for
 * all of them, and one controller per section.
 *
 * Created once by the page, so the checklist, comments, and attachments each
 * have a single owner however the page lays its cards out.
 */
export function useTaskDetailSections({
  task,
  data,
  demoMode,
  setData,
}: {
  task: Task;
  data: WorkspaceData;
  demoMode: boolean;
  setData: Dispatch<SetStateAction<WorkspaceData>>;
}) {
  /**
   * Demo mode has no save transaction to write an audit row, so it records its
   * own to keep the activity panel aligned with the server-backed path.
   */
  async function recordActivity(action: string) {
    const entry: TaskActivity = {
      id: crypto.randomUUID(),
      task_id: task.id,
      actor_id: data.currentProfile.id,
      action,
      details: {},
      created_at: new Date().toISOString(),
    };
    setData((current) => ({
      ...current,
      activity: [entry, ...current.activity],
    }));
  }

  const context = { task, data, demoMode, setData, recordActivity };
  return {
    details: useTaskDetailData(context),
    checklist: useTaskChecklist(context),
    comments: useTaskComments(context),
    // Pasting a file anywhere on the task page attaches it.
    attachments: useTaskAttachments({ ...context, pasteEnabled: true }),
  };
}

export type TaskDetailSections = ReturnType<typeof useTaskDetailSections>;
