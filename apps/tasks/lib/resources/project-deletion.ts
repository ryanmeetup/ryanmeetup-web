import type { WorkspaceData } from "@/lib/workspace/workspace-types";

/** What happens to a project's tasks and calendar events when it is deleted. */
export type ProjectContentsChoice = "keep" | "delete";

export const isProjectContentsChoice = (
  value: unknown,
): value is ProjectContentsChoice => value === "keep" || value === "delete";

/**
 * The workspace after a project is deleted, matching the `delete_project`
 * database function: its tasks either lose their project or go with it.
 */
export function removeProject(
  data: WorkspaceData,
  projectId: string,
  contents: ProjectContentsChoice,
): WorkspaceData {
  const next: WorkspaceData = {
    ...data,
    projects: data.projects.filter((project) => project.id !== projectId),
    projectOwners: data.projectOwners.filter(
      (owner) => owner.project_id !== projectId,
    ),
    currentProfile: {
      ...data.currentProfile,
      favorite_project_ids: (
        data.currentProfile.favorite_project_ids ?? []
      ).filter((id) => id !== projectId),
    },
  };
  if (contents === "keep")
    return {
      ...next,
      tasks: data.tasks.map((task) =>
        task.project_id === projectId ? { ...task, project_id: null } : task,
      ),
    };

  const removed = new Set(
    data.tasks
      .filter((task) => task.project_id === projectId)
      .map((task) => task.id),
  );
  const survives = (item: { task_id: string | null }) =>
    !item.task_id || !removed.has(item.task_id);
  return {
    ...next,
    tasks: data.tasks.filter((task) => !removed.has(task.id)),
    subtasks: data.subtasks.filter(survives),
    comments: data.comments.filter(survives),
    activity: data.activity.filter(survives),
    attachments: data.attachments.filter(survives),
    taskAssignees: data.taskAssignees.filter(survives),
    taskLabels: data.taskLabels.filter(survives),
    taskCategories: data.taskCategories.filter(survives),
  };
}
