"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { RydQueueOrder } from "@/lib/ryd/queue-types";
import { nextPendingReviewId } from "@/lib/ryd/review-navigation";
import { toast } from "@ryanmeetup/ui";

export function useRydReviewNavigation(
  orders: RydQueueOrder[],
  openId: string,
  setOpenId: (id: string) => void,
  refresh: () => Promise<void>,
  getOrders: () => RydQueueOrder[],
) {
  const [ids, setIds] = useState<string[]>([]);
  const latest = useRef({ orders, openId, ids });
  useLayoutEffect(() => {
    latest.current = { orders, openId, ids };
  }, [orders, openId, ids]);
  return {
    openReview: (order: RydQueueOrder, sequence: string[]) => {
      setIds(sequence);
      setOpenId(order.orderId);
    },
    hasNext: Boolean(nextPendingReviewId(ids, openId, orders)),
    onVerifiedNext: ids.includes(openId)
      ? async () => {
          try {
            await refresh();
          } catch {
            if (latest.current.openId !== openId) return;
            toast.error(
              "The order was verified, but the next order could not load. Refresh the queue to continue.",
            );
            setOpenId("");
            return;
          }
          if (latest.current.openId !== openId) return;
          setOpenId(
            nextPendingReviewId(latest.current.ids, openId, getOrders()) ?? "",
          );
        }
      : undefined,
  };
}
