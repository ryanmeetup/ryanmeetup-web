import { describe, expect, it } from "vitest";
import { emptyTaskDraft } from "@/lib/tasks/task-draft-factory";
import { mergeTaskDraft } from "@/lib/tasks/task-draft-merge";
import { demoData } from "@/lib/workspace/demo-data";

const base = {
  ...emptyTaskDraft("todo", demoData.currentProfile),
  title: "Plan launch",
  category_ids: ["events", "ops"],
  category_tags: { events: ["Chicago"] },
};

describe("merging a reloaded task into an open editor", () => {
  it("does not undo a status changed elsewhere", () => {
    const { draft, updated, kept } = mergeTaskDraft(
      base,
      { ...base, title: "Plan the launch" },
      { ...base, status_id: "done" },
    );
    expect(draft).toMatchObject({
      title: "Plan the launch",
      status_id: "done",
    });
    expect(updated).toEqual(["Status"]);
    expect(kept).toEqual([]);
  });

  it("keeps an unsaved edit and reports it when both sides changed", () => {
    const { draft, updated, kept } = mergeTaskDraft(
      base,
      { ...base, title: "Mine" },
      { ...base, title: "Theirs" },
    );
    expect(draft.title).toBe("Mine");
    expect(updated).toEqual([]);
    expect(kept).toEqual(["Title"]);
  });

  it("keeps the reason with an unsaved status and drops it otherwise", () => {
    const mine = { ...base, status_id: "declined", status_reason: "Too late" };
    expect(mergeTaskDraft(base, mine, base).draft.status_reason).toBe(
      "Too late",
    );
    expect(
      mergeTaskDraft(base, mine, { ...base, status_id: "declined" }).draft
        .status_reason,
    ).toBe("");
  });

  it("never pairs one side's categories with the other side's tags", () => {
    const mine = { ...base, category_ids: ["ops"], category_tags: {} };
    const saved = { ...base, category_tags: { events: ["Austin"] } };
    const { draft, kept } = mergeTaskDraft(base, mine, saved);
    expect(draft.category_ids).toEqual(["ops"]);
    expect(draft.category_tags).toEqual({});
    expect(kept).toEqual(["Categories and tags"]);
  });

  it("reports nothing when only ordering or blank values differ", () => {
    const { updated, kept } = mergeTaskDraft(base, base, {
      ...base,
      description: null,
      category_ids: ["ops", "events"],
      category_tags: { events: ["Chicago"], ops: [] },
    });
    expect([...updated, ...kept]).toEqual([]);
  });
});
