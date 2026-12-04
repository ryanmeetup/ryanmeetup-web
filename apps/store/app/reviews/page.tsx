import { connection } from "next/server";
import {
  Breadcrumbs,
  Button,
  Heading,
  RatingStars,
  Text,
} from "@ryanmeetup/ui";
import { RequestQueryParams } from "@ryanmeetup/hooks";
import type { ReviewSummary } from "@ryanmeetup/reviews";
import { FiMessageSquare, FiStar } from "react-icons/fi";
import { ReviewFeed } from "@/components/ReviewFeed";
import { buildPageMetadata, DEFAULT_IMAGE } from "@/lib/metadata";
import { StoreHomeIcon } from "@/lib/navigation";
import { getReviewBackend } from "@/lib/review-backend";
import {
  FEED_REVIEW_PARAMS,
  isRefinedReviewView,
  parseReviewView,
  reviewPageNumber,
} from "@/lib/public-review-view";
import { getReviewFeedPage, getShopReviewSummary } from "@/lib/review-feed";

export const metadata = buildPageMetadata({
  title: "Customer Reviews",
  description:
    "Explore published reviews from across the Ryan Meetup store. Search them, filter by star rating or source, or sort by date and rating.",
  canonical: "/reviews",
  image: DEFAULT_IMAGE,
});

function Notice({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-black/20 p-8 text-center sm:p-10 dark:border-white/20">
      <Heading size="h2" className="text-xl">
        {title}
      </Heading>
      <Text className="mt-2">{children}</Text>
    </div>
  );
}

/** Stars, average, and count across the whole shop; spoken once as a sentence. */
function ShopRating({ summary }: { summary: ReviewSummary }) {
  const average = summary.average.toFixed(1);
  const reviews = `${summary.count.toLocaleString("en-US")} review${summary.count === 1 ? "" : "s"}`;
  return (
    <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-black/70 dark:text-white/70">
      <span aria-hidden className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <RatingStars rating={Number(average)} className="text-base" />
        <span className="font-semibold text-black tabular-nums dark:text-white">
          {average} out of 5
        </span>
        <span>from {reviews} across the shop</span>
      </span>
      <span className="sr-only">
        Rated {average} out of 5 from {reviews} across the shop
      </span>
    </p>
  );
}

/** Every published review across the shop. A buyer's own reviews live at /reviews/mine. */
export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Moderation and withdrawals must reach the next request; review text is never cached into the page.
  await connection();
  const query = await searchParams;
  // A shared link renders the page it names; anything unreadable falls back to the first, unfiltered page.
  const view = parseReviewView(
    {
      get: (name) => {
        const value = query[name];
        return typeof value === "string" ? value : null;
      },
    },
    FEED_REVIEW_PARAMS,
  );
  const backend = getReviewBackend();
  const [page, summary] = await Promise.all([
    getReviewFeedPage({ backend, view }),
    getShopReviewSummary(backend),
  ]);
  return (
    <main
      data-analytics-placement="reviews"
      data-analytics-section="reviews"
      className="store-container space-y-8 py-10 sm:py-14"
    >
      <div>
        <Breadcrumbs
          variant="compact"
          crumbs={[
            {
              href: "/",
              title: "Store",
              icon: <StoreHomeIcon aria-hidden className="shrink-0" />,
            },
            {
              href: "/reviews",
              title: "Reviews",
              current: true,
              icon: <FiStar aria-hidden className="shrink-0" />,
            },
          ]}
        />
        <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Heading size="h1" className="text-4xl sm:text-5xl">
              Customer Reviews
            </Heading>
            {summary && <ShopRating summary={summary} />}
          </div>
          <Button.Link
            href="/reviews/mine"
            variant="secondary"
            size="md"
            leftIcon={<FiMessageSquare aria-hidden />}
            className="w-full shrink-0 sm:w-auto"
          >
            My reviews
          </Button.Link>
        </div>
      </div>
      {!page ? (
        <Notice title="Reviews are taking a short break">
          We couldn&apos;t load reviews just now. Please try again in a few
          minutes.
        </Notice>
      ) : !page.total && !isRefinedReviewView(view) ? (
        <Notice title="No reviews yet">
          The first official Ryan review is still out there. Check back soon.
        </Notice>
      ) : (
        <RequestQueryParams>
          <ReviewFeed
            initial={page}
            initialView={{
              ...view,
              page: reviewPageNumber(page.offset, view.pageSize),
            }}
          />
        </RequestQueryParams>
      )}
    </main>
  );
}
