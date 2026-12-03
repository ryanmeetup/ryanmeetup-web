import { describe, expect, it } from "vitest";
import { canUndoTaskMove } from "@/lib/tasks/task-move-undo";

const moved = {
  id: "task",
  status_id: "doing",
  board_position: 512,
  updated_at: "2026-12-03T12:00:00Z",
};
describe("task move undo", () => {
  it("allows undo only for the acknowledged version", () => {
    expect(canUndoTaskMove({ ...moved }, moved)).toBe(true);
    for (const current of [
      undefined,
      { ...moved, id: "other" },
      { ...moved, status_id: "done" },
      { ...moved, board_position: 1024 },
      { ...moved, updated_at: "2026-12-03T12:00:01Z" },
    ])
      expect(canUndoTaskMove(current, moved)).toBe(false);
  });
});
