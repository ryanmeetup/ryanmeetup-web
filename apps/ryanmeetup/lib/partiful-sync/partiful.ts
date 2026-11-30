import type { PartifulEvent } from "@/utils/partiful";

/**
 * Partiful has no public API. Its profile and event pages are Next.js pages
 * that embed their data as `__NEXT_DATA__` JSON, which is what this reads.
 * When that shape changes, these functions throw `PartifulShapeError` rather
 * than guessing, so the sync fails loudly instead of writing junk drafts.
 */
class PartifulShapeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PartifulShapeError";
  }
}

type PartifulListing = {
  id: string;
  startDate: string;
  status?: string;
  title?: string;
};

const USER_AGENT =
  "Mozilla/5.0 (compatible; RyanMeetupEventSync/1.0; +https://ryanmeetup.com)";

const fetchPageProps = async (url: string) => {
  const response = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "text/html" },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    throw new Error(`Partiful returned ${response.status} for ${url}`);
  }
  const html = await response.text();
  const json = html.match(
    /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/,
  )?.[1];
  if (!json) throw new PartifulShapeError(`No __NEXT_DATA__ on ${url}`);
  const pageProps = (JSON.parse(json) as { props?: { pageProps?: unknown } })
    .props?.pageProps;
  if (!pageProps || typeof pageProps !== "object") {
    throw new PartifulShapeError(`No pageProps on ${url}`);
  }
  return pageProps as Record<string, unknown>;
};

const isListing = (value: unknown): value is PartifulListing =>
  !!value &&
  typeof value === "object" &&
  typeof (value as PartifulListing).id === "string" &&
  typeof (value as PartifulListing).startDate === "string";

/** Every published event on a Partiful profile, newest data Partiful serves. */
const fetchProfileEvents = async (profileUrl: string) => {
  const props = await fetchPageProps(profileUrl);
  const events = props.initialPublishedEvents;
  if (!Array.isArray(events) || !events.every(isListing)) {
    throw new PartifulShapeError(
      "Profile page no longer lists initialPublishedEvents",
    );
  }
  return events;
};

/** Full details for one event, or null when it's gone or password-protected. */
const fetchEvent = async (id: string): Promise<PartifulEvent | null> => {
  const props = await fetchPageProps(`https://partiful.com/e/${id}`);
  if (props.passwordRequired) return null;
  const event = props.event as PartifulEvent | undefined;
  if (!event || event.id !== id) return null;
  if (typeof event.startDate !== "string" || typeof event.title !== "string") {
    throw new PartifulShapeError(
      `Event ${id} is missing its title or start date`,
    );
  }
  return event;
};

export { fetchEvent, fetchProfileEvents, PartifulShapeError };
export type { PartifulListing };
