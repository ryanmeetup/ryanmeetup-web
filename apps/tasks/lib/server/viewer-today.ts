import { headers } from "next/headers";
import { toDateKey } from "@ryansle/shared-utils/dates";

/**
 * Today where the reader is, from the time zone Vercel derives from their
 * address. Vercel's own clock is UTC, already tomorrow on a US evening.
 */
export async function viewerToday() {
  const timeZone = (await headers()).get("x-vercel-ip-timezone");
  return toDateKey(new Date(), timeZone ?? undefined);
}
