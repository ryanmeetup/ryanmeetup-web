"use client";

import { usePendingCount } from "./usePendingCount";

const CHANGED_EVENT = "tasks:store-reviews-changed";

/**
 * Tell the sidebar to re-count waiting reviews, after a moderation decision or
 * an attempt whose outcome is unknown, so the badge never waits for the next
 * navigation to drop.
 */
export function notifyStoreReviewsChanged() {
  window.dispatchEvent(new Event(CHANGED_EVENT));
}

/** Reviews waiting for a decision, for the sidebar badge. */
export function useStoreReviewPendingCount(enabled: boolean) {
  return usePendingCount(
    "/api/admin/reviews/pending-count",
    CHANGED_EVENT,
    enabled,
  );
}
