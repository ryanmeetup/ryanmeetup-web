import { expect, test } from "@playwright/test";

import {
  countEventsInPastYear,
  formatEventCount,
  sortEventsByDate,
  splitEventsByTime,
} from "@/utils/date";
import type { RyanEvent } from "@/lib/types";

// The date helpers only read `date`; the rest of the event is irrelevant here.
const createEvent = (date: string) => ({ date }) as RyanEvent;

test.describe("date utils", () => {
  test("formatEventCount pluralizes correctly", () => {
    expect(formatEventCount(1)).toBe("1 event");
    expect(formatEventCount(2)).toBe("2 events");
  });

  test("splitEventsByTime separates upcoming and past", () => {
    const now = new Date("2024-06-01T12:00:00Z").getTime();
    const events = [
      createEvent("2024-05-01"),
      createEvent("2024-06-01"),
      createEvent("2024-07-01"),
    ];

    const { upcoming, past } = splitEventsByTime(events, now);
    expect(past).toHaveLength(1);
    expect(upcoming).toHaveLength(2);
  });

  test("sortEventsByDate sorts asc and desc", () => {
    const events = [
      createEvent("2024-06-10"),
      createEvent("2024-06-01"),
      createEvent("2024-06-20"),
    ];

    const asc = sortEventsByDate(events, "asc").map((e) => e.date);
    const desc = sortEventsByDate(events, "desc").map((e) => e.date);

    expect(asc).toEqual(["2024-06-01", "2024-06-10", "2024-06-20"]);
    expect(desc).toEqual(["2024-06-20", "2024-06-10", "2024-06-01"]);
  });
});

test("counts only events from the 12 months before now", () => {
  const now = new Date(2026, 11, 30, 12).getTime();

  expect(
    countEventsInPastYear(
      [
        createEvent("2027-03-20"), // upcoming
        createEvent("2026-10-24"),
        createEvent("2026-01-31"),
        createEvent("2025-12-13"), // more than a year ago
      ],
      now,
    ),
  ).toBe(2);
});
