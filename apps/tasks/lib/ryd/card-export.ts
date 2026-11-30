import { rydCardComplete } from "./card";
import { spreadsheetCsv } from "./csv";
import type { RydQueueOrder } from "./queue-types";

/** One printed card. */
export type RydCardRow = {
  order_id: string;
  first_name: string;
  last_name: string;
  location: string;
  ryan_since: string;
};

/** Fulfillment's own names for the columns their production reads. */
export const RYD_CARD_CSV_HEADERS = [
  "Order ID#",
  "First & Last",
  "Location",
  "Date",
];

/** Exactly what fulfillment prints. */
export function rydCardCsv(rows: RydCardRow[]) {
  return spreadsheetCsv({
    headers: RYD_CARD_CSV_HEADERS,
    rows: rows.map((row) => [
      row.order_id,
      `${row.first_name} ${row.last_name}`.trim(),
      row.location,
      row.ryan_since,
    ]),
  });
}

/** `ry-d-cards-2026-10-27.csv`, dated by the workspace's day. */
export function rydCardFilename(now: Date, timeZone: string) {
  // en-CA formats as YYYY-MM-DD.
  return `ry-d-cards-${now.toLocaleDateString("en-CA", { timeZone })}.csv`;
}

/**
 * A card file for orders picked by hand, from the cards as the page shows
 * them. Only verified orders with every line print; the rest are skipped.
 * Nothing is saved and no stage moves.
 */
export function rydSelectedCardsFile(
  orders: RydQueueOrder[],
  timeZone: string,
  now = new Date(),
) {
  const printable = orders.filter(
    (order) => order.status === "verified" && rydCardComplete(order.card, now),
  );
  return {
    printable,
    skipped: orders.length - printable.length,
    csv: rydCardCsv(
      printable.map((order) => ({
        order_id: order.orderId,
        first_name: order.card.firstName.trim(),
        last_name: order.card.lastName.trim(),
        location: order.card.location.trim(),
        ryan_since: order.card.ryanSince.trim(),
      })),
    ),
    filename: rydCardFilename(now, timeZone),
  };
}
