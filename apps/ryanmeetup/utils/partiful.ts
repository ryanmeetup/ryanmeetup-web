import { getRegionTimeZone, resolveRegionCode } from "@/utils/regions";

/**
 * The slice of a Partiful event page's `pageProps.event` the sync reads.
 * Partiful has no public API; this mirrors the JSON its event pages embed,
 * so every field is optional and narrowed before use.
 */
type PartifulEvent = {
  id: string;
  title?: string;
  description?: string | null;
  startDate?: string;
  timezone?: string | null;
  status?: string;
  visibility?: string | null;
  location?: string | null;
  locationInfo?: {
    type?: string;
    value?: string;
    displayName?: string;
    mapsInfo?: {
      name?: string;
      approximateLocation?: string;
      addressLines?: string[];
    };
  } | null;
  image?: {
    url?: string;
    contentType?: string;
    name?: string;
    upload?: { url?: string; contentType?: string; name?: string };
  } | null;
};

/** Fields the Contentful `event` content type stores, before the cover image is attached. */
type EventDraftFields = {
  title: string;
  description: string;
  href: string;
  date: string;
  dateTime: string;
  city: string;
  venue: string;
  chapter: string[];
};

type ChapterMatch = { chapter: string; reason: string } | null;

type EventDraft = {
  fields: EventDraftFields;
  chapterReason: string | null;
  image: { url: string; contentType: string; fileName: string } | null;
  /** Things a person should check before publishing the draft. */
  warnings: string[];
};

/** The Contentful `event.description` field is a Symbol, capped at 256 characters. */
const DESCRIPTION_LIMIT = 256;

/** Words whose trailing period doesn't end a sentence ("Wild vs. Senators"). */
const ABBREVIATIONS = new Set([
  "vs",
  "st",
  "ave",
  "blvd",
  "rd",
  "dr",
  "mr",
  "mrs",
  "ms",
  "jr",
  "sr",
  "mt",
  "ft",
  "no",
  "approx",
  "etc",
  "e.g",
  "i.e",
]);

/** Names chapter hosts use for a chapter that differ from its Contentful value. */
const CHAPTER_ALIASES: Record<string, string> = {
  "twin cities": "Minneapolis",
  "st. paul": "Minneapolis",
  "saint paul": "Minneapolis",
  "bay area": "San Francisco",
  nyc: "New York",
  "capital region": "Albany",
};

/** Partiful's public event ID from either the guest link or a host's edit link. */
const getPartifulEventId = (href: string | null | undefined) =>
  href?.match(/partiful\.com\/(?:e|events)\/([A-Za-z0-9]+)/)?.[1] ?? null;

const publicEventUrl = (id: string) => `https://partiful.com/e/${id}`;

/** Drop decorative emoji Partiful titles often lead or trail with. */
const cleanTitle = (title: string) =>
  title
    .replace(/^(?:\p{Extended_Pictographic}|️|‍|\s)+/u, "")
    .replace(/(?:\p{Extended_Pictographic}|️|‍|\s)+$/u, "")
    .trim();

/**
 * Opening prose of a Partiful description, within the Contentful limit.
 * Stops before the first list, emoji-led line, or line ending in a colon, and cuts at a sentence end
 * when one fits, otherwise at a word boundary with an ellipsis.
 */
const summarizeDescription = (text: string, limit = DESCRIPTION_LIMIT) => {
  const prose: string[] = [];
  for (const rawLine of text.replace(/​/g, "").split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;
    // A list, an emoji-led line, or the line introducing one ends the prose.
    if (/^(?:[-*•·]|\d+[.)]|\p{Extended_Pictographic})/u.test(line)) break;
    if (line.endsWith(":")) break;
    prose.push(line);
    if (prose.join(" ").length >= limit) break;
  }
  const joined = prose.join(" ").replace(/\s+/g, " ").trim();
  if (joined.length <= limit) return { text: joined, truncated: false };

  const window = joined.slice(0, limit);
  let sentenceEnd = -1;
  for (const match of window.matchAll(/([\p{L}.]*)[.!?](?=\s)/gu)) {
    if (match[0].endsWith(".") && ABBREVIATIONS.has(match[1].toLowerCase()))
      continue;
    sentenceEnd = match.index + match[0].length - 1;
  }
  if (sentenceEnd >= limit / 3) {
    return { text: window.slice(0, sentenceEnd + 1), truncated: true };
  }
  const wordEnd = window.slice(0, limit - 1).lastIndexOf(" ");
  return {
    text: `${window.slice(0, wordEnd > 0 ? wordEnd : limit - 1).replace(/[\s,;:-]+$/, "")}…`,
    truncated: true,
  };
};

