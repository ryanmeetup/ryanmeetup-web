import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { rydFulfillmentStage } from "@/lib/ryd/fulfillment-view";
import type { RydShippedOrder } from "@/lib/ryd/tracking-import";
import { rydTrackingFrom, type RydTrackingEntry } from "@/lib/ryd/tracking";
import { rydQueueCard, type RydOrderRow } from "./ryd";
import { readRydRows } from "./ryd-queries";

type ShippedRow = Pick<
  RydOrderRow,
  | "order_id"
  | "sales_order"
  | "first_name"
  | "last_name"
  | "raw"
  | "cleared_batch_id"
  | "production_sent_at"
  | "production_started_at"
  | "done_at"
  | "card_first_name"
  | "card_last_name"
  | "card_location"
  | "card_ryan_since"
  | "tracking_carrier"
  | "tracking_number"
  | "tracking_service"
  | "shipped_on"
>;

/**
 * Every order fulfillment has, done or not and however old, with only what a
 * label is matched against. The queue leaves older done orders out; a label
 * file often arrives after the orders are marked done.
 */
export async function loadRydShippedOrders(
  admin: SupabaseClient,
): Promise<RydShippedOrder[]> {
  const result = await readRydRows((from, to) =>
    admin
      .from("ryd_orders")
      .select(
        "order_id, sales_order, first_name, last_name, raw, cleared_batch_id, production_sent_at, production_started_at, done_at, card_first_name, card_last_name, card_location, card_ryan_since, tracking_carrier, tracking_number, tracking_service, shipped_on",
      )
      .not("production_sent_at", "is", null)
      .order("order_id")
      .range(from, to),
  );
  if (result.error) throw result.error;
  return (result.data as unknown as ShippedRow[]).map((row) => {
    const { card } = rydQueueCard(row as RydOrderRow);
    const name = `${row.first_name} ${row.last_name}`.trim();
    const cardName = `${card.firstName} ${card.lastName}`.trim();
    return {
      orderId: row.order_id,
      salesOrder: row.sales_order,
      name,
      cardName: cardName === name ? "" : cardName,
      location: card.location,
      stage: rydFulfillmentStage({
        sentToFulfillment: Boolean(row.cleared_batch_id),
        productionSentAt: row.production_sent_at,
        productionStartedAt: row.production_started_at,
        doneAt: row.done_at,
      }),
      tracking: rydTrackingFrom(row),
    };
  });
}

/** Save every entry or none; unchanged entries are skipped by the database. */
export async function saveRydTracking(
  admin: SupabaseClient,
  actor: string,
  entries: RydTrackingEntry[],
): Promise<{ savedCount: number; orderIds: string[] }> {
  const result = await admin.rpc("ryd_set_tracking", {
    requested_actor: actor,
    requested_tracking: entries,
  });
  if (result.error) throw result.error;
  return result.data as { savedCount: number; orderIds: string[] };
}
