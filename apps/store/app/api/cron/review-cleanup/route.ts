import { isCronRequest } from "@ryansle/shared-utils/cron";
import { privateJson } from "@/lib/request-guard";
import { getReviewCleanup, ReviewCleanupError } from "@/lib/review-cleanup";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Daily review and sign-in housekeeping; see `store_review_cleanup` in the RMT migrations. */
export async function GET(request: Request) {
  if (!isCronRequest(request))
    return privateJson(401, { error: "Unauthorized." });
  const cleanup = getReviewCleanup();
  if (!cleanup)
    return privateJson(503, { error: "Review cleanup is unavailable." });
  try {
    const result = await cleanup();
    console.info(JSON.stringify({ event: "store_review_cleanup", ...result }));
    return privateJson(200, result);
  } catch (error) {
    const step =
      error instanceof ReviewCleanupError ? error.step : "unexpected";
    console.error(
      JSON.stringify({ event: "store_review_cleanup_failed", step }),
    );
    return privateJson(500, {
      error: "Review cleanup could not be completed.",
    });
  }
}
