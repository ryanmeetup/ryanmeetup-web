import {
  buildEventDraft,
  getPartifulEventId,
  learnCityChapters,
} from "@/utils/partiful";
import type { EventDraftFields } from "@/utils/partiful";
import {
  createCoverAsset,
  createEventDraft,
  entryEditorUrl,
  getChapterOptions,
  listEventEntries,
} from "./contentful";
import { fetchEvent, fetchProfileEvents } from "./partiful";

type SyncedEvent = {
  partifulId: string;
  title: string;
  fields: EventDraftFields;
  warnings: string[];
  /** Contentful editor link; absent on a dry run. */
  entryUrl?: string;
};

type SyncResult = {
  dryRun: boolean;
  profileEvents: number;
  upcoming: number;
  alreadyInContentful: number;
  created: SyncedEvent[];
  skipped: { partifulId: string; reason: string }[];
  failed: { partifulId: string; error: string }[];
};

/**
 * Turn upcoming Partiful events that Contentful doesn't know about into draft
 * `event` entries. Events are matched by Partiful ID across every entry,
 * drafts and archived ones included: archive a draft to dismiss an event for
 * good. A dry run reads both sides and reports what it would create.
 */
const syncPartifulEvents = async (options: {
  profileUrl: string;
  dryRun?: boolean;
  now?: Date;
}): Promise<SyncResult> => {
  const dryRun = options.dryRun ?? false;
  const now = options.now ?? new Date();

  const [listings, entries, chapters] = await Promise.all([
    fetchProfileEvents(options.profileUrl),
    listEventEntries(),
    getChapterOptions(),
  ]);

  const known = new Set(
    entries.map((entry) => getPartifulEventId(entry.href)).filter(Boolean),
  );
  const cityChapters = learnCityChapters(entries);
  const upcoming = listings.filter(
    (listing) =>
      (listing.status ?? "PUBLISHED") === "PUBLISHED" &&
      new Date(listing.startDate).getTime() > now.getTime(),
  );
  const fresh = upcoming.filter((listing) => !known.has(listing.id));

  const result: SyncResult = {
    dryRun,
    profileEvents: listings.length,
    upcoming: upcoming.length,
    alreadyInContentful: upcoming.length - fresh.length,
    created: [],
    skipped: [],
    failed: [],
  };

  for (const listing of fresh) {
    try {
      const event = await fetchEvent(listing.id);
      if (!event) {
        result.skipped.push({
          partifulId: listing.id,
          reason: "Event page is unavailable or password-protected.",
        });
        continue;
      }
      if (event.visibility && event.visibility !== "public") {
        result.skipped.push({
          partifulId: listing.id,
          reason: "Event isn't public.",
        });
        continue;
      }

      const draft = buildEventDraft(event, { chapters, cityChapters });
      const synced: SyncedEvent = {
        partifulId: listing.id,
        title: draft.fields.title,
        fields: draft.fields,
        warnings: draft.warnings,
      };
      if (!dryRun) {
        const assetId = draft.image
          ? await createCoverAsset(draft.fields.title, draft.image)
          : null;
        synced.entryUrl = entryEditorUrl(
          await createEventDraft(draft, assetId),
        );
      }
      result.created.push(synced);
    } catch (error) {
      result.failed.push({
        partifulId: listing.id,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return result;
};

export { syncPartifulEvents };
export type { SyncResult };
