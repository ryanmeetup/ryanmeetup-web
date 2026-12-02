/**
 * A shipped order's label. Only what identifies the package is kept; its
 * status lives on the carrier's tracking page, which is the one place it
 * stays current.
 */

export const RYD_CARRIERS = ["ups", "usps", "fedex", "dhl"] as const;
export type RydCarrier = (typeof RYD_CARRIERS)[number];

export type RydTracking = {
  carrier: RydCarrier;
  number: string;
  /** The label's service, such as "UPS Ground Saver®". */
  service: string | null;
  /** The label's ship date, `YYYY-MM-DD`. */
  shippedOn: string | null;
};

/** One order's label, as saved through `ryd_set_tracking`. */
export type RydTrackingEntry = RydTracking & { orderId: string };

export const RYD_CARRIER_LABELS: Record<RydCarrier, string> = {
  ups: "UPS",
  usps: "USPS",
  fedex: "FedEx",
  dhl: "DHL",
};

/** The carrier's public tracking page for this package. */
export function rydTrackingUrl({
  carrier,
  number,
}: Pick<RydTracking, "carrier" | "number">) {
  const id = encodeURIComponent(number);
  switch (carrier) {
    case "ups":
      return `https://www.ups.com/track?tracknum=${id}`;
    case "usps":
      return `https://tools.usps.com/go/TrackConfirmAction?tLabels=${id}`;
    case "fedex":
      return `https://www.fedex.com/fedextrack/?trknbr=${id}`;
    case "dhl":
      return `https://www.dhl.com/us-en/home/tracking/tracking-express.html?submit=1&tracking-id=${id}`;
  }
}

/** The stored columns as the queue's tracking, or null when there is none. */
export function rydTrackingFrom(row: {
  tracking_carrier: string | null;
  tracking_number: string | null;
  tracking_service: string | null;
  shipped_on: string | null;
}): RydTracking | null {
  const carrier = row.tracking_carrier as RydCarrier | null;
  if (!carrier || !row.tracking_number || !RYD_CARRIERS.includes(carrier))
    return null;
  return {
    carrier,
    number: row.tracking_number,
    service: row.tracking_service,
    shippedOn: row.shipped_on,
  };
}
