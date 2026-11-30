import type { ContentfulClientApi } from "contentful";

type Client = ContentfulClientApi<undefined>;
export type ContentfulReader = Pick<
  Client,
  "getEntries" | "getEntry" | "getContentType"
>;

/**
 * The Contentful client Playwright's server uses instead of the live space.
 *
 * Every content type answers as an empty collection, so a route without its
 * own fixture renders its CMS empty state rather than whatever the space holds
 * today. Routes with richer test data keep their per-page fixtures; this only
 * guarantees that no test run, local or CI, ever reads production content or
 * needs its credentials.
 */
function createFixtureContentfulClient(): ContentfulReader {
  const getEntries = (async (query?: { skip?: number; limit?: number }) => ({
    sys: { type: "Array" },
    items: [],
    total: 0,
    skip: query?.skip ?? 0,
    limit: query?.limit ?? 100,
  })) as unknown as Client["getEntries"];

  const getEntry = (async (id: string) => {
    throw new Error(`The test Contentful space has no entry ${id}.`);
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
