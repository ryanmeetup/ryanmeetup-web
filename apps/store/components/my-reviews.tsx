"use client";

import type {
  BuyerRejectedPhoto,
  BuyerReviewStatus,
} from "@ryanmeetup/reviews";
import {
  Button,
  Card,
  ConfirmationDialog,
  DisclosureCard,
  ErrorCallout,
  Heading,
  RatingStars,
  Spinner,
  surfaceTriggerClassNames,
  Text,
  Tooltip,
} from "@ryanmeetup/ui";
import {
  ReviewAuthor,
  ReviewContent,
  ReviewVerificationBadge,
} from "@ryanmeetup/reviews/ui";
import {
  FiAlertCircle,
  FiCheckCircle,
  FiClock,
  FiEdit2,
  FiEye,
  FiEyeOff,
  FiMessageSquare,
  FiRefreshCw,
  FiSlash,
  FiXCircle,
} from "react-icons/fi";
import type { IconType } from "react-icons";
import { reviewSignInRel, reviewSignInUrl } from "@/lib/review-sign-in";
import { reviewPermalink } from "@/lib/review-links";
import type { MyReviewView } from "@/lib/my-review-view";
import {
  variantOptions,
  type ReviewSuggestions as Suggestions,
} from "@/lib/review-suggestions";
import { MyReviewEditor } from "./my-review-editor";
import {
  ReviewItemDetails,
  ReviewItemThumbnail,
  ReviewItemTitle,
  reviewItemDate,
  variantRows,
} from "./review-item";
import {
  ReviewSuggestions,
  SectionTitle,
  reviewSectionToggle,
} from "./review-suggestions";
import { useMyReviews, type MyReviewsClient } from "./use-my-reviews";
import type {
  CustomReviewResult,
  CustomReviewSubmission,
} from "./custom-review-composer";
import type { ReviewSuggestion } from "@/lib/review-suggestions";
import type { ChangeReviewSuggestion } from "./use-review-suggestions";

type Tone = "info" | "success" | "danger" | "warning" | "neutral";
type StatusStyle = { label: string; note: string; tone: Tone; icon: IconType };
const STATUS: Record<BuyerReviewStatus, StatusStyle> = {
  pending: {
    label: "Waiting for approval",
    note: "We check every review before it goes up.",
    tone: "info",
    icon: FiClock,
  },
  published: {
    label: "Published",
    note: "Live on the product page.",
    tone: "success",
    icon: FiCheckCircle,
  },
  rejected: {
    label: "Not approved",
    note: "This one didn't go up. Edit it and we'll take another look, or withdraw it.",
    tone: "danger",
    icon: FiAlertCircle,
  },
  hidden: {
    label: "Hidden",
    note: "We've taken this off the product page. You can withdraw it here.",
    tone: "warning",
    icon: FiEyeOff,
  },
  withdrawn: {
    label: "Withdrawn",
    note: "Removed by you. Write a new review from the product page whenever you like.",
    tone: "neutral",
    icon: FiSlash,
  },
};
/** Why a review that isn't live has nothing to view, shown on the disabled View button. */
const VIEW_UNAVAILABLE: Record<
  Exclude<BuyerReviewStatus, "published">,
  string
> = {
  pending: "It goes live on the product page once we've approved it.",
  rejected: "It wasn't approved, so it isn't on the product page.",
  hidden: "We've taken it off the product page, so there's nothing to view.",
  withdrawn: "You withdrew it, so it's off the product page.",
};

/**
 * Always present so the footer keeps its shape. When there's nothing live to
 * open, the button is disabled and a focusable wrapper carries the reason,
 * since a disabled button can't take focus or hover for its own tooltip.
 */
function ViewReviewAction({
  href,
  unavailable,
  productTitle,
}: {
  href: string | null;
  unavailable: string;
  productTitle: string;
}) {
  const label = `View your review of ${productTitle}`;
  if (href)
    return (
      <Button.Link
        href={href}
        prefetch={false}
        size="sm"
        variant="secondary"
        fullWidth
        className="sm:w-auto"
        aria-label={label}
        leftIcon={<FiEye aria-hidden />}
      >
        View
      </Button.Link>
    );
  return (
    <Tooltip content={unavailable} triggerClassName="w-full sm:w-auto">
      <span
        tabIndex={0}
        role="group"
        aria-label={`${label} unavailable`}
        aria-disabled
        className="inline-flex w-full cursor-not-allowed rounded-lg focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none sm:w-auto dark:focus-visible:ring-white/40"
      >
        <Button
          size="sm"
          variant="secondary"
          fullWidth
          disabled
          className="pointer-events-none sm:w-auto"
          tabIndex={-1}
          aria-hidden
          leftIcon={<FiEye aria-hidden />}
        >
          View
        </Button>
      </span>
    </Tooltip>
  );
}

