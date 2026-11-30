import { createHash, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { ryanMeetupSocialProfileUrls } from "@ryanmeetup/brand/socials";
import { syncPartifulEvents } from "@/lib/partiful-sync";
import { PartifulShapeError } from "@/lib/partiful-sync/partiful";

export const runtime = "nodejs";
export const maxDuration = 60;

const noStore = { "Cache-Control": "no-store" } as const;

/** Vercel Cron sends `Authorization: Bearer $CRON_SECRET`. Compare digests so length leaks nothing. */
const authorized = (request: NextRequest) => {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(
    digest(request.headers.get("authorization") ?? ""),
    digest(`Bearer ${secret}`),
  );
};

/**
 * Daily: copy new upcoming events from the Ryan Meetup Partiful profile into
 * Contentful as drafts. Add `?dryRun=1` to see what it would create.
 */
export async function GET(request: NextRequest) {
  if (!authorized(request)) {
    return Response.json(
      { error: "Unauthorized." },
      { status: 401, headers: noStore },
    );
  }
  const dryRun = request.nextUrl.searchParams.get("dryRun") === "1";

  try {
    const result = await syncPartifulEvents({
      profileUrl: ryanMeetupSocialProfileUrls.partiful,
      dryRun,
    });
    console.info(
      JSON.stringify({
        event: "partiful_sync",
        dryRun,
        created: result.created.map((item) => item.partifulId),
        skipped: result.skipped.length,
        failed: result.failed,
      }),
    );
    // A partial failure still returns what succeeded, but as a 500 so the
    // cron run shows as failed in Vercel's logs.
    return Response.json(result, {
      status: result.failed.length ? 500 : 200,
      headers: noStore,
    });
  } catch (error) {
    const shape = error instanceof PartifulShapeError;
    console.error(
      JSON.stringify({
        event: "partiful_sync_failed",
        step: shape ? "partiful_shape" : "unexpected",
        message: error instanceof Error ? error.message : String(error),
      }),
    );
    return Response.json(
      {
        error: shape
          ? "Partiful's page format changed; the sync needs updating."
          : "Partiful sync could not be completed.",
      },
      { status: 500, headers: noStore },
    );
  }
}
