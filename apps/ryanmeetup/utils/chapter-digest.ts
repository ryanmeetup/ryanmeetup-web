/**
 * The weekly chapter email: which events go to which chapter, and what the
 * email says. Pure, so the cron job and its tests share one implementation.
 */

/** The `event.chapter` value that marks a national event. */
const NATIONAL_CHAPTER = "Main";

type DigestEvent = {
  id: string;
  title: string;
  description: string;
  href: string;
  /** ISO date, e.g. "2026-12-05". */
  date: string;
  /** Editors' display string, e.g. "Sat, Dec 5, 2026 @ 6:00 PM MST". */
  dateTime: string;
  city: string;
  venue: string;
  chapter: string[];
  coverImageUrl?: string;
};

type DigestChapter = { city: string; slug: string };

type ChapterDigest = {
  chapter: DigestChapter;
  /** The chapter's own new events. */
  local: DigestEvent[];
  /** New national events, which every chapter's email includes. */
  national: DigestEvent[];
};

const isNational = (event: DigestEvent) =>
  event.chapter.includes(NATIONAL_CHAPTER);

const byDate = (a: DigestEvent, b: DigestEvent) => a.date.localeCompare(b.date);

/**
 * One digest per chapter that has something new. National events go to every
 * chapter and appear once, in the national section, even when an event also
 * names the chapter.
 */
const planChapterDigests = (
  events: DigestEvent[],
  chapters: DigestChapter[],
): ChapterDigest[] => {
  const national = events.filter(isNational).sort(byDate);
  return chapters
    .map((chapter) => ({
      chapter,
      local: events
        .filter(
          (event) => !isNational(event) && event.chapter.includes(chapter.city),
        )
        .sort(byDate),
      national,
    }))
    .filter((digest) => digest.local.length + digest.national.length > 0);
};

/** Events no email will carry: not national, and no chapter on the list. */
const findUnroutedEvents = (
  events: DigestEvent[],
  chapters: DigestChapter[],
) => {
  const cities = new Set(chapters.map((chapter) => chapter.city));
  return events.filter(
    (event) =>
      !isNational(event) && !event.chapter.some((city) => cities.has(city)),
  );
};

/** The Kit tag that marks a subscriber as following a chapter. */
const chapterTagName = (city: string) => `Chapter: ${city}`;

const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const truncate = (value: string, length: number) =>
  value.length <= length ? value : `${value.slice(0, length - 1).trimEnd()}…`;

const digestSubject = ({ chapter, local, national }: ChapterDigest) => {
  if (local.length === 1) return `New in ${chapter.city}: ${local[0].title}`;
  if (local.length > 1)
    return `${local.length} new Ryan Meetups in ${chapter.city}`;
  if (national.length === 1) return `New Ryan Meetup: ${national[0].title}`;
  return `${national.length} new national Ryan Meetups`;
};

const renderEvent = (event: DigestEvent) => {
  const href = escapeHtml(event.href);
  const place = [event.venue, event.city].filter(Boolean).join(", ");
  return [
    `<div style="margin:0 0 32px">`,
    event.coverImageUrl
      ? `<a href="${href}"><img src="${escapeHtml(`${event.coverImageUrl}?w=1200&fm=jpg&q=80`)}" alt="" width="560" style="display:block;width:100%;max-width:560px;height:auto;border-radius:12px;margin:0 0 12px"></a>`
      : "",
    `<h3 style="margin:0 0 4px"><a href="${href}">${escapeHtml(event.title)}</a></h3>`,
    `<p style="margin:0 0 8px"><strong>${escapeHtml(event.dateTime)}</strong>${place ? `<br>${escapeHtml(place)}` : ""}</p>`,
    event.description
      ? `<p style="margin:0 0 12px">${escapeHtml(event.description)}</p>`
      : "",
    `<p style="margin:0"><a href="${href}">RSVP</a></p>`,
    `</div>`,
  ].join("");
};

/**
 * The email body. Kit wraps it in the account's email template, which adds
 * the unsubscribe link and mailing address.
 */
const renderDigestEmail = (digest: ChapterDigest, siteUrl: string) => {
  const { chapter, local, national } = digest;
  const chapterUrl = `${siteUrl}/chapters/${chapter.slug}`;
  const html = [
    `<p>New on the calendar since last week. Grab your Ryans and come along.</p>`,
    local.length
      ? `<h2>Ryan Meetup ${escapeHtml(chapter.city)}</h2>${local.map(renderEvent).join("")}`
      : "",
    national.length
      ? `<h2>National events</h2>${national.map(renderEvent).join("")}`
      : "",
    `<p><a href="${escapeHtml(chapterUrl)}">See every ${escapeHtml(chapter.city)} event</a></p>`,
    `<p>You're getting this because you follow the ${escapeHtml(chapter.city)} chapter. No Bryans allowed.</p>`,
  ].join("");

  return {
    subject: digestSubject(digest),
    previewText: truncate(
      [...local, ...national].map((event) => event.title).join(" · "),
      140,
    ),
    html,
  };
};

export {
  NATIONAL_CHAPTER,
  chapterTagName,
  escapeHtml,
  findUnroutedEvents,
  planChapterDigests,
  renderDigestEmail,
};
export type { ChapterDigest, DigestChapter, DigestEvent };