/** Venue name, "City, ST", and region code from Partiful's location data. */
const parseLocation = (event: PartifulEvent) => {
  const info = event.locationInfo;
  const maps = info?.mapsInfo;
  const venue = (
    maps?.name ??
    info?.displayName ??
    event.location?.split(",")[0] ??
    ""
  ).trim();

  const approximate = maps?.approximateLocation?.trim() ?? "";
  const [cityPart, regionPart] = approximate.split(/,\s*(?=[^,]+$)/);
  const regionCode = regionPart ? resolveRegionCode(regionPart) : null;
  const city =
    cityPart && regionCode ? `${cityPart.trim()}, ${regionCode}` : approximate;

  return { venue, city, regionCode };
};

const partsIn = (instant: Date, timeZone: string) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).formatToParts(instant);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return {
    weekday: get("weekday"),
    month: get("month"),
    day: get("day"),
    year: get("year"),
    time: `${get("hour")}:${get("minute")} ${get("dayPeriod")}`,
    zone: get("timeZoneName"),
  };
};

/**
 * Contentful's `date` and `dateTime` label, matching the site's existing
 * "Sat, Oct 24, 2026 @ 12:00 PM PDT" format.
 *
 * The calendar day and clock time are read in `clockZone`; the zone label
 * comes from `labelZone` (defaulting to the same zone). Passing Partiful's
 * timezone as the clock and the venue's as the label keeps the time a host
 * typed ("4:30") while naming the venue's zone ("CST").
 */
