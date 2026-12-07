import type { EventDraft } from "@/utils/partiful";
import {
  LOCALE,
  cma,
  entryEditorUrl,
  listAll,
  localized,
  read,
} from "@/lib/contentful-management";
import type { CmaEntry, Localized } from "@/lib/contentful-management";

/**
 * Contentful reads and writes for the Partiful sync. Reads include drafts and
 * archived entries, so a dismissed (archived) draft is never recreated. Writes
 * leave events as drafts for a person to review.
 */
type CmaAsset = CmaEntry & {
  fields: { file?: Localized<{ url?: string }> };
};

/** Every `event` entry, including drafts and archived ones, paged past the 1,000 limit. */
const listEventEntries = async () => {
  const items = await listAll<CmaEntry>("/entries?content_type=event");
  return items.map((entry) => ({
    id: entry.sys.id,
    href: read<string>(entry, "href") ?? null,
    city: read<string>(entry, "city") ?? null,
    chapter: read<string[]>(entry, "chapter") ?? null,
  }));
};

/** The chapter options the `event.chapter` field accepts. */
const getChapterOptions = async () => {
  const type = await cma<{
    fields: { id: string; items?: { validations?: { in?: string[] }[] } }[];
  }>("/content_types/event");
  const field = type.fields.find((entry) => entry.id === "chapter");
  const options = field?.items?.validations?.find((rule) => rule.in)?.in;
  if (!options?.length) throw new Error("event.chapter has no allowed values");
  return options;
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Upload the cover image from its Partiful URL and publish the asset, so the
 * draft entry links to an image the site can show once the entry is published.
 */
const createCoverAsset = async (
  title: string,
  image: NonNullable<EventDraft["image"]>,
) => {
  const created = await cma<CmaAsset>("/assets", {
    method: "POST",
    body: {
      fields: {
        title: localized(title),
        file: localized({
          contentType: image.contentType,
          fileName: image.fileName,
          upload: image.url,
        }),
      },
    },
  });
  const { id } = created.sys;
  await cma(`/assets/${id}/files/${LOCALE}/process`, {
    method: "PUT",
    headers: { "X-Contentful-Version": String(created.sys.version) },
  });

  for (let attempt = 0; attempt < 10; attempt += 1) {
    await sleep(1_000);
    const asset = await cma<CmaAsset>(`/assets/${id}`);
    if (asset.fields.file?.[LOCALE]?.url) {
      await cma(`/assets/${id}/published`, {
        method: "PUT",
        headers: { "X-Contentful-Version": String(asset.sys.version) },
      });
      return id;
    }
  }
  throw new Error(
    `Contentful did not finish processing the cover for "${title}"`,
  );
};

/** Create an unpublished `event` entry; empty optional values are left out. */
const createEventDraft = async (draft: EventDraft, assetId: string | null) => {
  const fields: Record<string, Localized<unknown>> = {};
  for (const [key, value] of Object.entries(draft.fields)) {
    const empty = Array.isArray(value) ? value.length === 0 : value === "";
    if (!empty) fields[key] = localized(value);
  }
  if (assetId) {
    fields.coverImage = localized({
      sys: { type: "Link", linkType: "Asset", id: assetId },
    });
  }
  const entry = await cma<CmaEntry>("/entries", {
    method: "POST",
    headers: { "X-Contentful-Content-Type": "event" },
    body: { fields },
  });
  return entry.sys.id;
};

export {
  createCoverAsset,
  createEventDraft,
  entryEditorUrl,
  getChapterOptions,
  listEventEntries,
};
