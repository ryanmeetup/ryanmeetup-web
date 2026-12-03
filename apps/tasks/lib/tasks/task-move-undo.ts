import type { Task } from "./task-types";

export type TaskMoveSnapshot = Pick<
  Task,
  "id" | "status_id" | "board_position" | "updated_at"
>;

/** A later edit, reorder, or move invalidates this undo rather than being overwritten. */
export function canUndoTaskMove(
  current: TaskMoveSnapshot | undefined,
  moved: TaskMoveSnapshot,
) {
  return Boolean(
    current &&
    current.id === moved.id &&
    current.status_id === moved.status_id &&
    current.board_position === moved.board_position &&
    current.updated_at === moved.updated_at,
  );
}
