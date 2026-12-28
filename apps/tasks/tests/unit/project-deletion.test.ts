import { describe, expect, it } from "vitest";
import { removeProject } from "@/lib/resources/project-deletion";
import { demoData } from "@/lib/workspace/demo-data";

const projectId = demoData.tasks.find((task) => task.project_id)!.project_id!;
const inProject = demoData.tasks.filter(
  (task) => task.project_id === projectId,
);
const ids = new Set(inProject.map((task) => task.id));

describe("removing a project from the workspace", () => {
  it("keeps its tasks without a project", () => {
    const next = removeProject(demoData, projectId, "keep");

    expect(next.projects.some(({ id }) => id === projectId)).toBe(false);
    expect(next.tasks).toHaveLength(demoData.tasks.length);
    expect(
      next.tasks
        .filter(({ id }) => ids.has(id))
        .every((task) => task.project_id === null),
    ).toBe(true);
    expect(next.comments).toEqual(demoData.comments);
  });

  it("deletes its tasks and their records, and nothing else", () => {
    const next = removeProject(demoData, projectId, "delete");

    expect(next.tasks).toEqual(demoData.tasks.filter(({ id }) => !ids.has(id)));
    for (const key of [
      "subtasks",
      "comments",
      "attachments",
      "taskAssignees",
      "taskCategories",
    ] as const)
      expect(next[key].some((item) => ids.has(item.task_id))).toBe(false);
  });
});
