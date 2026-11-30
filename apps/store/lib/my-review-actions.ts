import type { BuyerReview } from "@ryanmeetup/reviews";
import {
  ANONYMOUS_REVIEWER_NAME,
  buyerReviewTimestamp,
  decodeBuyerReviewCursor,
  reviewDisplayName,
  reviewPhotoIdsSchema,
  reviewSubmissionSchema,
} from "@ryanmeetup/reviews";
import {
  matchesReviewViewer,
  reviewViewerChanged,
  reviewViewerKey,
} from "./review-viewer";
import type { CustomerSessionResult } from "./customer-account/session";
import { sameCustomerAccountSession } from "./customer-account/storage";
import {
  hasJsonBody,
  isSameOriginRead,
  isSameOriginRequest,
  privateJson as reply,
  readBoundedJsonObject,
} from "./request-guard";
import type { ReviewBackend } from "./review-backend";
import type {
  ReviewBuyerName,
  ReviewBuyerNameLookup,
} from "./review-purchases";
import type { MyReviewProduct, MyReviewView } from "./my-review-view";
import type { ProductCard } from "./shopify";
import { reviewWriteLimited } from "./review-write-limits";
import type { ReviewWriteLimiter } from "./review-write-limits";

const unavailable = () =>
  reply(503, {
    error: "Your reviews are temporarily unavailable. Please try again later.",
  });
const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export type MyReviewServices = {
  loadSession: () => Promise<CustomerSessionResult>;
  findBuyerName: ReviewBuyerNameLookup;
  backend: ReviewBackend | null;
  photosEnabled?: boolean;
  /** Storefront cards by numeric product ID, for thumbnails and links. A failed lookup only leaves them out. */
  productCards?: (productIds: string[]) => Promise<Record<string, ProductCard>>;
  /** Per-buyer edit budget. Omitted, edits are not budgeted; withdrawing never is. */
  limitWrites?: ReviewWriteLimiter | null;
};

async function reviewedProducts(
  reviews: BuyerReview[],
  productCards: MyReviewServices["productCards"],
): Promise<Record<string, MyReviewProduct>> {
  const ids = [...new Set(reviews.map((review) => review.item.productId))];
  if (!productCards || !ids.length) return {};
  const cards = await productCards(ids).catch(
    () => ({}) as Record<string, ProductCard>,
  );
  return Object.fromEntries(
    ids.flatMap((id) => {
      const card = cards[id];
      return card
        ? [
            [
              id,
              {
                href: `${card.href ?? `/products/${card.handle}`}#reviews`,
                image: card.image,
                options: card.options,
              },
            ],
          ]
        : [];
    }),
  );
}

async function sessionResult(load: MyReviewServices["loadSession"]) {
  return load().catch((): CustomerSessionResult => ({ status: "unavailable" }));
}
function sessionFailure(session: CustomerSessionResult) {
  return session.status === "sign_in_required"
    ? reply(401, { error: "Sign in to manage your reviews." })
    : unavailable();
}
async function recheckSession(
  first: Extract<CustomerSessionResult, { status: "authenticated" }>,
  load: MyReviewServices["loadSession"],
) {
  const current = await sessionResult(load);
  return current.status === "authenticated" &&
    !sameCustomerAccountSession(first.session, current.session)
    ? { status: "unavailable" as const }
    : current;
}

/** Initial server rendering and client paging share the same private buyer boundary. */
export async function loadMyReviewPage(
  cursor: string | null,
  {
    loadSession,
    backend,
    findBuyerName,
    photosEnabled = false,
    productCards,
  }: MyReviewServices,
): Promise<
  | { status: "ready"; view: MyReviewView }
  | { status: "sign_in_required" | "unavailable" }
> {
  if (!backend) return { status: "unavailable" };
  const session = await sessionResult(loadSession);
  if (session.status !== "authenticated") return session;
  try {
    const [page, buyerName] = await Promise.all([
      backend({
        operation: "reviews.mine",
        subject: session.session.subject,
        cursor,
      }),
      findBuyerName(session.session).catch(() => null),
    ]);
    const [products, current] = await Promise.all([
      reviewedProducts(page.reviews, productCards),
      recheckSession(session, loadSession),
    ]);
    return current.status === "authenticated"
      ? {
          status: "ready",
          view: {
            page,
            products,
            buyerName,
            // Equality marker only; neither a session lookup hash nor an authentication credential.
            viewerKey: reviewViewerKey(session.session),
            ...(photosEnabled ? { photosEnabled: true as const } : {}),
          },
        }
      : current;
  } catch {
    return { status: "unavailable" };
  }
}

/** One of the buyer's own reviews, for the dedicated edit route. Only the buyer's subject can find it. */
export async function loadMyReview(
  reviewId: string,
  {
    loadSession,
    backend,
    findBuyerName,
    photosEnabled = false,
    productCards,
  }: MyReviewServices,
): Promise<
  | {
      status: "ready";
      review: BuyerReview;
      product: MyReviewProduct | null;
      buyerName: ReviewBuyerName | null;
      viewerKey: string;
      photosEnabled: boolean;
    }
  | { status: "sign_in_required" | "unavailable" | "not_found" }
