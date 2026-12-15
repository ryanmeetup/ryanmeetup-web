import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ActivityRows } from "@/components/activity/ActivityRows";
import { TaskActivityPanel } from "@/components/tasks/TaskActivityPanel";
import type {
  ActivityDescription,
  ActivityPresentationRow,
} from "@/lib/activity/activity-presentation";
import type { TaskActivity } from "@/lib/activity/activity-types";

const staleItem = {
  id: "stale-event",
  task_id: "stale-task",
  actor_id: null,
  action: "left a stale note",
  details: {},
  created_at: "2026-09-01T12:00:00.000Z",
} as unknown as TaskActivity;

const staleRow: ActivityPresentationRow = {
  item: staleItem,
  actorName: "Stale Actor",
  resourceName: "A stale item",
  changes: [],
  description: {
    kind: "label",
    label: "A stale event",
  } as unknown as ActivityDescription,
};

function renderRows(loading: boolean) {
  return renderToStaticMarkup(
    createElement(ActivityRows, {
      emptyMessage: "No activity yet.",
      loading,
      rows: [staleRow],
      showProject: true,
    }),
  );
}

describe("activity feed loading", () => {
  it("replaces stale rows with placeholders", () => {
    const markup = renderRows(true);

    expect(markup).not.toContain(staleRow.actorName);
    expect(markup).not.toContain("No activity yet.");
    expect(markup).toContain("data-activity-skeleton");
    expect(markup).toContain('role="status">Loading activity</span>');
    expect(markup).toContain('aria-busy="true"');
  });

  it("shows the rows once loaded", () => {
    const markup = renderRows(false);

    expect(markup).toContain(staleRow.actorName);
    expect(markup).not.toContain("data-activity-skeleton");
    expect(markup).not.toContain('role="status"');
  });
});

describe("task history loading", () => {
  function renderPanel(loading: boolean, loadingFirstPage: boolean) {
    return renderToStaticMarkup(
      createElement(TaskActivityPanel, {
        activity: [staleItem],
        total: 1,
        hasMore: true,
        loading,
        loadingFirstPage,
        lookups: { categories: [], profiles: [], projects: [], statuses: [] },
        onLoadMore: () => {},
        pageLayout: true,
      }),
    );
  }

  it("replaces cached entries with placeholders while the first page loads", () => {
    const markup = renderPanel(true, true);

    expect(markup).not.toContain(staleItem.action);
    expect(markup).toContain("data-task-activity-skeleton");
    expect(markup).toContain('role="status">Loading task history</span>');
  });

  it("keeps the history visible while older activity loads", () => {
    const markup = renderPanel(true, false);

    expect(markup).toContain(staleItem.action);
    expect(markup).not.toContain("data-task-activity-skeleton");
    expect(markup).toContain('aria-busy="true"');
  });
});
