import { convertImageUrl } from "@ryanmeetup/utils";
import type { ContentfulImage, RyanChapter, RyanEvent } from "@/lib/types";
import { fetchAnnounceableEvents, fetchChapters } from "@/actions/fetchContent";
import { LOCALE, cma, listAll, read } from "@/lib/contentful-management";
import type { CmaEntry } from "@/lib/contentful-management";
import { isKitConfigured, listTags, sendTagBroadcast } from "@/lib/kit";
import type { KitTag } from "@/lib/kit";
import {
  chapterTagName,
  findUnroutedEvents,
  planChapterDigests,
  renderDigestEmail,
} from "@/utils/chapter-digest";
import type { DigestEvent } from "@/utils/chapter-digest";
import { SITE_URL } from "@/utils/metadata";

/**
 * The weekly chapter email. Sends each active chapter's followers the events
 * published and marked "Ready to announce" since the last run, plus new
 * national events, then stamps each event's `announcedAt` so it goes out once.
 */

type DigestStatus = "sent" | "would-send" | "no-followers" | "failed";

type DigestReport = {
  chapter: string;
  status: DigestStatus;
  followers: number | null;
  subject: string;
  local: string[];
  national: string[];
  broadcastId?: number;
  error?: string;
};

const toDigestEvent = (
  id: string,
  fields: Partial<RyanEvent>,
): DigestEvent => ({
  id,
  title: fields.title ?? "",
  description: fields.description ?? "",
  href: fields.href ?? "",
  date: fields.date ?? "",
  dateTime: fields.dateTime ?? "",
  city: fields.city ?? "",
  venue: fields.venue ?? "",
  chapter: fields.chapter ?? [],
  coverImageUrl: convertImageUrl(fields.coverImage as ContentfulImage),
});

/**
 * `announcedAt` lives on the entry's draft, which only the Management API
 * reads, so a stamp written while an editor has unpublished changes still
 * counts.
 */
const listAnnouncedIds = async () => {
  const entries = await listAll<CmaEntry>(
    "/entries?content_type=event&fields.announce=true&select=sys,fields.announcedAt",
  );
  return new Set(
    entries
      .filter((entry) => read<string>(entry, "announcedAt"))
      .map((entry) => entry.sys.id),
  );
};

/**
 * Stamp `announcedAt`. Republish only when the entry had no unpublished
 * changes, so the job never publishes an editor's work in progress.
 */
const markAnnounced = async (id: string, at: string) => {
  const entry = await cma<CmaEntry>(`/entries/${id}`);
  const clean =
    entry.sys.publishedVersion !== undefined &&
    entry.sys.version === entry.sys.publishedVersion + 1;
  const patched = await cma<CmaEntry>(`/entries/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json-patch+json",
      "X-Contentful-Version": String(entry.sys.version),
    },
    body: [{ op: "add", path: "/fields/announcedAt", value: { [LOCALE]: at } }],
  });
  if (clean) {
    await cma(`/entries/${id}/published`, {
      method: "PUT",
      headers: { "X-Contentful-Version": String(patched.sys.version) },
    });
  }
};

const runChapterDigest = async ({
  dryRun,
  now = new Date(),
}: {
  dryRun: boolean;
  now?: Date;
}) => {
  if (!dryRun && !isKitConfigured()) throw new Error("KIT_API_KEY is required");

  const today = now.toISOString().slice(0, 10);
  const [published, chapters, announced] = await Promise.all([
    fetchAnnounceableEvents(today),
    fetchChapters() as Promise<RyanChapter[]>,
    listAnnouncedIds(),
  ]);
  const pending = published
    .filter((entry) => !announced.has(entry.id))
    .map((entry) =>
      toDigestEvent(entry.id, entry.fields as Partial<RyanEvent>),
    );
  const active = chapters
    .filter((chapter) => chapter.active)
    .map(({ city, slug }) => ({ city, slug }));
  const digests = planChapterDigests(pending, active);
  const tags: Map<string, KitTag> | null = isKitConfigured()
    ? await listTags()
    : null;

  const reports: DigestReport[] = [];
  // An event counts as announced once every email meant to carry it went out
  // or had no one to go to.
  const undelivered = new Set<string>();

  for (const digest of digests) {
    const email = renderDigestEmail(digest, SITE_URL);
    const tag = tags?.get(chapterTagName(digest.chapter.city));
    const followers = tags ? (tag?.subscriberCount ?? 0) : null;
    const report: DigestReport = {
      chapter: digest.chapter.city,
      status: "would-send",
      followers,
      subject: email.subject,
      local: digest.local.map((event) => event.title),
      national: digest.national.map((event) => event.title),
    };
    reports.push(report);

    if (followers === 0 || !tag) {
      if (tags) report.status = "no-followers";
      continue;
    }
    if (dryRun) continue;

    try {
      report.broadcastId = await sendTagBroadcast({
        tagId: tag.id,
        subject: email.subject,
        previewText: email.previewText,
        html: email.html,
        description: `Weekly chapter email: ${digest.chapter.city}, ${today}`,
      });
      report.status = "sent";
    } catch (error) {
      report.status = "failed";
      report.error = error instanceof Error ? error.message : String(error);
      for (const event of [...digest.local, ...digest.national]) {
        undelivered.add(event.id);
      }
    }
  }

  const unrouted = findUnroutedEvents(pending, active);
  const unroutedIds = new Set(unrouted.map((event) => event.id));
  const toMark = pending.filter(
    (event) => !undelivered.has(event.id) && !unroutedIds.has(event.id),
  );
  const markFailures: { id: string; error: string }[] = [];
  if (!dryRun) {
    const at = now.toISOString();
    for (const event of toMark) {
      try {
        await markAnnounced(event.id, at);
      } catch (error) {
        markFailures.push({
          id: event.id,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }
  }

  return {
    dryRun,
    today,
    digests: reports,
    announced: dryRun ? [] : toMark.map((event) => event.title),
    /** Events left pending because no active chapter would receive them. */
    unrouted: unrouted.map((event) => ({
      title: event.title,
      chapter: event.chapter,
    })),
    failed: [
      ...reports
        .filter((report) => report.status === "failed")
        .map((report) => ({ chapter: report.chapter, error: report.error })),
      ...markFailures,
    ],
  };
};

export { runChapterDigest };
