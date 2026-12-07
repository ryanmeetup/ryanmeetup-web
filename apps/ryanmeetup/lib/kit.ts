/**
 * Minimal Kit (formerly ConvertKit) API v4 client for the chapter emails.
 * Server only: the API key can read and email the whole list.
 * Reference: https://developers.kit.com/api-reference
 */

type KitTag = { id: number; name: string; subscriberCount: number };

const apiKey = () => {
  const key = process.env.KIT_API_KEY?.trim();
  if (!key) throw new Error("KIT_API_KEY is required");
  return key;
};

const isKitConfigured = () => Boolean(process.env.KIT_API_KEY?.trim());

const kit = async <T>(
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<T> => {
  const response = await fetch(`https://api.kit.com/v4${path}`, {
    method: init.method ?? "GET",
    headers: {
      "X-Kit-Api-Key": apiKey(),
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `Kit ${init.method ?? "GET"} ${path} failed with ${response.status}: ${detail.slice(0, 300)}`,
    );
  }
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
};

/** Every tag with its subscriber count, keyed by name. */
const listTags = async () => {
  const tags = new Map<string, KitTag>();
  let after: string | null = null;
  for (;;) {
    const query = new URLSearchParams({
      per_page: "1000",
      include: "subscriber_count",
    });
    if (after) query.set("after", after);
    const page = await kit<{
      tags: { id: number; name: string; subscriber_count?: number }[];
      pagination: { has_next_page: boolean; end_cursor: string | null };
    }>(`/tags?${query}`);
    for (const tag of page.tags) {
      tags.set(tag.name, {
        id: tag.id,
        name: tag.name,
        subscriberCount: tag.subscriber_count ?? 0,
      });
    }
    if (!page.pagination.has_next_page || !page.pagination.end_cursor) break;
    after = page.pagination.end_cursor;
  }
  return tags;
};

/** Kit returns the existing tag when one has this name. */
const ensureTag = async (name: string) => {
  const { tag } = await kit<{ tag: { id: number } }>("/tags", {
    method: "POST",
    body: { name },
  });
  return tag.id;
};

/** Send a broadcast now to the subscribers with one tag. */
const sendTagBroadcast = async (input: {
  tagId: number;
  subject: string;
  previewText: string;
  html: string;
  description: string;
}) => {
  const now = new Date().toISOString();
  const { broadcast } = await kit<{ broadcast: { id: number } }>(
    "/broadcasts",
    {
      method: "POST",
      body: {
        subject: input.subject,
        preview_text: input.previewText,
        content: input.html,
        description: input.description,
        public: false,
        published_at: now,
        send_at: now,
        subscriber_filter: [
          {
            all: [{ type: "tag", ids: [input.tagId] }],
            any: null,
            none: null,
          },
        ],
      },
    },
  );
  return broadcast.id;
};

/**
 * Follow chapters by email. A new subscriber starts inactive and joins the
 * signup form, whose double opt-in email confirms them; an existing subscriber
 * keeps their state. Tags apply either way, so a confirmed follower receives
 * their chapters' emails.
 */
const subscribeToTags = async (input: {
  email: string;
  tagIds: number[];
  referrer?: string;
}) => {
  const formId = process.env.KIT_FORM_ID?.trim();
  if (!formId) throw new Error("KIT_FORM_ID is required");

  await kit("/subscribers", {
    method: "POST",
    body: { email_address: input.email, state: "inactive" },
  });
  await kit(`/forms/${formId}/subscribers`, {
    method: "POST",
    body: { email_address: input.email, referrer: input.referrer ?? null },
  });
  for (const tagId of input.tagIds) {
    await kit(`/tags/${tagId}/subscribers`, {
      method: "POST",
      body: { email_address: input.email },
    });
  }
};

export {
  ensureTag,
  isKitConfigured,
  listTags,
  sendTagBroadcast,
  subscribeToTags,
};
export type { KitTag };
