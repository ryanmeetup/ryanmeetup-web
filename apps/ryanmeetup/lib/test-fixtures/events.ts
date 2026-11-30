import type { RyanEvent } from "@/lib/types";
import { createImage } from "./images";

/** An ISO date `days` from today, the shape Contentful delivers `date` in. */
const addDays = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

/** "Sat, Dec 5, 2026 @ 6:00 PM EST": how editors write an event's time. */
const formatDateTime = (isoDate: string) =>
  `${new Date(`${isoDate}T12:00:00Z`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  })} @ 6:00 PM EST`;

const createEvent = (overrides: Partial<RyanEvent>): RyanEvent => ({
  coverImage: createImage("event.png"),
  description: "Test event description.",
  href: "/events",
  title: "Test Event",
  date: addDays(0),
  dateTime: formatDateTime(addDays(0)),
  city: "New York, NY",
  venue: "Ryan Meetup HQ",
  chapter: ["Main"],
  ...overrides,
});

const fixtures: Record<string, RyanEvent[]> = {
  "past-only": [
    createEvent({
      title: "Past Ryan Meetup",
      date: addDays(-30),
      dateTime: formatDateTime(addDays(-30)),
      chapter: ["Main"],
    }),
    createEvent({
      title: "Older Ryan Meetup",
      date: addDays(-120),
      dateTime: formatDateTime(addDays(-120)),
      chapter: ["Main"],
    }),
  ],
  "with-upcoming": [
    createEvent({
      title: "Upcoming Ryan Meetup",
      date: addDays(10),
      dateTime: formatDateTime(addDays(10)),
      chapter: ["Main"],
    }),
    createEvent({
      title: "Past Ryan Meetup",
      date: addDays(-45),
      dateTime: formatDateTime(addDays(-45)),
      chapter: ["Main"],
    }),
  ],
  // Enough upcoming events for two pages at the default ten per page.
  "many-upcoming": Array.from({ length: 12 }, (_, index) =>
    createEvent({
      title: `Upcoming Ryan Meetup ${index + 1}`,
      date: addDays(index + 1),
      dateTime: formatDateTime(addDays(index + 1)),
      chapter: ["Main"],
    }),
  ),
  "with-chapters": [
    createEvent({
      title: "Chapter Ryan Meetup",
      date: addDays(12),
      dateTime: formatDateTime(addDays(12)),
      chapter: ["Chicago"],
    }),
  ],
};

const getTestEvents = (fixture?: string) => {
  if (fixture && fixtures[fixture]) {
    return fixtures[fixture];
  }

  return fixtures["with-upcoming"];
};

export { getTestEvents, addDays, formatDateTime, createEvent };