/** One colour per state, for the status message under the review. */
const toneBox: Record<Tone, string> = {
  info: "border-sky-500/30 bg-sky-500/10 text-sky-900 dark:border-sky-400/30 dark:bg-sky-950/40 dark:text-sky-100",
  success:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-900 dark:border-emerald-400/30 dark:bg-emerald-950/40 dark:text-emerald-100",
  danger:
    "border-red-500/35 bg-red-500/10 text-red-800 dark:border-red-400/35 dark:bg-red-950/45 dark:text-red-100",
  warning:
    "border-amber-500/35 bg-amber-500/10 text-amber-900 dark:border-amber-400/30 dark:bg-amber-950/40 dark:text-amber-100",
  neutral:
    "border-black/10 bg-black/[0.03] text-black/70 dark:border-white/10 dark:bg-white/[0.04] dark:text-white/70",
};

/**
 * Staff's note on a rejected revision. On a published review it means the
 * buyer's latest edit was turned down while the earlier version stays live.
 * Static page content, so not an alert.
 */
/** Photos staff turned down, each with its reason. The review text is judged separately. */
function RejectedPhotos({ photos }: { photos: BuyerRejectedPhoto[] }) {
  const one = photos.length === 1;
  return (
    <div
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${toneBox.danger}`}
    >
      <FiAlertCircle aria-hidden className="mt-0.5 shrink-0 text-base" />
      <div className="min-w-0 space-y-3">
        <p className="font-semibold">
          {one
            ? "A photo wasn't approved"
            : `${photos.length} photos weren't approved`}
        </p>
        <dl className="space-y-2 border-l-2 border-red-500/35 pl-3 dark:border-red-400/35">
          {photos.map((photo, index) => (
            <div key={photo.id} className="space-y-1">
              <dt className="font-semibold">
                {one
                  ? "Message from Ryan"
                  : `Photo ${index + 1}: message from Ryan`}
              </dt>
              <dd className="wrap-anywhere whitespace-pre-wrap">
                {photo.reason}
              </dd>
            </div>
          ))}
        </dl>
        <p className="opacity-80">
          {one
            ? "It stays off the product page"
            : "They stay off the product page"}
          . Edit your review to swap {one ? "it" : "them"} and we&apos;ll take
          another look.
        </p>
      </div>
    </div>
  );
}

