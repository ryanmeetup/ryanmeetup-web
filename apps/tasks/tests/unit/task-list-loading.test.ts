import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TaskListView } from "@/components/tasks/TaskListView";
import type { Task } from "@/lib/tasks/task-types";

const staleTask = {
  id: "stale-task",
  title: "A stale task title",
  status_id: "",
  project_id: null,
} as Task;

function renderList(loading: boolean) {
  return renderToStaticMarkup(
    createElement(TaskListView, {
      data: {
        assigneesByTask: new Map(),
        categories: new Map(),
        categoriesByTask: new Map(),
        profiles: new Map(),
        projects: new Map(),
        statuses: [],
        tasks: [staleTask],
      },
      loading,
      archived: true,
      onOpenTask: () => {},
      pagination: {
        page: 1,
        pageSize: 25,
        totalCount: 1,
        onPageChange: () => {},
        onPageSizeChange: () => {},
      },
      sorting: {
        value: "closed",
        onChange: () => {},
        onToggle: () => {},
      },
    }),
  );
}

describe("task list loading", () => {
  it("hides stale rows behind placeholders until loading finishes", () => {
    const loading = renderList(true);
    expect(loading).not.toContain(staleTask.title);
    expect(loading).toContain("data-task-list-skeleton");
    expect(loading).toContain('role="status">Loading tasks</span>');

    const loaded = renderList(false);
    expect(loaded).toContain(staleTask.title);
    expect(loaded).not.toContain("data-task-list-skeleton");
  });
});
