/**
 * Reading a shipping-label export and pairing each label with the order it
 * shipped. Label tools don't know fulfillment's order numbers, so a label is
 * matched by its recipient: the order's billing name or the name on its card.
 * When several orders share that name, the label's city or state against the
 * card's location settles it. Anything still unsettled is left for a person.
 */
import { rydCardLocation } from "./card";
import { CsvParseError, csvColumn, parseCsv } from "./csv";
import type { RydFulfillmentStage } from "./fulfillment-view";
import { RYD_CARRIERS, type RydCarrier, type RydTracking } from "./tracking";

/** At most this many labels in one file, and in one save. */
export const RYD_TRACKING_LIMIT = 500;

/** One purchased label, ready to pair with an order. */
export type RydTrackingLabel = {
  /** The file's data row, from 1, so a person can find it. */
  row: number;
  recipient: string;
  city: string;
  state: string;
  /** Fulfillment's order number, when the label tool was given one. */
  orderRef: string;
  tracking: RydTracking;
};

/** A row that names no usable label, and why. */
export type RydTrackingSkip = {
  row: number;
  recipient: string;
  reason: string;
};

export type RydTrackingFile =
  | { ok: true; labels: RydTrackingLabel[]; skipped: RydTrackingSkip[] }
  | { ok: false; error: string };

/** What the server sends about each order that has gone to fulfillment. */
export type RydShippedOrder = {
  orderId: string;
  salesOrder: string;
  /** Billing name, as fulfillment's export had it. */
  name: string;
  /** The card's name, saved or drafted, when it differs from billing. */
  cardName: string;
  /** The card's location, as `City, ST` where it can be read that way. */
  location: string;
  stage: RydFulfillmentStage;
  tracking: RydTracking | null;
};

export type RydTrackingMatch = {
  label: RydTrackingLabel;
  /**
   * `matched` names one order; `ambiguous` offers its candidates; `unmatched`
   * found nobody by that name.
   */
  kind: "matched" | "ambiguous" | "unmatched";
  orderId: string | null;
  /** Orders a person may choose between, strongest first. */
  candidates: string[];
  /** How the pairing was made, or why it wasn't. */
  reason: string;
};

const COLUMNS = {
  recipient: ["Recipient", "Name", "Ship To Name", "Ship To", "To Name"],
  tracking: ["Tracking Number", "Tracking", "Tracking #", "Tracking Code"],
  carrier: ["Carrier"],
  service: ["Service", "Service Level", "Mail Class"],
  shipDate: ["Ship Date", "Shipped", "Date Shipped", "Label Created Date"],
  city: ["City"],
  state: ["State", "Province", "State/Province"],
  orderRef: ["Order ID", "Order Number", "OrderId", "Order #", "Order"],
  status: ["Status"],
  error: ["Error Message", "Error"],
} as const;

const REFUSED_STATUS = /void|refund|cancel/i;

function carrierFrom(cell: string, number: string): RydCarrier | null {
  const text = cell.toLowerCase();
  const named = RYD_CARRIERS.find((carrier) => text.includes(carrier));
  if (named) return named;
  if (text) return null;
  if (/^1Z[A-Z0-9]{16}$/.test(number)) return "ups";
  if (/^9\d{19,25}$/.test(number)) return "usps";
  return null;
}

/** `11/30/26`, `11/30/2026`, or `2026-11-30`, ignoring any time after it. */
export function rydShipDate(cell: string): string | null {
  const text = cell.trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})\b/.exec(text);
  const [year, month, day] = iso
    ? [Number(iso[1]), Number(iso[2]), Number(iso[3])]
    : us
      ? [
          Number(us[3].length === 2 ? `20${us[3]}` : us[3]),
          Number(us[1]),
          Number(us[2]),
        ]
      : [];
  if (!year || !month || !day) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day)
    return null;
  return date.toISOString().slice(0, 10);
}

