/**
 * The workspace's shared date and time vocabulary.
 *
 * Every screen that shows a moment in time was building its own
 * `Intl.DateTimeFormat`, which is both expensive to construct and easy to let
 * drift. These formats are the whole vocabulary; reach for one of them
 * rather than spelling out options at a call site.
 *
 * Calendar, digest, and Google Calendar code deliberately keeps its own
 * formatters. Those derive timezone-specific sort keys and schedule
 * boundaries rather than presenting a value to a reader.
 */

export {
  /** A calendar date in full: `Aug 27, 2026`. */
  formatDate as formatCalendarDate,
  /** A calendar date without its year: `Aug 27`. */
  formatShortDate as formatCalendarDay,
  /** A timestamp for dense rows: `Aug 27, 2:30 PM`. */
  formatShortTimestamp,
  /** A timestamp in full: `Aug 27, 2026, 2:30 PM`. */
  formatTimestamp,
} from "@ryansle/shared-utils/dates";

type Timestamp = string | number | Date;

const formatter = (options: Intl.DateTimeFormatOptions) => {
  const instance = new Intl.DateTimeFormat("en-US", options);
  return (value: Timestamp) => instance.format(new Date(value));
};

/** A timestamp with the clock time dropped: `Aug 27, 2026`. */
export const formatTimestampDate = formatter({ dateStyle: "medium" });

/** The month a group of rows belongs to: `August 2026`. */
export const formatMonth = formatter({ month: "long", year: "numeric" });
