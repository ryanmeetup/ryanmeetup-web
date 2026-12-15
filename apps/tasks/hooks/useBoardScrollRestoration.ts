"use client";

import { useLayoutEffect, type RefObject } from "react";
import { useSearchParams } from "next/navigation";

type BoardPosition = {
  left: number;
  columns: Map<string, number>;
};

// Navigation memory belongs to this tab, not the shared workspace or a user's
// saved preferences. Bound the cache as searches and filters create new views.
const positions = new Map<string, BoardPosition>();
const maxPositions = 25;
const columnScroller = "[data-board-column-scroller]";

export function useBoardScrollRestoration(
  boardRef: RefObject<HTMLDivElement | null>,
  profileId: string,
) {
  const searchParams = useSearchParams();
  const query = new URLSearchParams(searchParams.toString());
  query.sort();
  const key = `${profileId}:${query}`;

  useLayoutEffect(() => {
    const board = boardRef.current;
    if (!board) return;
    const saved = positions.get(key);
    let restoring = Boolean(saved);
    const scrollers = () => board.querySelectorAll<HTMLElement>(columnScroller);
    const statusId = (list: HTMLElement) =>
      list.closest<HTMLElement>("[data-board-column]")?.dataset.boardColumn;

    const save = () => {
      if (restoring) return;
      const columns = new Map<string, number>();
      for (const list of scrollers()) {
        const id = statusId(list);
        if (id) columns.set(id, list.scrollTop);
      }
      positions.delete(key);
      positions.set(key, { left: board.scrollLeft, columns });
      if (positions.size > maxPositions)
        positions.delete(positions.keys().next().value!);
    };

    const restore = () => {
      if (!restoring || !saved) return;
      board.scrollLeft = saved.left;
      for (const list of scrollers()) {
        const id = statusId(list);
        list.scrollTop = (id && saved.columns.get(id)) || 0;
      }
    };
    // Demo hydration, live task loading, and the shell's height measurement
    // can change the scroll range after mount. Retry as the content settles,
    // then hand control back permanently on the first interaction.
    const sizes = new ResizeObserver(restore);
    const interact = () => {
      restoring = false;
      sizes.disconnect();
      save();
    };
    restore();
    if (restoring) {
      sizes.observe(board);
      for (const list of scrollers()) {
        sizes.observe(list);
        if (list.firstElementChild) sizes.observe(list.firstElementChild);
      }
    }
    const frame = requestAnimationFrame(restore);
    board.addEventListener("scroll", save, true);
    const interactions = ["pointerdown", "touchstart", "wheel", "keydown"];
    for (const event of interactions)
      board.addEventListener(event, interact, { capture: true, passive: true });

    return () => {
      // The sizing hook clears its CSS variables during teardown, which can
      // clamp scroll offsets. Keep the last position captured while visible.
      cancelAnimationFrame(frame);
      sizes.disconnect();
      board.removeEventListener("scroll", save, true);
      for (const event of interactions)
        board.removeEventListener(event, interact, true);
    };
  }, [boardRef, key]);
}
