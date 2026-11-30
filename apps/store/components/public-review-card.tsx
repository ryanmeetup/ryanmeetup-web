import Link from "next/link";
import {
  Button,
  Card,
  DropdownPanel,
  DropdownPanelButton,
  DropdownPanelContent,
  RatingStars,
  Text,
  getIconButtonClasses,
} from "@ryanmeetup/ui";
import {
  ReviewAuthor,
  ReviewContent,
  ReviewVerificationBadge,
} from "@ryanmeetup/reviews/ui";
import { FiArrowUpRight, FiCalendar, FiHelpCircle } from "react-icons/fi";
import type { Review } from "@/lib/types";
import { reviewAnchorId } from "@/lib/review-links";
import type { ReviewFeedItem } from "@/lib/review-feed";
import { ReviewPhotoGallery } from "./review-photo-gallery";
import { ReviewReply } from "./review-reply";

/** The same public review presentation on product pages and the home showcase. */
export function PublicReviewCard({
  review,
  product,
}: {
  review: Review;
  product?: ReviewFeedItem["product"];
}) {
  // Header, content, then one bordered footer. Lists lay cards out as masonry,
  // so each card keeps its natural height.
  return (
    <Card size="lg" variant="outline" className="flex flex-col">
      <article
        id={reviewAnchorId(review.id)}
        tabIndex={-1}
        aria-label={`Review by ${review.reviewerName}`}
        className="flex min-w-0 flex-1 scroll-mt-24 flex-col rounded-lg target:outline-2 target:outline-offset-8 target:outline-black/40 focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-black/40 dark:target:outline-white/50 dark:focus-visible:outline-white/50"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          {/* The rating leads the row; where the review came from follows it. */}
          <div className="flex flex-wrap items-center gap-2">
            <RatingStars rating={review.rating} />
            {review.verification && (
              <ReviewVerificationBadge kind={review.verification} />
            )}
          </div>
          <time
            className="inline-flex items-center gap-1.5 text-xs whitespace-nowrap text-black/70 dark:text-white/70"
            dateTime={review.createdAt}
          >
            <FiCalendar className="size-3.5 shrink-0" aria-hidden />
            {new Date(review.createdAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
              timeZone: "UTC",
            })}
          </time>
        </div>
        <ReviewContent
          title={review.title}
          body={review.body}
          variant="ryan"
          className="mt-3 space-y-2"
          titleClassName="text-lg"
          bodyClassName={`max-w-prose ${product ? "line-clamp-5" : ""}`}
        />
        {!!review.photoUrls?.length && (
          <ReviewPhotoGallery
            urls={review.photoUrls}
            reviewerName={review.reviewerName}
          />
        )}
        <footer className="mt-auto pt-5">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-black/10 pt-4 dark:border-white/10">
            <ReviewAuthor name={review.reviewerName} label="Posted as" />
            {product &&
              (product.href ? (
                <Link
                  href={product.href}
                  className="inline-flex max-w-full items-start gap-1 text-sm underline decoration-black/30 underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-4 dark:decoration-white/30"
                >
                  <span className="min-w-0 wrap-anywhere">
                    <span className="sr-only">Review of </span>
                    {product.title}
                  </span>
                  <FiArrowUpRight aria-hidden className="mt-0.5 shrink-0" />
                </Link>
              ) : (
                <div className="flex max-w-full items-center gap-1">
                  <Text className="min-w-0 text-sm wrap-anywhere">
                    <span className="sr-only">Review of </span>
                    {product.title}
                  </Text>
                  {product.returnRequestHref && (
                    <DropdownPanel className="inline-flex shrink-0">
                      <DropdownPanelButton
                        aria-label={`Availability of ${product.title}`}
                        className={getIconButtonClasses(
                          "sm",
                          "plain",
                          "!size-7 text-black/70 dark:text-white/70",
                        )}
                      >
                        <FiHelpCircle className="size-4" aria-hidden />
                      </DropdownPanelButton>
                      <DropdownPanelContent
                        role="dialog"
                        aria-label={`Availability of ${product.title}`}
                        className="!w-64 !gap-3 !p-4"
                      >
                        <Text className="text-sm">
                          This item is no longer in the store.
                        </Text>
                        <Button.Link
                          href={product.returnRequestHref}
                          variant="secondary"
                          size="sm"
                          className="w-full"
                          aria-label={`Request its return: ${product.title}`}
                        >
                          Request its return
                        </Button.Link>
                      </DropdownPanelContent>
                    </DropdownPanel>
                  )}
                </div>
              ))}
          </div>
        </footer>
        {!product && review.reply && <ReviewReply reply={review.reply} />}
      </article>
    </Card>
  );
}
