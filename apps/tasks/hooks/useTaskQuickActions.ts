"use client";

import { useRef, useState } from "react";
import { toast } from "@ryanmeetup/ui";
import type { WorkspaceData } from "@/lib/workspace/workspace-types";
import type { createTaskMutationService } from "@/lib/tasks/task-mutations";
import type { Priority } from "@/lib/tasks/task-types";
import { taskDraftFromTask } from "@/lib/tasks/task-draft-factory";
import { errorMessage } from "@/lib/presentation";

export function useTaskQuickActions({
  getData,
  mutations,
}: {
  getData: () => WorkspaceData;
  mutations: ReturnType<typeof createTaskMutationService>;
}) {
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(new Set());
  const inFlight = useRef(new Set<string>());
  async function update(
    id: string,
    change: { priority?: Priority; assignToMe?: boolean },
  ) {
    const data = getData();
    if (data.accessPreview || inFlight.current.has(id)) return false;
    const task = data.tasks.find((item) => item.id === id);
    if (!task) return false;
    const assignees = data.taskAssignees
      .filter((item) => item.task_id === id)
      .map((item) => item.profile_id);
    const draft = taskDraftFromTask(
      task,
      data.taskCategories
        .filter((item) => item.task_id === id)
        .map((item) => item.category_id),
      assignees,
    );
    inFlight.current.add(id);
    setPendingIds(new Set(inFlight.current));
    try {
      const saved = await mutations.save(
        {
          ...draft,
          ...(change.priority ? { priority: change.priority } : {}),
          assignee_ids: change.assignToMe
            ? [...new Set([...assignees, data.currentProfile.id])]
            : assignees,
        },
        task,
      );
      mutations.applySaved(saved, true);
      toast.success(
        change.assignToMe ? "Task assigned to you." : "Task priority updated.",
      );
      return true;
    } catch (error) {
      toast.error(errorMessage(error, "The task could not be updated."));
      return false;
    } finally {
      inFlight.current.delete(id);
      setPendingIds(new Set(inFlight.current));
    }
  }
  return { pendingIds, update };
}
