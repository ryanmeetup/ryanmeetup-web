import type { EventDraft } from "@/utils/partiful";

/**
 * Minimal Contentful Management API client for the Partiful sync. Uses the
 * REST API directly; the sync only needs a handful of calls. Reads include
 * drafts and archived entries, so a dismissed (archived) draft is never
 * recreated. Writes leave events as drafts for a person to review.
 */
const LOCALE = "en-US";
const ENVIRONMENT = "master";

type Localized<T> = Record<string, T>;
type CmaEntry = {
  sys: { id: string; version: number };
  fields: Record<string, Localized<unknown> | undefined>;
};
type CmaAsset = CmaEntry & {
  fields: { file?: Localized<{ url?: string }> };
};

const config = () => {
  const space = process.env.CONTENTFUL_SPACE_ID?.trim();
  const token = process.env.CONTENTFUL_MANAGEMENT_TOKEN?.trim();
  if (!space || !token) {
    throw new Error(
      "CONTENTFUL_SPACE_ID and CONTENTFUL_MANAGEMENT_TOKEN are required",
    );
  }
  return { space, token };
};

const cma = async <T>(
  path: string,
  init: {
    method?: string;
    body?: unknown;
    headers?: Record<string, string>;
  } = {},
): Promise<T> => {
  const { space, token } = config();
  const response = await fetch(
    `https://api.contentful.com/spaces/${space}/environments/${ENVIRONMENT}${path}`,
    {
      method: init.method ?? "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/vnd.contentful.management.v1+json",
        ...init.headers,
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    },
  );
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `Contentful ${init.method ?? "GET"} ${path} failed with ${response.status}: ${detail.slice(0, 300)}`,
    );
  }
  // Some writes, such as asset processing, answer 204 with no body.
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
};

const localized = <T>(value: T): Localized<T> => ({ [LOCALE]: value });
const read = <T>(entry: CmaEntry, field: string) =>
  entry.fields[field]?.[LOCALE] as T | undefined;

/** Every `event` entry, including drafts and archived ones, paged past the 1,000 limit. */
const listEventEntries = async () => {
  const limit = 1000;
  const items: CmaEntry[] = [];
  for (;;) {
    const page = await cma<{ items: CmaEntry[]; total: number }>(
      `/entries?content_type=event&limit=${limit}&skip=${items.length}`,
    );
    items.push(...page.items);
    if (page.items.length === 0 || items.length >= page.total) break;
  }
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

const entryEditorUrl = (entryId: string) =>
  `https://app.contentful.com/spaces/${config().space}/entries/${entryId}`;

export {
  createCoverAsset,
  createEventDraft,
  entryEditorUrl,
  getChapterOptions,
  listEventEntries,
};
