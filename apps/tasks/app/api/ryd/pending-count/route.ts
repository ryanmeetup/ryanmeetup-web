import { NextResponse } from "next/server";
import { countUnhandledRydSubmitters, rydContext } from "@/lib/server/ryd";

/**
 * The number on the sidebar's RY-D Verification entry: form submitters no
 * one has linked to an order or set aside. `null` when the form is not
 * connected or cannot be read. Same access as the queue, never cached.
 */
export async function GET(request?: Request) {
  const context = await rydContext();
  if ("response" in context) return context.response;
  return NextResponse.json(
    {
      pending: await countUnhandledRydSubmitters(context.admin, {
        signal: request?.signal,
      }),
    },
    { headers: { "cache-control": "no-store" } },
  );
}
