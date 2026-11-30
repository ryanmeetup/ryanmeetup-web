import type { StaffReviewPhoto } from "@ryanmeetup/reviews";
import type {
  PublicReviewItem,
  ReviewRating,
  ReviewSource,
} from "@ryanmeetup/reviews";

export const MODERATION_FILTERS = [
  "pending",
  "published",
  "hidden",
  "rejected",
  "all",
] as const;
export type ModerationFilter = (typeof MODERATION_FILTERS)[number];
/** `republish` publishes a rejected revision after all; rejected text is never deleted. */
export type ModerationAction =
  "approve" | "reject" | "hide" | "restore" | "republish";
export type ReplyAction = "reply-set" | "reply-remove";
export type StaffReviewAction =
  ModerationAction | ReplyAction | "delete" | "photo-approve" | "photo-reject";

/**
 * The only grounds for deleting a review. They follow the FTC consumer review
 * rule (16 CFR 465.7), which permits removing reviews for these reasons when
 * the policy applies to every review alike, and forbids removing one for its
 * rating or a negative opinion. Keep in step with `store_delete_review`.
 */
export const REVIEW_DELETION_REASONS = [
  "spam",
  "false_or_misleading",
  "unrelated",
  "confidential",
  "abusive",
  "discriminatory",
] as const;
export type ReviewDeletionReason = (typeof REVIEW_DELETION_REASONS)[number];
export const reviewDeletionReasonLabels: Record<ReviewDeletionReason, string> =
  {
    spam: "Spam or fake review",
    false_or_misleading: "Clearly false or misleading",
    unrelated: "Unrelated to the product",
    confidential: "Trade secrets or private information",
    abusive: "Defamatory, harassing, abusive, obscene, or sexually explicit",
    discriminatory: "Demeans a protected or intrinsic characteristic",
  };
export function isReviewDeletionReason(
  value: unknown,
): value is ReviewDeletionReason {
  return REVIEW_DELETION_REASONS.includes(value as ReviewDeletionReason);
}
export type ReviewDeletionCommand = {
  reviewId: string;
  expectedUpdatedAt: string;
  reason: ReviewDeletionReason;
  note: string | null;
};
/**
 * The storefront a review's product lives on. Store reviews run on RMT only, so
 * the default is the Ryan Meetup store; a literal member read so Next inlines it.
 */
const storefrontOrigin = (
  process.env.NEXT_PUBLIC_STORE_REVIEWS_STOREFRONT_URL?.trim() ||
  "https://store.ryanmeetup.com"
).replace(/\/+$/, "");
/** The store resolves a numeric Shopify product ID to that product's canonical page. */
export function storefrontProductHref(productId: string) {
  return `${storefrontOrigin}/products/id/${encodeURIComponent(productId)}`;
}
export type ModerationCursor = { createdAt: string; id: string };
export type ModerationQuery = {
  filter: ModerationFilter;
  productId: string | null;
  after: ModerationCursor | null;
};
export type ModerationProduct = { productId: string; productTitle: string };
export type ModerationDecision = {
  action: ModerationAction;
  reviewId: string;
  expectedUpdatedAt: string;
  revisionId: string | null;
  note: string | null;
};
export type ReviewReplyCommand = {
  reviewId: string;
  expectedUpdatedAt: string;
  body: string | null;
};
export type ModerationReply = {
  body: string;
  publishedAt: string;
  updatedAt: string;
};
export type ModerationRevision = {
  id: string;
  rating: ReviewRating;
  title: string | null;
  body: string;
  displayName: string;
  submittedAt: string;
  photos?: StaffReviewPhoto[];
};
export type ModerationEvent = {
  action: string;
  actorKind: "buyer" | "staff";
  actor: string | null;
  note: string | null;
  createdAt: string;
};
export type ModerationReview = {
  id: string;
  state: "active" | "hidden" | "withdrawn";
  createdAt: string;
  updatedAt: string;
  item: PublicReviewItem;
  /** False when the buyer had no matching order; the review still needs the same approval. */
  verifiedPurchase: boolean;
  /** "etsy" for a review imported from the Etsy shop: published as left there, with no title. */
  source: ReviewSource;
  pending: ModerationRevision | null;
  published: ModerationRevision | null;
  latest: ModerationRevision;
  /** The latest revision when staff rejected it and the buyer has not written since. */
  rejected: ModerationRevision | null;
  recentEvents: ModerationEvent[];
  reply: ModerationReply | null;
};
export type ModerationPage = {
  reviews: ModerationReview[];
  next: ModerationCursor | null;
  products: ModerationProduct[];
  /** Every review in the queue, loaded or not; only the first page reports it. */
  total: number | null;
};
export type ModerationInitialState =
  | { status: "ready"; page: ModerationPage }
  | { status: "disabled" }
  | { status: "error" };

/** The badge staff see: an Etsy review was a real Etsy purchase even though no store order matches it. */
export function moderationVerification(
  review: Pick<ModerationReview, "source" | "verifiedPurchase">,
) {
  return review.source === "etsy"
    ? ("etsy" as const)
    : review.verifiedPurchase
      ? ("purchase" as const)
      : ("unmatched" as const);
}

export function reviewModerationActions(
  review: ModerationReview,
): ModerationAction[] {
  if (review.state === "withdrawn") return [];
  return [
    ...(review.pending ? (["approve", "reject"] as const) : []),
    ...(review.rejected ? (["republish"] as const) : []),
    ...(review.state === "hidden"
      ? (["restore"] as const)
      : review.published
        ? (["hide"] as const)
        : []),
  ];
}

