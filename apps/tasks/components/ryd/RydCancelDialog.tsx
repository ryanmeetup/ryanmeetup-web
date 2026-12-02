"use client";

import { useState } from "react";
import { Modal, ModalActions } from "@ryanmeetup/ui";
import { FiX } from "react-icons/fi";
import { rydCancellationGroups } from "@/lib/ryd/cancellations";
import { rydCancellationRequestEmail } from "@/lib/ryd/emails";
import type { RydQueueOrder } from "@/lib/ryd/queue-types";
import { RydDraftCard } from "./RydDraftCard";

/**
 * Cancel orders that won't be made: ask fulfillment to cancel and refund
 * them, tell each buyer why, then mark the orders cancelled. Opening a draft
 * records nothing; only the final button changes the orders.
 */
export function RydCancelDialog({
  orders,
  fulfillmentEmail,
  onConfirm,
  onClose,
}: {
  orders: RydQueueOrder[];
  fulfillmentEmail: string | null;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}) {
  // Pinned when the dialog opens, so a reload never rewrites a draft that may
  // already be sent.
  const [request] = useState(() => rydCancellationRequestEmail(orders));
  const [{ groups, unreachable }] = useState(() =>
    rydCancellationGroups(orders),
  );
  const [count] = useState(orders.length);
  const [pending, setPending] = useState(false);
  const plural = count === 1 ? "order" : "orders";

  async function confirm() {
    setPending(true);
    try {
      await onConfirm();
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal
      open
      setIsOpen={(open) => !open && !pending && onClose()}
      size="lg"
      title={`Cancel ${count} ${plural}`}
      description="Send fulfillment the cancellation, email the buyers once the refunds have gone through, then mark the orders cancelled. Opening a draft records nothing, and buyer drafts go out Bcc."
      closable={!pending}
      actions={
        <ModalActions
          onCancel={onClose}
          confirmLabel={`Mark ${count} ${plural} cancelled`}
          confirmIcon={<FiX aria-hidden />}
          onConfirm={confirm}
          destructive
          pending={pending}
          pendingLabel="Cancelling..."
        />
      }
    >
      <ol className="space-y-4">
        <li>
          <RydDraftCard
            id="cancel-request"
            title="1. Ask fulfillment to cancel and refund"
            mail={{ to: fulfillmentEmail ? [fulfillmentEmail] : [] }}
            draft={request}
          >
            {fulfillmentEmail ? (
              <p className="text-sm text-black/70 dark:text-white/70">
                To {fulfillmentEmail}
              </p>
            ) : (
              <p className="text-sm text-black/70 dark:text-white/70">
                No fulfillment email is saved, so the draft opens without a
                recipient. Add one in Settings.
              </p>
            )}
          </RydDraftCard>
        </li>
        {groups.map((group, index) => (
          <li key={group.key}>
            <RydDraftCard
              id={group.key}
              title={`${index + 2}. Tell the buyers: ${group.label.toLowerCase()}`}
              mail={
                group.addresses.length === 1
                  ? { to: group.addresses }
                  : { bcc: group.addresses }
              }
              draft={group.draft}
            />
          </li>
        ))}
      </ol>
      {unreachable > 0 && (
        <p className="mt-4 text-sm text-black/70 dark:text-white/70">
          {unreachable} {unreachable === 1 ? "order has" : "orders have"} no
          usable email, so{" "}
          {unreachable === 1 ? "that buyer needs" : "those buyers need"} to be
          told another way.
        </p>
      )}
    </Modal>
  );
}
