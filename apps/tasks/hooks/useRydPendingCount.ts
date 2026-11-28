"use client";

import { usePendingCount } from "./usePendingCount";

const CHANGED_EVENT = "tasks:ryd-changed";

/**
 * Tell the sidebar to re-count unhandled form responses after the RY-D queue
 * changes, so linking or setting one aside drops the badge immediately.
 */
export function notifyRydChanged() {
  window.dispatchEvent(new Event(CHANGED_EVENT));
}

/** Form submitters nobody has linked to an order or set aside yet. */
export function useRydPendingCount(enabled: boolean) {
  return usePendingCount("/api/ryd/pending-count", CHANGED_EVENT, enabled);
}
