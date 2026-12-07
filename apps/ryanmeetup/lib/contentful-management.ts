/**
 * Minimal Contentful Management API client over REST, shared by the jobs that
 * write to Contentful: the Partiful sync and the weekly chapter email. Reads
 * through it include drafts and archived entries.
 */
const LOCALE = "en-US";
const ENVIRONMENT = "master";

type Localized<T> = Record<string, T>;
type CmaEntry = {
  sys: {
    id: string;
    version: number;
    publishedVersion?: number;
    archivedVersion?: number;
  };
  fields: Record<string, Localized<unknown> | undefined>;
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

/** Every entry a collection path returns, paged past the 1,000 limit. */
const listAll = async <T extends CmaEntry>(path: string) => {
  const limit = 1000;
  const separator = path.includes("?") ? "&" : "?";
  const items: T[] = [];
  for (;;) {
    const page = await cma<{ items: T[]; total: number }>(
      `${path}${separator}limit=${limit}&skip=${items.length}`,
    );
    items.push(...page.items);
    if (page.items.length === 0 || items.length >= page.total) break;
  }
  return items;
};

const localized = <T>(value: T): Localized<T> => ({ [LOCALE]: value });
const read = <T>(entry: CmaEntry, field: string) =>
  entry.fields[field]?.[LOCALE] as T | undefined;

const entryEditorUrl = (entryId: string) =>
  `https://app.contentful.com/spaces/${config().space}/entries/${entryId}`;

export { LOCALE, cma, entryEditorUrl, listAll, localized, read };
export type { CmaEntry, Localized };