function RejectionReason({
  reason,
  editRejected,
}: {
  reason: string;
  editRejected: boolean;
}) {
  return (
    <div
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${toneBox.danger}`}
    >
      <FiAlertCircle aria-hidden className="mt-0.5 shrink-0 text-base" />
      <div className="min-w-0 space-y-3">
        <p className="font-semibold">
          {editRejected ? "Your latest edit wasn't approved" : "Not approved"}
        </p>
        <dl className="space-y-1 border-l-2 border-red-500/35 pl-3 dark:border-red-400/35">
          <dt className="font-semibold">Message from Ryan</dt>
          <dd className="wrap-anywhere whitespace-pre-wrap">{reason}</dd>
        </dl>
        <p className="opacity-80">
          {editRejected
            ? "The earlier version stays up. Edit again and we'll take another look."
            : "Edit it and we'll take another look, or withdraw it."}
        </p>
      </div>
    </div>
  );
}

/** Only canonical reloaded data enables another buyer action. */
export function MyReviews({
  initial,
  suggestions,
  client,
  submitReview,
  changeSuggestion,
  editRoutes = false,
}: {
  initial: MyReviewView | null;
  suggestions?: Suggestions | null;
  /** Link phones to the edit and write routes. The dev preview leaves them off: its sample reviews exist only in memory. */
  editRoutes?: boolean;
  /** Dev-only mock transports; the live API is used when omitted. */
  client?: MyReviewsClient;
  submitReview?: (
    item: ReviewSuggestion,
    review: CustomReviewSubmission,
  ) => Promise<CustomReviewResult>;
  changeSuggestion?: ChangeReviewSuggestion;
}) {
  const mine = useMyReviews(initial, client);
  const editing = mine.editing;
  const currentSuggestions =
    mine.view?.viewerKey === initial?.viewerKey ? suggestions : null;
  const hasSuggestions = Boolean(currentSuggestions?.items.length);
  const reviewCount = mine.view?.page.reviews.length ?? 0;
  return (
    <div className="space-y-6">
      {currentSuggestions && mine.view && (
        <ReviewSuggestions
          key={mine.view.viewerKey}
          suggestions={currentSuggestions}
          viewerKey={mine.view.viewerKey}
          photoViewerKey={
            mine.view.photosEnabled ? mine.view.viewerKey : undefined
          }
          onReviewed={(notice) => void mine.reloadWith(notice)}
          submitReview={submitReview}
          changeSuggestion={changeSuggestion}
          routes={editRoutes}
        />
      )}
      <section aria-labelledby="your-reviews">
        <DisclosureCard
          id="your-reviews"
          heading="h2"
          defaultOpen
          // Last section on the page: drop the default card chrome and the divider.
          className=""
          buttonClassName={reviewSectionToggle}
          panelClassName="space-y-4 pb-6"
          summary={
            <SectionTitle
              title="Your Reviews"
              count={`${reviewCount}${mine.view?.page.nextCursor ? "+" : ""} review${reviewCount === 1 ? "" : "s"}`}
            />
          }
        >
          <div className="flex items-center justify-between gap-4">
            <div
              role="status"
              aria-live="polite"
              className="min-w-0 text-sm text-black/70 dark:text-white/70"
            >
              {mine.pending ? (
                <span className="inline-flex items-center gap-2">
                  <Spinner size={16} className="shrink-0" />
                  Updating your reviews…
                </span>
              ) : (
                mine.message
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {!mine.view && (
                <Button.Link
                  href={reviewSignInUrl("/reviews/mine")}
                  rel={reviewSignInRel}
                  prefetch={false}
                  size="sm"
                  variant="secondary"
                >
                  Sign in
                </Button.Link>
              )}
              {/* Edits, withdrawals, and new reviews reload the list themselves; this is only the way back after a failed load. */}
              {mine.error && (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={
                    mine.pending || Boolean(editing || mine.withdrawing)
                  }
                  onClick={() => void mine.load()}
                  leftIcon={
                    <FiRefreshCw
                      aria-hidden
                      className={
                        mine.pending
                          ? "animate-spin motion-reduce:animate-none"
                          : ""
                      }
                    />
                  }
                >
                  Refresh reviews
                </Button>
              )}
            </div>
          </div>
          {mine.error && <ErrorCallout>{mine.error}</ErrorCallout>}
          <div
            aria-busy={mine.pending}
            className={mine.pending ? "opacity-60" : ""}
          >
            {mine.view?.page.reviews.length === 0 && hasSuggestions && (
              <Text className="text-sm">
                Reviews you write show up here, ready to edit.
              </Text>
            )}
            {mine.view?.page.reviews.length === 0 && !hasSuggestions && (
              <div className="rounded-2xl border border-dashed border-black/20 p-8 text-center sm:p-10 dark:border-white/20">
                <FiMessageSquare
                  aria-hidden
                  className="mx-auto size-6 text-black/70 dark:text-white/70"
                />
                <Heading size="h2" className="mt-3 text-xl">
                  No reviews yet
                </Heading>
                <Text className="mx-auto mt-2 max-w-md">
                  Got some Ryan gear? Write a review on its product page and
                  it&apos;ll show up here, ready to edit.
                </Text>
                <Button.Link
                  href="/"
                  size="md"
                  className="mt-6 w-full sm:w-auto"
                >
                  Browse the shop
                </Button.Link>
              </div>
            )}
            {/* Masonry: cards keep their own height, filling two columns top to bottom. */}
            <ul aria-label="Your Reviews" className="gap-4 lg:columns-2">
              {mine.view?.page.reviews.map((review) => {
                const status = STATUS[review.status];
                const product = mine.view?.products[review.item.productId];
                // A published review with an edit waiting reads as in progress until it's checked.
                const tone: Tone = review.hasPendingEdit ? "info" : status.tone;
                const StatusIcon = review.hasPendingEdit
                  ? FiClock
                  : status.icon;
                const note = review.hasPendingEdit
                  ? "The published version stays up until we check it."
                  : status.note;
                return (
                  <li
                    key={`${review.id}-${review.updatedAt}`}
                    className="mb-4 break-inside-avoid"
                  >
                    <Card size="lg" variant="outline">
                      <article
                        aria-label={`Your review of ${review.item.productTitle}`}
                        data-testid={`my-review-${review.id}`}
                        className="flex min-w-0 flex-col gap-4"
                      >
                        <div className="flex items-start gap-4">
                          <ReviewItemThumbnail
                            href={product?.href}
                            image={product?.image}
                          />
                          <div className="min-w-0 flex-1 space-y-2">
                            <Heading
                              size="h3"
                              className="text-base wrap-anywhere"
                            >
                              <ReviewItemTitle href={product?.href}>
                                {review.item.productTitle}
                              </ReviewItemTitle>
                            </Heading>
                            <ReviewItemDetails
                              rows={[
                                ...variantRows(
                                  variantOptions(
                                    review.item.variantTitle,
                                    product?.options ?? [],
                                  ),
                                ),
                                {
                                  label: "Reviewed",
                                  value: reviewItemDate.format(
                                    new Date(review.createdAt),
                                  ),
                                },
                              ]}
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <RatingStars rating={review.current.rating} />
                            {review.lineId && <ReviewVerificationBadge />}
                          </div>
                          <ReviewContent
                            title={review.current.title}
                            body={review.current.body}
                            heading="h4"
                            titleClassName="text-base font-bold tracking-normal"
                          />
                        </div>
                        <div className="space-y-2">
                          {review.rejectionReason ? (
                            <RejectionReason
                              reason={review.rejectionReason}
                              editRejected={review.status === "published"}
                            />
                          ) : (
                            <p
                              className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-sm ${toneBox[tone]}`}
                            >
                              <StatusIcon
                                aria-hidden
                                className="mt-0.5 shrink-0"
                              />
                              <span>
                                <span className="font-semibold">
                                  {review.hasPendingEdit
                                    ? "Edit waiting for approval"
                                    : status.label}
                                  .
                                </span>{" "}
                                {note}
                              </span>
                            </p>
                          )}
                          {review.rejectedPhotos.length > 0 && (
                            <RejectedPhotos photos={review.rejectedPhotos} />
                          )}
                        </div>
                        {/* Footer: who the review is shown as, then what the buyer can do. */}
                        <div className="-mx-6 -mb-6 flex flex-col gap-3 border-t border-black/10 px-6 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-white/10">
                          <ReviewAuthor
                            name={review.current.displayName}
                            label="Posted as"
                          />
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <ViewReviewAction
                              productTitle={review.item.productTitle}
                              href={
                                review.status === "published" && product?.href
                                  ? reviewPermalink(product.href, review.id)
                                  : null
                              }
                              unavailable={
                                review.status !== "published"
                                  ? VIEW_UNAVAILABLE[review.status]
                                  : "This product isn't in the shop anymore, so there's no page to show it on."
                              }
                            />
                            {review.status !== "withdrawn" && (
                              <Button
                                size="sm"
                                variant="secondary"
                                fullWidth
                                className="sm:w-auto"
                                aria-label={`Withdraw your review of ${review.item.productTitle}`}
                                disabled={mine.pending}
                                leftIcon={<FiXCircle aria-hidden />}
                                onClick={() => mine.select(review, "withdraw")}
                              >
                                Withdraw
                              </Button>
                            )}
                            {/* With edit routes, a phone opens the editor as its own page and a wider screen keeps the dialog. */}
                            {editRoutes &&
                              review.status !== "hidden" &&
                              review.status !== "withdrawn" && (
                                <Button.Link
                                  href={`/reviews/mine/${review.id}/edit`}
                                  prefetch={false}
                                  size="sm"
                                  variant="secondary"
                                  fullWidth
                                  className={surfaceTriggerClassNames.route}
                                  aria-label={`Edit your review of ${review.item.productTitle}`}
                                  leftIcon={<FiEdit2 aria-hidden />}
                                >
                                  Edit
                                </Button.Link>
                              )}
                            {review.status !== "hidden" &&
                              review.status !== "withdrawn" && (
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  fullWidth
                                  className={`sm:w-auto ${editRoutes ? surfaceTriggerClassNames.dialog : ""}`}
                                  aria-label={`Edit your review of ${review.item.productTitle}`}
                                  disabled={mine.pending}
                                  leftIcon={<FiEdit2 aria-hidden />}
                                  onClick={() => mine.select(review, "edit")}
                                >
                                  Edit
                                </Button>
                              )}
                          </div>
                        </div>
                      </article>
                    </Card>
                  </li>
                );
              })}
            </ul>
          </div>
          {mine.view?.page.nextCursor && (
            <Button
              className="w-full sm:w-auto"
              variant="secondary"
              disabled={mine.pending}
              onClick={() => void mine.load(true)}
            >
              Load more reviews
            </Button>
          )}
        </DisclosureCard>
      </section>
      {editing && mine.view && (
        <MyReviewEditor
          key={`${editing.id}-${editing.updatedAt}`}
          presentation="modal"
          review={editing}
          product={mine.view.products[editing.item.productId]}
          buyerName={mine.view.buyerName}
          viewerKey={mine.view.viewerKey}
          photosEnabled={Boolean(mine.view.photosEnabled)}
          onClose={mine.dismiss}
          onSubmit={(edit) => mine.save(editing, edit)}
        />
      )}
      <ConfirmationDialog
        open={Boolean(mine.withdrawing)}
        setOpen={(open) => {
          if (!open) mine.dismiss();
        }}
        title="Withdraw this review?"
        description="It comes off the product page and out of rating totals. To write again, return to the product page."
        confirmLabel="Withdraw"
        pendingLabel="Withdrawing…"
        pending={mine.pending}
        onConfirm={() => mine.withdrawing && mine.save(mine.withdrawing)}
      />
    </div>
  );
}
