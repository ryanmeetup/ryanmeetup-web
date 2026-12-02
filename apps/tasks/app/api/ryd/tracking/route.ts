import { NextResponse } from "next/server";
import { rydTrackingSchema } from "@/lib/api-schema";
import { databaseFailure } from "@/lib/server/api-response";
import { rydMutationFailure } from "@/lib/server/ryd-mutations";
import { readJson } from "@/lib/server/request";
import { rydContext } from "@/lib/server/ryd";
import {
  loadRydShippedOrders,
  saveRydTracking,
} from "@/lib/server/ryd-tracking";

/** The orders a label file is matched against: everything fulfillment has. */
export async function GET(request: Request) {
  const context = await rydContext();
  if ("response" in context) return context.response;
  try {
    return NextResponse.json(
      { orders: await loadRydShippedOrders(context.admin) },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    return databaseFailure(
      request,
      "ryd.tracking.read",
      error as { code?: string; message?: string },
      {
        error: "The shipped orders couldn't be read. Try again.",
      },
    );
  }
}

/** Save the labels a person confirmed, all or none. */
export async function POST(request: Request) {
  const context = await rydContext();
  if ("response" in context) return context.response;
  const parsed = await readJson(request, rydTrackingSchema);
  if ("response" in parsed) return parsed.response;
  try {
    return NextResponse.json(
      await saveRydTracking(
        context.admin,
        context.user.id,
        parsed.data.entries,
      ),
    );
  } catch (error) {
    return rydMutationFailure(
      request,
      "ryd.tracking",
      error,
      "The tracking couldn't be saved. Try again.",
    );
  }
}
