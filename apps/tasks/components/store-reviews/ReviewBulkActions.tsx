"use client";

import { Button, SelectionActions } from "@ryanmeetup/ui";
import {
  BULK_REVIEW_ACTIONS,
  bulkReviewActionLabels,
  bulkReviewTargets,
} from "@/lib/store-reviews/bulk-moderation";
import type { BulkReviewAction } from "@/lib/store-reviews/bulk-moderation";
import type { ModerationReview } from "@/lib/store-reviews/moderation";

export function ReviewBulkActions({
  reviews,
  selectedIds,
  disabled,
  searching = false,
  onClear,
  onAction,
}: {
  reviews: ModerationReview[];
  selectedIds: ReadonlySet<string>;
  disabled: boolean;
  /** A search narrows the rows on screen, so counts name matches rather than everything loaded. */
  searching?: boolean;
  onClear: () => void;
  onAction: (action: BulkReviewAction) => void;
}) {
  const scope = searching ? "matching" : "loaded";
  const selected = reviews.filter((review) => selectedIds.has(review.id));
  const actions = BULK_REVIEW_ACTIONS.map((action) => ({
    action,
    count: bulkReviewTargets(selected, action).length,
  })).filter(({ action }) => bulkReviewTargets(reviews, action).length > 0);
  return (
    <SelectionActions
      total={reviews.length}
      selectedCount={selected.length}
      scope={`Select all includes ${scope} reviews on this page. Action counts include only eligible selected reviews.`}
      disabled={disabled}
      onClear={onClear}
    >
      {actions.map(({ action, count }) => (
        <Button
          key={action}
          type="button"
          size="sm"
          variant={action === "delete" ? "danger" : "secondary"}
          className="w-full sm:w-auto"
          disabled={disabled || count === 0}
          onClick={() => onAction(action)}
        >
          {bulkReviewActionLabels[action]} ({count})
        </Button>
      ))}
    </SelectionActions>
  );
}
