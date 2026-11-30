import type { ContentfulClientApi } from "contentful";
import { cmsEntries } from "./cms";

type Client = ContentfulClientApi<undefined>;
export type ContentfulReader = Pick<
  Client,
  "getEntries" | "getEntry" | "getContentType"
>;

type Query = {
  content_type?: string;
  order?: string | string[];
  skip?: number;
  limit?: number;
  [filter: `fields.${string}`]: unknown;
};

type Entry = {
  sys: {
    id: string;
    type: "Entry";
    updatedAt: string;
    contentType: { sys: { id: string } };
  };
  fields: Record<string, unknown>;
};

const entries: Entry[] = Object.entries(cmsEntries).flatMap(([type, list]) =>
  list.map((fields, index) => ({
    sys: {
      id: `${type}-${index + 1}`,
      type: "Entry" as const,
      // Later entries were edited later, so `sys.updatedAt` order is stable.
      updatedAt: new Date(Date.UTC(2026, 0, index + 1)).toISOString(),
      contentType: { sys: { id: type } },
    },
    fields,
  })),
);

/** The value an `order` key names, from `fields.*` or `sys.*`. */
function orderValue(entry: Entry, key: string) {
  const [scope, name] = key.split(".");
  const value =
    scope === "sys"
      ? entry.sys[name as keyof Entry["sys"]]
      : entry.fields[name];
  return typeof value === "string" || typeof value === "number" ? value : "";
}

/** The subset of Contentful's query language that fetchContent uses. */
function runQuery(query: Query = {}) {
  let items = entries.filter(
    (entry) =>
      !query.content_type ||
      entry.sys.contentType.sys.id === query.content_type,
  );
  for (const [key, expected] of Object.entries(query)) {
    if (key.startsWith("fields.")) {
      items = items.filter(
        (entry) => entry.fields[key.slice("fields.".length)] === expected,
      );
    }
  }
  const order =
    typeof query.order === "string" ? [query.order] : (query.order ?? []);
  for (const rule of [...order].reverse()) {
    const descending = rule.startsWith("-");
    const key = descending ? rule.slice(1) : rule;
    items = [...items].sort((a, b) => {
      const [left, right] = [orderValue(a, key), orderValue(b, key)];
      const result = left < right ? -1 : left > right ? 1 : 0;
      return descending ? -result : result;
    });
  }
  const skip = query.skip ?? 0;
  const limit = query.limit ?? 100;
  return {
    sys: { type: "Array" },
    items: items.slice(skip, skip + limit),
    total: items.length,
    skip,
    limit,
  };
}

/**
 * The Contentful client Playwright's server uses instead of the live space.
 *
 * It serves the entries in ./cms, so every CMS-backed route renders the same
 * known content on every run, and no test run, local or CI, ever reads
 * production content or needs its credentials. Content types with no fixture
 * entries answer as empty collections; routes with richer per-page fixtures
 * keep using those.
 */
function createFixtureContentfulClient(): ContentfulReader {
  const getEntries = (async (query?: Query) =>
    runQuery(query)) as unknown as Client["getEntries"];

  const getEntry = (async (id: string) => {
    const entry = entries.find((candidate) => candidate.sys.id === id);
    if (!entry)
      throw new Error(`The test Contentful space has no entry ${id}.`);
    return entry;
  }) as unknown as Client["getEntry"];

  const getContentType = (async (id: string) => ({
    sys: { id, type: "ContentType" },
    name: id,
    displayField: "",
    description: "",
    fields: [],
  })) as unknown as Client["getContentType"];

  return { getEntries, getEntry, getContentType };
}

export { createFixtureContentfulClient };
