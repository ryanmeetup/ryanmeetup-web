import { expect, test } from "@playwright/test";

import {
  buildEventDraft,
  cleanTitle,
  formatEventSchedule,
  getPartifulEventId,
  inferChapter,
  learnCityChapters,
  parseLocation,
  summarizeDescription,
} from "@/utils/partiful";
import type { PartifulEvent } from "@/utils/partiful";

const chapters = [
  "Denver",
  "Los Angeles",
  "Main",
  "Minneapolis",
  "New York",
  "Phoenix",
  "San Diego",
  "Vancouver",
];

const cityChapters = learnCityChapters([
  { city: "Burbank, CA", chapter: ["Los Angeles"] },
  { city: "St. Paul, MN", chapter: ["Minneapolis"] },
  { city: "Brooklyn, NY", chapter: ["New York", "Main"] },
  {
    city: "Huntington Beach, CA",
    chapter: ["Main", "Los Angeles", "San Diego"],
  },
  { city: "Santa Monica, CA", chapter: ["Main"] },
]);

// Shaped like Partiful's `pageProps.event` for the listings these mirror.
const hockey: PartifulEvent = {
  id: "P5vBoqdijeznyyCOVfTp",
  title: "Ryan Hockey Classic",
  description:
    "Ryan, let's get Wild.\n\nJoin the Ryan Meetup Twin Cities Chapter for the inaugural Ryan Hockey Classic at Grand Casino Arena in St. Paul.\n\nYour exclusive Ryan ticket package includes:\n• Pregame Ryan happy hour",
  startDate: "2027-02-15T21:30:00.000Z",
  timezone: "America/New_York",
  status: "PUBLISHED",
  visibility: "public",
  location: "Grand Casino Arena, 199 W Kellogg Blvd, Saint Paul, MN",
  locationInfo: {
    type: "structured",
    mapsInfo: {
      name: "Grand Casino Arena",
      approximateLocation: "Saint Paul, MN",
    },
  },
  image: {
    url: "https://firebasestorage.googleapis.com/hockey.jpg",
    contentType: "image/jpeg",
    upload: {
      url: "https://firebasestorage.googleapis.com/hockey.jpg",
      contentType: "image/jpeg",
    },
  },
};

const barHop: PartifulEvent = {
  id: "A5DzW8FrHMHwwqU2X6MV",
  title: "Single Hop Double Phoenix Ry",
  description:
    "The Phoenix Ryans are hitting the town for our first-ever bar hop!\n\n📍 Barcoa @ 6pm\n📍 Off The Record @ 8pm",
  startDate: "2026-12-06T01:00:00.000Z",
  timezone: "America/Phoenix",
  status: "PUBLISHED",
  visibility: "public",
  location: null,
  locationInfo: { type: "freeform", value: "" },
  image: null,
};

test("reads the event ID from guest and host links", () => {
  expect(
    getPartifulEventId(
      "https://partiful.com/e/2JC55YSZKEeQs5W8RzPB?c=vtT6d19J",
    ),
  ).toBe("2JC55YSZKEeQs5W8RzPB");
  expect(
    getPartifulEventId("https://partiful.com/events/RNWSMYWNIIgNc8AyPIpJ/edit"),
  ).toBe("RNWSMYWNIIgNc8AyPIpJ");
  expect(
    getPartifulEventId("https://www.meetup.com/ryanmeetup/events/299513266/"),
  ).toBeNull();
  expect(getPartifulEventId(null)).toBeNull();
});

test("strips decorative emoji from titles", () => {
  expect(cleanTitle("🌮 Ry-cofino Ocho Takeover")).toBe(
    "Ry-cofino Ocho Takeover",
  );
  expect(cleanTitle("Rytoberfest 🍺🌭")).toBe("Rytoberfest");
  expect(cleanTitle("Ryan Hockey Classic")).toBe("Ryan Hockey Classic");
});

test("keeps descriptions within Contentful's 256 characters", () => {
  expect(summarizeDescription(barHop.description!).text).toBe(
    "The Phoenix Ryans are hitting the town for our first-ever bar hop!",
  );

  const long = summarizeDescription(
    `${"Ryans gather here. ".repeat(10)}${"word ".repeat(60)}`,
  );
  expect(long.truncated).toBe(true);
  expect(long.text.length).toBeLessThanOrEqual(256);
  expect(long.text.endsWith(".")).toBe(true);

  const matchup = summarizeDescription(
    `Ryan fun begins at 4:30. ${"Ryans unite. ".repeat(14)}Then the Minnesota Wild vs. Ottawa Senators game at 6:30 for all.`,
  );
  expect(matchup.text).not.toMatch(/vs\.$/);
  expect(matchup.text.endsWith("Ryans unite.")).toBe(true);

  const runOn = summarizeDescription("word ".repeat(80));
  expect(runOn.text.length).toBeLessThanOrEqual(256);
  expect(runOn.text.endsWith("…")).toBe(true);
});

