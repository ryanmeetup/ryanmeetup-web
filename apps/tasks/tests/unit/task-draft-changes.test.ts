import { describe, expect, it } from "vitest";
import { taskDraftFingerprint } from "@/lib/tasks/task-draft-changes";
import { emptyTaskDraft } from "@/lib/tasks/task-draft-factory";
import { demoData } from "@/lib/workspace/demo-data";

const draft = {
  ...emptyTaskDraft("todo", demoData.currentProfile),
  description: "",
  title: "Plan launch",
  assignee_ids: ["one", "two"],
  category_ids: ["events", "operations"],
  category_tags: { events: ["Chicago", "Launch"], operations: ["Follow-up"] },
};

describe("task draft changes", () => {
  it("ignores set ordering and empty tag groups", () => {
    expect(
      taskDraftFingerprint({
        ...draft,
        assignee_ids: ["two", "one"],
        category_ids: ["operations", "events"],
        category_tags: {
          operations: ["Follow-up"],
          empty: [],
          events: ["Launch", "Chicago"],
        },
      }),
    ).toBe(taskDraftFingerprint(draft));
  });
  it("detects edits, including moving the same tag between categories", () => {
    for (const changed of [
      { ...draft, title: "New title" },
      { ...draft, status_reason: "No longer needed" },
      {
        ...draft,
        category_tags: {
          events: ["Chicago"],
          operations: ["Follow-up", "Launch"],
        },
      },
    ])
      expect(taskDraftFingerprint(changed)).not.toBe(
        taskDraftFingerprint(draft),
      );
  });
  it("recognizes a reverted edit", () => {
    const original = taskDraftFingerprint(draft);
    const edited = { ...draft, description: "Temporary edit" };
    expect(taskDraftFingerprint(edited)).not.toBe(original);
    edited.description = draft.description;
    expect(taskDraftFingerprint(edited)).toBe(original);
  });
  it("treats empty optional descriptions as unchanged", () => {
    expect(taskDraftFingerprint({ ...draft, description: null })).toBe(
      taskDraftFingerprint({ ...draft, description: "" }),
    );
  });
});