export function moderationReasonRequired(action: ModerationAction) {
  return action === "reject" || action === "hide";
}

/** Publishing needs no confirmation and carries no note; every other decision opens a dialog. */
export type PublishAction = Extract<ModerationAction, "approve" | "republish">;
export function isPublishAction(
  action: StaffReviewAction,
): action is PublishAction {
  return action === "approve" || action === "republish";
}

/** A rejection reason is written for the buyer, who reads it on My reviews; other notes stay with staff. */
export function moderationReasonIsPublic(action: ModerationAction | string) {
  return (
    action === "reject" ||
    action === "rejected" ||
    action === "photo-reject" ||
    action === "photo_rejected"
  );
}

export function reviewReplyActions(review: ModerationReview): ReplyAction[] {
  if (review.state === "withdrawn" || !review.published) return [];
  return review.reply ? ["reply-set", "reply-remove"] : ["reply-set"];
}

export function moderationActionLabel(
  action: StaffReviewAction,
  review: ModerationReview,
) {
  switch (action) {
    case "approve":
      return review.state === "hidden"
        ? "Approve revision"
        : review.published
          ? "Publish edit"
          : "Publish review";
    case "reject":
      return review.published ? "Reject edit" : "Reject review";
    case "hide":
      return "Hide review";
    case "restore":
      return review.published ? "Restore review" : "Unhide review";
    case "republish":
      return "Publish anyway";
    case "reply-set":
      return review.reply ? "Edit reply" : "Write reply";
    case "reply-remove":
      return "Remove reply";
    case "delete":
      return "Delete review";
    case "photo-approve":
      return "Approve photo";
    case "photo-reject":
      return "Reject photo";
  }
}

/** Shopify numeric product IDs, as stored on each review. */
export function isModerationProductId(value: unknown): value is string {
  return typeof value === "string" && /^[1-9][0-9]{0,19}$/.test(value);
}

/** The revision a decision applies to: waiting text, rejected text, or none. */
export function moderationRevisionId(
  action: ModerationAction,
  review: ModerationReview,
): string | null {
  if (action === "approve" || action === "reject")
    return review.pending?.id ?? null;
  return action === "republish" ? (review.rejected?.id ?? null) : null;
}

export function isModerationFilter(value: unknown): value is ModerationFilter {
  return MODERATION_FILTERS.includes(value as ModerationFilter);
}

/** Keep PostgreSQL's exact timestamp for stale-view checks; do not round-trip through Date. */
export function isModerationTimestamp(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === `${value.slice(0, 23)}Z`
  );
}

export type ReviewPhotoDecision = {
  reviewId: string;
  revisionId: string;
  photoId: string;
  expectedUpdatedAt: string;
  action: "approve" | "reject";
  note: string | null;
};

/**
 * What the queue search matches: the product and variant, who wrote it, and
 * every version's title and body, so a waiting edit is as findable as the live
 * text. Keep the search placeholder in step with this list.
 */
export function moderationReviewSearchText(review: ModerationReview): string {
  const revisions = [
    review.pending,
    review.rejected,
    review.published,
    review.latest,
  ].filter((revision) => revision !== null);
  return [
    review.item.productTitle,
    review.item.variantTitle,
    ...revisions.flatMap((revision) => [
      revision.displayName,
      revision.title,
      revision.body,
    ]),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

/** The version a row shows its reviewer, date, and photos from: waiting, rejected, live, then last submitted. */
export function moderationDisplayRevision(
  review: ModerationReview,
): ModerationRevision {
  return review.pending ?? review.rejected ?? review.published ?? review.latest;
}

export const MODERATION_SORT_KEYS = ["product", "status", "submitted"] as const;
export type ModerationSortKey = (typeof MODERATION_SORT_KEYS)[number];
export type ModerationSort = {
  key: ModerationSortKey;
  descending: boolean;
} | null;

/** The workflow's order, in step with the status chip: decisions first, closed reviews last. */
function moderationStatusRank(review: ModerationReview) {
  if (review.state === "hidden") return 4;
  if (review.state === "withdrawn") return 5;
  if (review.pending) return 0;
  if (review.rejected) return 1;
  return review.published ? 2 : 3;
}

const titleOrder = new Intl.Collator("en", {
  sensitivity: "base",
  numeric: true,
});
const comparators: Record<
  ModerationSortKey,
  (a: ModerationReview, b: ModerationReview) => number
> = {
  product: (a, b) =>
    titleOrder.compare(a.item.productTitle, b.item.productTitle) ||
    titleOrder.compare(a.item.variantTitle ?? "", b.item.variantTitle ?? ""),
  status: (a, b) => moderationStatusRank(a) - moderationStatusRank(b),
  // Staff timestamps share one fixed-width UTC format, so text order is time order.
  submitted: (a, b) => {
    const left = moderationDisplayRevision(a).submittedAt,
      right = moderationDisplayRevision(b).submittedAt;
    return left < right ? -1 : left > right ? 1 : 0;
  },
};

/** Ties keep the queue's newest-first order, whichever direction is chosen. */
export function sortModerationReviews(
  reviews: ModerationReview[],
  sort: ModerationSort,
): ModerationReview[] {
  if (!sort) return reviews;
  const compare = comparators[sort.key];
  return reviews
    .map((review, index) => ({ review, index }))
    .sort(
      (a, b) =>
        (sort.descending
          ? -compare(a.review, b.review)
          : compare(a.review, b.review)) || a.index - b.index,
    )
    .map(({ review }) => review);
}
