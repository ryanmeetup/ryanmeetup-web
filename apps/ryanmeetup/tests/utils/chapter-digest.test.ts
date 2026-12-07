import { expect, test } from "@playwright/test";

import {
  findUnroutedEvents,
  planChapterDigests,
  renderDigestEmail,
} from "@/utils/chapter-digest";
import type { DigestEvent } from "@/utils/chapter-digest";

const event = (
  id: string,
  chapter: string[],
  date = "2026-12-12",
): DigestEvent => ({
  id,
  title: `Event ${id}`,
  description: "",
  href: `https://partiful.com/e/${id}`,
  date,
  dateTime: "Sat, Dec 12, 2026 @ 6:00 PM CST",
  city: "",
  venue: "",
  chapter,
});

const chicago = { city: "Chicago", slug: "chicago" };
const denver = { city: "Denver", slug: "denver" };

test.describe("planChapterDigests", () => {
  test("gives each chapter its own events and every chapter the national ones", () => {
    const digests = planChapterDigests(
      [event("c", ["Chicago"]), event("n", ["Main"])],
      [chicago, denver],
    );
    const ids = digests.map((digest) => ({
      city: digest.chapter.city,
      local: digest.local.map((item) => item.id),
      national: digest.national.map((item) => item.id),
    }));
    expect(ids).toEqual([
      { city: "Chicago", local: ["c"], national: ["n"] },
      { city: "Denver", local: [], national: ["n"] },
    ]);
  });

  test("lists an event that is both national and a chapter's only once", () => {
    const [digest] = planChapterDigests(
      [event("both", ["Main", "Chicago"])],
      [chicago],
    );
    expect(digest.local).toEqual([]);
    expect(digest.national.map((item) => item.id)).toEqual(["both"]);
  });

  test("skips chapters with nothing new and orders events by date", () => {
    const digests = planChapterDigests(
      [
        event("late", ["Chicago"], "2026-12-20"),
        event("early", ["Chicago"], "2026-12-10"),
      ],
      [chicago, denver],
    );
    expect(digests.map((digest) => digest.chapter.city)).toEqual(["Chicago"]);
    expect(digests[0].local.map((item) => item.id)).toEqual(["early", "late"]);
  });
});

test("findUnroutedEvents reports events no followed chapter will receive", () => {
  const unrouted = findUnroutedEvents(
    [event("a", ["Austin"]), event("c", ["Chicago"]), event("n", ["Main"])],
    [chicago],
  );
  expect(unrouted.map((item) => item.id)).toEqual(["a"]);
});

test("renderDigestEmail escapes CMS text", () => {
  const [digest] = planChapterDigests(
    [{ ...event("x", ["Chicago"]), title: "<b>Ryans & friends</b>" }],
    [chicago],
  );
  const { html } = renderDigestEmail(digest, "https://ryanmeetup.com");
  expect(html).toContain("&lt;b&gt;Ryans &amp; friends&lt;/b&gt;");
  expect(html).not.toContain("<b>Ryans");
});