test("normalizes Partiful locations to venue and City, ST", () => {
  expect(parseLocation(hockey)).toEqual({
    venue: "Grand Casino Arena",
    city: "Saint Paul, MN",
    regionCode: "MN",
  });
  expect(
    parseLocation({
      id: "x",
      locationInfo: {
        displayName: "Tacofino Ocho",
        mapsInfo: { approximateLocation: "Vancouver, British Columbia" },
      },
    }),
  ).toEqual({
    venue: "Tacofino Ocho",
    city: "Vancouver, BC",
    regionCode: "BC",
  });
  expect(parseLocation(barHop)).toEqual({
    venue: "",
    city: "",
    regionCode: null,
  });
});

test("formats the schedule in the venue's timezone with DST", () => {
  expect(
    formatEventSchedule(
      new Date("2026-10-24T19:00:00.000Z"),
      "America/Los_Angeles",
    ),
  ).toMatchObject({
    date: "2026-10-24",
    dateTime: "Sat, Oct 24, 2026 @ 12:00 PM PDT",
  });
  // 01:00 UTC is still the previous evening in Phoenix.
  expect(
    formatEventSchedule(
      new Date("2026-12-06T01:00:00.000Z"),
      "America/Phoenix",
    ),
  ).toMatchObject({
    date: "2026-12-05",
    dateTime: "Sat, Dec 5, 2026 @ 6:00 PM MST",
  });
});

test("keeps the typed clock time and labels it with the venue's zone", () => {
  // Noon typed on an Eastern account for a San Diego event.
  expect(
    formatEventSchedule(
      new Date("2026-10-24T16:00:00.000Z"),
      "America/New_York",
      "America/Los_Angeles",
    ),
  ).toMatchObject({
    date: "2026-10-24",
    dateTime: "Sat, Oct 24, 2026 @ 12:00 PM PDT",
  });
  // The calendar day follows the typed time too: 11 PM stays on the 24th.
  expect(
    formatEventSchedule(
      new Date("2026-10-25T03:00:00.000Z"),
      "America/New_York",
      "America/Los_Angeles",
    ),
  ).toMatchObject({
    date: "2026-10-24",
    dateTime: "Sat, Oct 24, 2026 @ 11:00 PM PDT",
  });
});

test("infers chapters from the listing, title, then city", () => {
  const infer = (title: string, description: string, city: string) =>
    inferChapter({ title, description, city }, chapters, cityChapters)
      ?.chapter ?? null;

  expect(
    infer("Ryan Hockey Classic", hockey.description!, "Saint Paul, MN"),
  ).toBe("Minneapolis");
  expect(infer("Single Hop Double Phoenix Ry", "", "")).toBe("Phoenix");
  expect(infer("Rytoberfest", "", "Burbank, CA")).toBe("Los Angeles");
  expect(infer("Ryans at the park", "", "Denver, CO")).toBe("Denver");
  // National-only and multi-chapter history teaches nothing.
  expect(infer("Beach day", "", "Santa Monica, CA")).toBeNull();
  expect(infer("Beach day", "", "Huntington Beach, CA")).toBeNull();
  // Main is never guessed.
  expect(infer("Main event", "", "")).toBeNull();
});

test("builds a draft and flags what needs review", () => {
  const draft = buildEventDraft(hockey, { chapters, cityChapters });
  expect(draft.fields).toEqual({
    title: "Ryan Hockey Classic",
    description:
      "Ryan, let's get Wild. Join the Ryan Meetup Twin Cities Chapter for the inaugural Ryan Hockey Classic at Grand Casino Arena in St. Paul.",
    href: "https://partiful.com/e/P5vBoqdijeznyyCOVfTp",
    date: "2027-02-15",
    dateTime: "Mon, Feb 15, 2027 @ 4:30 PM CST",
    city: "Saint Paul, MN",
    venue: "Grand Casino Arena",
    chapter: ["Minneapolis"],
  });
  expect(draft.image).toEqual({
    url: "https://firebasestorage.googleapis.com/hockey.jpg",
    contentType: "image/jpeg",
    fileName: "partiful-P5vBoqdijeznyyCOVfTp.jpg",
  });
  expect(draft.warnings.join("\n")).toContain(
    "local guests see it start at 3:30 PM CST",
  );

  const hop = buildEventDraft(barHop, { chapters, cityChapters });
  expect(hop.fields).toMatchObject({
    city: "",
    venue: "",
    chapter: ["Phoenix"],
  });
  expect(hop.image).toBeNull();
  expect(hop.warnings.join("\n")).toMatch(/no venue or city/);
  expect(hop.warnings.join("\n")).toMatch(/no cover image/);
});