const formatEventSchedule = (
  instant: Date,
  clockZone: string,
  labelZone: string = clockZone,
) => {
  const clock = partsIn(instant, clockZone);
  const zone = partsIn(instant, labelZone).zone;
  const isoDay = new Intl.DateTimeFormat("en-CA", {
    timeZone: clockZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
  return {
    date: isoDay,
    dateTime: `${clock.weekday}, ${clock.month} ${clock.day}, ${clock.year} @ ${clock.time} ${zone}`,
    localTime: `${clock.time} ${zone}`,
  };
};

const normalizeCity = (city: string) =>
  city
    .toLowerCase()
    .replace(/^saint\s/, "st ")
    .replace(/\./g, "")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Each city's usual chapter, learned from existing Contentful events that
 * name exactly one chapter besides Main. Multi-chapter and national events
 * say nothing about where a city belongs, so they are ignored.
 */
const learnCityChapters = (
  entries: { city?: string | null; chapter?: string[] | null }[],
) => {
  const counts = new Map<string, Map<string, number>>();
  for (const { city, chapter } of entries) {
    const local = (chapter ?? []).filter((name) => name !== "Main");
    if (!city || local.length !== 1) continue;
    const key = normalizeCity(city);
    const tally = counts.get(key) ?? new Map<string, number>();
    tally.set(local[0], (tally.get(local[0]) ?? 0) + 1);
    counts.set(key, tally);
  }
  const learned = new Map<string, string>();
  for (const [city, tally] of counts) {
    const [best] = [...tally.entries()].sort((a, b) => b[1] - a[1]);
    learned.set(city, best[0]);
  }
  return learned;
};

const escapeRegExp = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const mentions = (text: string, name: string) =>
  new RegExp(`(?:^|[^\\p{L}])${escapeRegExp(name)}(?:$|[^\\p{L}])`, "iu").test(
    text,
  );

/**
 * Best chapter guess, strongest signal first: an explicit "Ryan Meetup X
 * Chapter" line, a chapter named in the title, the city's usual chapter,
 * then a city that shares a chapter's name. Never guesses Main.
 */
const inferChapter = (
  input: { title: string; description: string; city: string },
  chapters: string[],
  cityChapters: Map<string, string>,
): ChapterMatch => {
  const local = chapters.filter((name) => name !== "Main");
  const resolveName = (raw: string) => {
    const key = raw.trim().toLowerCase();
    return (
      local.find((name) => name.toLowerCase() === key) ??
      (CHAPTER_ALIASES[key] && local.includes(CHAPTER_ALIASES[key])
        ? CHAPTER_ALIASES[key]
        : null)
    );
  };

  const explicit = `${input.title}\n${input.description}`.match(
    /Ryan Meetup ([\p{L} .'-]+?) Chapter/iu,
  );
  const fromExplicit = explicit && resolveName(explicit[1]);
  if (fromExplicit) {
    return { chapter: fromExplicit, reason: `"${explicit[0]}" in the listing` };
  }

  const titled = [...local, ...Object.keys(CHAPTER_ALIASES)]
    .sort((a, b) => b.length - a.length)
    .find((name) => mentions(input.title, name));
  const fromTitle = titled && resolveName(titled);
  if (fromTitle)
    return { chapter: fromTitle, reason: `"${titled}" in the title` };

  if (input.city) {
    const cityName = input.city.split(",")[0];
    const learned = cityChapters.get(normalizeCity(input.city));
    if (learned && local.includes(learned)) {
      return { chapter: learned, reason: `past ${cityName} events` };
    }
    const named = resolveName(cityName);
    if (named) return { chapter: named, reason: `held in ${cityName}` };
  }

  return null;
};

/** Map a Partiful event to Contentful `event` fields plus review notes. */
const buildEventDraft = (
  event: PartifulEvent,
  context: { chapters: string[]; cityChapters: Map<string, string> },
): EventDraft => {
  const warnings: string[] = [];
  const title = cleanTitle(event.title ?? "");
  const description = summarizeDescription(event.description ?? "");
  if (description.truncated) {
    warnings.push(
      "Description was shortened to fit Contentful's 256 characters.",
    );
  }
  if (!description.text) warnings.push("Partiful listing has no description.");

  const { venue, city, regionCode } = parseLocation(event);
  if (!venue || !city) {
    warnings.push("Partiful listing has no venue or city yet; fill them in.");
  }

  // Partiful saves the time in the creating account's zone, which is often
  // Eastern even for a West Coast chapter. Hosts type the venue's local time,
  // so keep that clock time and label it with the venue's zone.
  const regionZone = regionCode ? getRegionTimeZone(regionCode) : null;
  const clockZone = event.timezone ?? regionZone ?? "America/New_York";
  const venueZone = regionZone ?? clockZone;
  const instant = new Date(event.startDate ?? "");
  const schedule = formatEventSchedule(instant, clockZone, venueZone);
  if (venueZone !== clockZone) {
    const guestView = formatEventSchedule(instant, venueZone);
    warnings.push(
      `Partiful has this event in ${clockZone}, so local guests see it start at ${guestView.localTime}. The site shows ${schedule.localTime}; fix the timezone on Partiful if that's the real start.`,
    );
  }
  if (!regionZone) {
    warnings.push(
      `No venue yet, so the time is labeled with Partiful's timezone (${venueZone}); confirm it once the venue is set.`,
    );
  }

  const match = inferChapter(
    { title, description: event.description ?? "", city },
    context.chapters,
    context.cityChapters,
  );
  if (!match) warnings.push("No chapter matched; pick one before publishing.");
  else
    warnings.push(
      `Chapter guessed from ${match.reason}; add Main if it's national.`,
    );

  const imageUrl = event.image?.upload?.url ?? event.image?.url;
  const contentType =
    event.image?.upload?.contentType ??
    event.image?.contentType ??
    "image/jpeg";
  const extension = contentType.split("/")[1]?.replace("jpeg", "jpg") ?? "jpg";
  if (!imageUrl) warnings.push("Partiful listing has no cover image.");

  return {
    fields: {
      title,
      description: description.text,
      href: publicEventUrl(event.id),
      date: schedule.date,
      dateTime: schedule.dateTime,
      city,
      venue,
      chapter: match ? [match.chapter] : [],
    },
    chapterReason: match?.reason ?? null,
    image: imageUrl
      ? {
          url: imageUrl,
          contentType,
          fileName: `partiful-${event.id}.${extension}`,
        }
      : null,
    warnings,
  };
};

export {
  buildEventDraft,
  cleanTitle,
  formatEventSchedule,
  getPartifulEventId,
  inferChapter,
  learnCityChapters,
  parseLocation,
  publicEventUrl,
  summarizeDescription,
};
export type { EventDraft, EventDraftFields, PartifulEvent };
