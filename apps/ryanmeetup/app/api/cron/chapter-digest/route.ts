import { isCronRequest } from "@ryansle/shared-utils/cron";
import type { NextRequest } from "next/server";
import { runChapterDigest } from "@/lib/chapter-digest";

export const runtime = "nodejs";
export const maxDuration = 120;

const noStore = { "Cache-Control": "no-store" } as const;

/**
 * Weekly: email each active chapter's followers its new events and the new
 * national ones. Add `?dryRun=1` to see what it would send.
 */
export async function GET(request: NextRequest) {
  if (!isCronRequest(request)) {
    return Response.json(
      { error: "Unauthorized." },
      { status: 401, headers: noStore },
    );
  }
  const dryRun = request.nextUrl.searchParams.get("dryRun") === "1";

  try {
    const result = await runChapterDigest({ dryRun });
    console.info(
      JSON.stringify({
        event: "chapter_digest",
        dryRun,
        digests: result.digests.map(({ chapter, status, followers }) => ({
          chapter,
          status,
          followers,
        })),
        announced: result.announced.length,
        unrouted: result.unrouted.length,
        failed: result.failed,
      }),
    );
    // A partial failure still reports what went out, but as a 500 so the
    // cron run shows as failed in Vercel's logs.
    return Response.json(result, {
      status: result.failed.length ? 500 : 200,
      headers: noStore,
    });
  } catch (error) {
    console.error(
      JSON.stringify({
        event: "chapter_digest_failed",
        message: error instanceof Error ? error.message : String(error),
      }),
    );
    return Response.json(
      { error: "The chapter email could not be sent." },
      { status: 500, headers: noStore },
    );
  }
}
