"use client";

import { usePendingCount } from "./usePendingCount";

const CHANGED_EVENT = "tasks:ryd-changed";

/**
 * Tell the sidebar to re-count pending orders after the RY-D queue changes,
 * so imports and reviews update the badge immediately.
 */
export function notifyRydChanged() {
  window.dispatchEvent(new Event(CHANGED_EVENT));
}

/** All pending orders, whether or not a form submission has been matched. */
export function useRydPendingCount(enabled: boolean) {
  return usePendingCount("/api/ryd/pending-count", CHANGED_EVENT, enabled);
}
