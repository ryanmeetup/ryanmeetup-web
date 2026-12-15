import type { Subtask } from "./task-types";

type Ordered = Pick<Subtask, "id" | "sort_order" | "created_at">;

/** Checklist order: position first, then the order items were added. */
export function sortChecklist<T extends Ordered>(items: T[]) {
  return [...items].sort(
    (a, b) =>
      a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at),
  );
}

/**
 * The position for an item added to the end of the list.
 *
 * One past the highest position rather than the item count: after a delete
 * the count can equal a position still in use, and the two items would then
 * tie.
 */
export function nextChecklistSortOrder(items: Pick<Subtask, "sort_order">[]) {
  return items.reduce(
    (highest, item) => Math.max(highest, item.sort_order + 1),
    0,
  );
}

/**
 * The list with `activeId` moved into `overId`'s place, renumbered from zero.
 *
 * Moving down lands the item after its target and moving up lands it before,
 * which is what a drag shows. Returns null when nothing would move.
 */
export function moveChecklistItem<T extends Ordered>(
  items: T[],
  activeId: string,
  overId: string,
) {
  const ordered = sortChecklist(items);
  const from = ordered.findIndex((item) => item.id === activeId);
  const to = ordered.findIndex((item) => item.id === overId);
  if (from < 0 || to < 0 || from === to) return null;
  const next = [...ordered];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next.map((item, index) => ({ ...item, sort_order: index }));
}

/**
 * Splits a checklist into what is left to do and what is done.
 *
 * Items ticked during this visit stay where they were, so a row does not jump
 * out from under the pointer; they join the done group the next time the
 * list is loaded.
 */
export function partitionChecklist<
  T extends Ordered & { is_completed: boolean },
>(items: T[], stayInPlace: ReadonlySet<string>) {
  const open: T[] = [];
  const done: T[] = [];
  for (const item of sortChecklist(items))
    (item.is_completed && !stayInPlace.has(item.id) ? done : open).push(item);
  return { open, done };
}
