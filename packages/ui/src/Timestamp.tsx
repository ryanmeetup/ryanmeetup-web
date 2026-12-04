import {
  formatDate,
  formatShortTimestamp,
  formatTimestamp,
  toDateKey,
} from "@ryansle/shared-utils/dates";
import clsx from "clsx";
import { FiCalendar, FiClock } from "react-icons/fi";

export type TimestampProps = {
  value: string | number | Date;
  /** Words that belong to the time, such as "Updated". */
  label?: string;
  /** Leads with a clock, or a calendar when only the date is shown. */
  icon?: boolean;
  className?: string;
} & (
  | {
      /** `full`: Aug 27, 2026, 2:30 PM. `short`: Aug 27, 2:30 PM. */
      format?: "full" | "short";
      timeZone?: never;
    }
  | {
      /** Aug 27, 2026. */
      format: "date";
      /** The zone that decides the day. Pass `UTC` for server-rendered dates. */
      timeZone?: string;
    }
);

/**
 * When something happened. It takes its size and color from the text around
 * it, so it fits a sentence, a table cell or a metadata row.
 */
export function Timestamp({
  value,
  label,
  icon = false,
  format = "full",
  timeZone,
  className,
}: TimestampProps) {
  const Icon = format === "date" ? FiCalendar : FiClock;
  const text =
    format === "date"
      ? formatDate(toDateKey(value, timeZone))
      : format === "short"
        ? formatShortTimestamp(value)
        : formatTimestamp(value);

  return (
    <time
      dateTime={
        typeof value === "string" ? value : new Date(value).toISOString()
      }
      className={clsx(icon && "inline-flex items-center gap-1.5", className)}
    >
      {icon && <Icon aria-hidden className="shrink-0" />}
      {label ? `${label} ${text}` : text}
    </time>
  );
}
