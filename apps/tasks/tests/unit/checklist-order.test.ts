import { describe, expect, it } from "vitest";
import {
  moveChecklistItem,
  nextChecklistSortOrder,
  partitionChecklist,
  sortChecklist,
} from "@/lib/tasks/checklist-order";

const item = (
  id: string,
  sort_order: number,
  is_completed = false,
  created_at = "2026-12-01T00:00:00Z",
) => ({ id, sort_order, is_completed, created_at });

describe("checklist order", () => {
  it("sorts by position, then by when items were added", () => {
    const sorted = sortChecklist([
      item("c", 2),
      item("b", 1, false, "2026-12-02T00:00:00Z"),
      item("a", 1, false, "2026-12-01T00:00:00Z"),
    ]);
    expect(sorted.map((entry) => entry.id)).toEqual(["a", "b", "c"]);
  });

  it("places a new item past the highest position, not at the count", () => {
    // Item 1 was deleted, so the count (2) is a position still in use.
    expect(nextChecklistSortOrder([item("a", 0), item("c", 2)])).toBe(3);
    expect(nextChecklistSortOrder([])).toBe(0);
  });

  it("moves an item into its target's place and renumbers from zero", () => {
    const items = [item("a", 0), item("b", 3), item("c", 7)];
    expect(moveChecklistItem(items, "a", "c")).toEqual([
      item("b", 0),
      item("c", 1),
      item("a", 2),
    ]);
    expect(
      moveChecklistItem(items, "c", "a")?.map((entry) => entry.id),
    ).toEqual(["c", "a", "b"]);
    expect(moveChecklistItem(items, "a", "a")).toBeNull();
    expect(moveChecklistItem(items, "a", "missing")).toBeNull();
  });

  it("folds done items away but keeps ones ticked this visit in place", () => {
    const { open, done } = partitionChecklist(
      [item("a", 0, true), item("b", 1), item("c", 2, true)],
      new Set(["c"]),
    );
    expect(open.map((entry) => entry.id)).toEqual(["b", "c"]);
    expect(done.map((entry) => entry.id)).toEqual(["a"]);
  });
});
