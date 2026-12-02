import { FiExternalLink } from "react-icons/fi";
import {
  RYD_CARRIER_LABELS,
  rydTrackingUrl,
  type RydTracking,
} from "@/lib/ryd/tracking";

/** "Nov 30", read as a calendar day so no time zone can move it. */
function formatShipDay(day: string) {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

/** The service and ship date under a tracking link, when the label has them. */
export function rydTrackingDetail(tracking: RydTracking) {
  return [
    tracking.service,
    tracking.shippedOn && `Shipped ${formatShipDay(tracking.shippedOn)}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

/**
 * Opens the carrier's tracking page in a new tab. The carrier leads so the
 * number can truncate in a narrow cell without losing whose it is.
 */
export function RydTrackingLink({
  tracking,
  className = "",
}: {
  tracking: RydTracking;
  className?: string;
}) {
  const carrier = RYD_CARRIER_LABELS[tracking.carrier];
  return (
    <a
      href={rydTrackingUrl(tracking)}
      target="_blank"
      rel="noopener noreferrer"
      title={`Track ${tracking.number} on ${carrier}`}
      className={`inline-flex max-w-full min-w-0 items-center gap-1.5 underline decoration-black/20 underline-offset-4 transition hover:decoration-black focus-visible:rounded focus-visible:ring-2 focus-visible:ring-black/70 focus-visible:outline-none dark:decoration-white/25 dark:hover:decoration-white dark:focus-visible:ring-white/70 ${className}`}
    >
      <span className="shrink-0">{carrier}</span>
      <span className="min-w-0 truncate font-mono">{tracking.number}</span>
      <FiExternalLink
        aria-hidden
        className="h-3.5 w-3.5 shrink-0 text-black/50 dark:text-white/50"
      />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}
