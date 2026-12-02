import { NextResponse } from "next/server";
import { countPendingRydOrders, rydContext } from "@/lib/server/ryd";

/**
 * The number on the sidebar's RY-D Verification entry: all pending orders,
 * including those without a form submission. Same access as the queue,
 * never cached.
 */
export async function GET() {
  const context = await rydContext();
  if ("response" in context) return context.response;
  return NextResponse.json(
    {
      pending: await countPendingRydOrders(context.admin),
    },
    { headers: { "cache-control": "no-store" } },
  );
}