export function parseRydTrackingCsv(text: string): RydTrackingFile {
  let table;
  try {
    table = parseCsv(text);
  } catch (error) {
    if (error instanceof CsvParseError)
      return { ok: false, error: error.message };
    throw error;
  }
  const column = (names: readonly string[]) =>
    names.map((name) => csvColumn(table.headers, name)).find((i) => i >= 0) ??
    -1;
  const index = Object.fromEntries(
    Object.entries(COLUMNS).map(([key, names]) => [key, column(names)]),
  ) as Record<keyof typeof COLUMNS, number>;
  if (index.tracking < 0 || index.recipient < 0)
    return {
      ok: false,
      error:
        "That file needs a Recipient and a Tracking Number column. Export the labels from the shipping tool.",
    };
  if (table.rows.length > RYD_TRACKING_LIMIT)
    return {
      ok: false,
      error: `That file has ${table.rows.length} rows. Upload at most ${RYD_TRACKING_LIMIT} labels at a time.`,
    };

  const labels: RydTrackingLabel[] = [];
  const skipped: RydTrackingSkip[] = [];
  const seen = new Set<string>();
  table.rows.forEach((cells, position) => {
    const cell = (key: keyof typeof COLUMNS) =>
      index[key] < 0 ? "" : (cells[index[key]] ?? "").trim();
    const row = position + 1;
    const recipient = cell("recipient");
    if (cells.every((value) => !value.trim())) return;
    const skip = (reason: string) => skipped.push({ row, recipient, reason });
    const number = cell("tracking").replace(/\s+/g, "").toUpperCase();
    if (!number) return skip(cell("error") || "No tracking number.");
    if (REFUSED_STATUS.test(cell("status")))
      return skip(`The label is ${cell("status").toLowerCase()}.`);
    if (!/^[A-Z0-9]{8,40}$/.test(number))
      return skip(`${number} isn't a tracking number.`);
    const carrier = carrierFrom(cell("carrier"), number);
    if (!carrier)
      return skip(
        cell("carrier")
          ? `${cell("carrier")} isn't a carrier RY-D can link to.`
          : "The file doesn't say which carrier this is.",
      );
    if (seen.has(number)) return skip(`${number} is repeated in this file.`);
    seen.add(number);
    labels.push({
      row,
      recipient,
      city: cell("city"),
      state: cell("state"),
      orderRef: cell("orderRef").replace(/^#/, ""),
      tracking: {
        carrier,
        number,
        service: cell("service").slice(0, 80) || null,
        shippedOn: rydShipDate(cell("shipDate")),
      },
    });
  });
  return { ok: true, labels, skipped };
}

/** Letters only, without accents or case: `O'Shea` and `oshea` are one name. */
function nameKey(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
}

/** City and state or province keys, read the way cards normalize them. */
function placeParts(location: string) {
  const place = rydCardLocation(location);
  const comma = place.lastIndexOf(",");
  return comma > 0
    ? {
        city: nameKey(place.slice(0, comma)),
        region: nameKey(place.slice(comma + 1)),
      }
    : { city: nameKey(place), region: "" };
}

/** Whether the label's city or state agrees with the card's location. */
function samePlace(label: RydTrackingLabel, location: string) {
  if (!location) return false;
  const card = placeParts(location);
  const labelCity = nameKey(label.city);
  const labelRegion = label.state ? placeParts(`x, ${label.state}`).region : "";
  return Boolean(
    (labelCity && card.city === labelCity) ||
    (labelRegion && card.region === labelRegion),
  );
}

/**
 * Pair every label with an order, or say why it couldn't be. A label never
 * claims an order another label in the same file also claims: both go to a
 * person.
 */
export function matchRydTracking(
  labels: RydTrackingLabel[],
  orders: RydShippedOrder[],
): RydTrackingMatch[] {
  const byRef = new Map<string, RydShippedOrder>();
  const byName = new Map<string, RydShippedOrder[]>();
  for (const order of orders) {
    byRef.set(order.orderId, order);
    if (order.salesOrder) byRef.set(order.salesOrder, order);
    for (const key of new Set([nameKey(order.name), nameKey(order.cardName)])) {
      if (!key) continue;
      byName.set(key, [...(byName.get(key) ?? []), order]);
    }
  }

  const matches = labels.map((label): RydTrackingMatch => {
    const byOrder = label.orderRef ? byRef.get(label.orderRef) : undefined;
    if (byOrder)
      return {
        label,
        kind: "matched",
        orderId: byOrder.orderId,
        candidates: [byOrder.orderId],
        reason: "Order number on the label",
      };
    const named = byName.get(nameKey(label.recipient)) ?? [];
    const sameNumber = named.find(
      (order) => order.tracking?.number === label.tracking.number,
    );
    if (sameNumber)
      return {
        label,
        kind: "matched",
        orderId: sameNumber.orderId,
        candidates: [sameNumber.orderId],
        reason: "Already has this tracking number",
      };
    if (named.length === 1)
      return {
        label,
        kind: "matched",
        orderId: named[0].orderId,
        candidates: [named[0].orderId],
        reason: "Same name",
      };
    if (!named.length)
      return {
        label,
        kind: "unmatched",
        orderId: null,
        candidates: [],
        reason: "No shipped order has this name",
      };
    // Several orders share the name: the card's location may tell them apart.
    const placed = named.filter((order) => samePlace(label, order.location));
    const ranked = [...placed, ...named.filter((o) => !placed.includes(o))];
    if (placed.length === 1)
      return {
        label,
        kind: "matched",
        orderId: placed[0].orderId,
        candidates: ranked.map((order) => order.orderId),
        reason: "Same name and location",
      };
    return {
      label,
      kind: "ambiguous",
      orderId: null,
      candidates: ranked.map((order) => order.orderId),
      reason: `${named.length} shipped orders have this name`,
    };
  });

  const claims = new Map<string, number>();
  for (const match of matches)
    if (match.orderId)
      claims.set(match.orderId, (claims.get(match.orderId) ?? 0) + 1);
  return matches.map((match) =>
    match.orderId && (claims.get(match.orderId) ?? 0) > 1
      ? {
          ...match,
          kind: "ambiguous",
          orderId: null,
          reason: "Another label in this file matches the same order",
        }
      : match,
  );
}
