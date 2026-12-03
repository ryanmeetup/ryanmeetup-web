import type { RydQueueOrder } from "./queue-types";
import { rydDecisionLocked } from "./orders";

/** Keep the opening list's order across pages, but recheck every candidate's current state. */
export function nextPendingReviewId(
  ids: readonly string[],
  currentId: string,
  orders: Pick<
    RydQueueOrder,
    "orderId" | "status" | "sentToFulfillment" | "productionSentAt"
  >[],
) {
  const index = ids.indexOf(currentId);
  if (index < 0) return null;
  const byId = new Map(orders.map((order) => [order.orderId, order]));
  return (
    ids.slice(index + 1).find((id) => {
      const order = byId.get(id);
      return order?.status === "pending" && !rydDecisionLocked(order);
    }) ?? null
  );
}