> {
  if (!uuid.test(reviewId)) return { status: "not_found" };
  if (!backend) return { status: "unavailable" };
  const session = await sessionResult(loadSession);
  if (session.status !== "authenticated") return session;
  try {
    const [review, buyerName] = await Promise.all([
      backend({
        operation: "review.mine",
        subject: session.session.subject,
        reviewId,
      }),
      findBuyerName(session.session).catch(() => null),
    ]);
    if (!review) return { status: "not_found" };
    const [products, current] = await Promise.all([
      reviewedProducts([review], productCards),
      recheckSession(session, loadSession),
    ]);
    return current.status === "authenticated"
      ? {
          status: "ready",
          review,
          product: products[review.item.productId] ?? null,
          buyerName,
          viewerKey: reviewViewerKey(session.session),
          photosEnabled,
        }
      : current;
  } catch {
    return { status: "unavailable" };
  }
}

export async function handleMyReviewPage(
  request: Request,
  services: MyReviewServices,
) {
  if (!isSameOriginRead(request))
    return reply(403, { error: "Manage reviews from this storefront." });
  const params = new URL(request.url).searchParams;
  const cursor = params.get("cursor");
  if (
    [...params.keys()].some((key) => key !== "cursor") ||
    params.getAll("cursor").length > 1 ||
    (cursor !== null && !decodeBuyerReviewCursor(cursor))
  ) {
    return reply(400, { error: "That review page could not be read." });
  }
  const result = await loadMyReviewPage(cursor, services);
  return result.status === "ready"
    ? reply(200, { ...result.view })
    : sessionFailure(result);
}

/** The authenticated subject and public name come only from the server. */
export async function handleMyReviewAction(
  request: Request,
  {
    loadSession,
    findBuyerName,
    backend,
    photosEnabled = false,
    limitWrites,
  }: MyReviewServices,
): Promise<Response> {
  if (!backend) return unavailable();
  if (!isSameOriginRequest(request))
    return reply(403, { error: "Manage reviews from this storefront." });
  if (!hasJsonBody(request))
    return reply(415, {
      error: "That change could not be read. Please try again.",
    });
  const parsed = await readBoundedJsonObject(request, 48 * 1024);
  if (parsed.status === "too-large")
    return reply(413, { error: "That review change is too large." });
  if (parsed.status !== "valid")
    return reply(400, {
      error: "That change could not be read. Please try again.",
    });
  const { action, reviewId, expectedUpdatedAt, photoIds, ...fields } =
    parsed.value;
  const hasPhotos = Object.hasOwn(parsed.value, "photoIds");
  if (hasPhotos && (action !== "edit" || !reviewPhotoIdsSchema(photoIds)))
    return reply(400, { error: "Those review photos could not be read." });
  if (hasPhotos && (photoIds as string[]).length && !photosEnabled)
    return unavailable();
  if (
    typeof reviewId !== "string" ||
    !uuid.test(reviewId) ||
    !buyerReviewTimestamp(expectedUpdatedAt) ||
    (action !== "edit" && action !== "withdraw")
  ) {
    return reply(400, {
      error: "That change could not be read. Please try again.",
    });
  }
  const submission = action === "edit" ? reviewSubmissionSchema(fields) : null;
  if (action === "edit" ? !submission : Object.keys(fields).length)
    return reply(400, { error: "Please complete every required field." });
  const session = await sessionResult(loadSession);
  if (session.status !== "authenticated") return sessionFailure(session);
  if (!matchesReviewViewer(request, session.session))
    return reviewViewerChanged();
  const subject = session.session.subject;
  if (action === "edit" && limitWrites) {
    const limit = await limitWrites("edit", { subject, request }).catch(
      () => null,
    );
    if (!limit) return unavailable();
    if (!limit.allowed) return reviewWriteLimited("edit", limit.retryAfter);
  }
  try {
    // A direct scoped read also finds reviews beyond the first page.
    const existing = await backend({
      operation: "review.mine",
      subject,
      reviewId,
    });
    if (!existing)
      return reply(404, { error: "That review isn't on your account." });
    if (existing.updatedAt !== expectedUpdatedAt)
      return reply(409, {
        error:
          "This review changed. Refresh your reviews before deciding again.",
      });
    let displayName = existing.current.displayName;
    if (submission?.nameStyle === "anonymous")
      displayName = ANONYMOUS_REVIEWER_NAME;
    else if (
      submission &&
      submission.nameStyle !== existing.current.nameStyle
    ) {
      const name = await findBuyerName(session.session).catch(() => null);
      if (!name?.firstName)
        return reply(503, {
          error:
            "Changing how your name appears is temporarily unavailable. Keep your current choice or go anonymous.",
        });
      displayName = reviewDisplayName(submission.nameStyle, name);
    }
    const current = await recheckSession(session, loadSession);
    if (current.status !== "authenticated") return sessionFailure(current);
    const outcome =
      action === "withdraw"
        ? await backend({
            operation: "review.withdraw",
            subject,
            reviewId,
            expectedUpdatedAt,
          })
        : await backend({
            operation: "review.edit",
            subject,
            reviewId,
            expectedUpdatedAt,
            submission: submission!,
            displayName,
            ...(hasPhotos ? { photoIds: photoIds as string[] } : {}),
          });
    if (outcome === "pending" || outcome === "withdrawn")
      return reply(200, { status: outcome });
    if (outcome === "conflict")
      return reply(409, {
        error:
          "This review changed. Refresh your reviews before deciding again.",
      });
    if (outcome === "invalid_photos")
      return reply(409, {
        error: "A review photo is unavailable. Upload it again before saving.",
      });
    if (outcome === "closed")
      return reply(409, {
        error: "This review can't be edited right now. Refresh your reviews.",
      });
    return reply(404, { error: "That review isn't on your account." });
  } catch {
    return unavailable();
  }
}
