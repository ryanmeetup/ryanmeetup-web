"use client";

import { ErrorCallout, Modal, ModalActions, toast } from "@ryanmeetup/ui";
import type {
  RydProductionAction,
  RydProductionResult,
} from "@/lib/ryd/bulk-operations";
import type { RydQueueOrder } from "@/lib/ryd/queue-types";
import { useRydProductionOperation } from "./useRydProductionOperation";

const LABELS: Record<RydProductionAction, string> = {
  fulfillment: "Mark sent to fulfillment",
  production: "Mark in production",
  done: "Mark done",
  back: "Move back one step",
};

const MOVED: Record<RydProductionAction, string> = {
  fulfillment: "marked sent to fulfillment",
  production: "marked in production",
  done: "marked done",
  back: "moved back one step",
};

/** A plain confirmation for a stage move; it closes once every order saves. */
export function RydProductionDialog({
  orders,
  action,
  onApplied,
  onClose,
}: {
  orders: RydQueueOrder[];
  action: RydProductionAction;
  onApplied: (result: RydProductionResult) => void;
  onClose: () => void;
}) {
  const operation = useRydProductionOperation(orders, action, onApplied);
  const label = LABELS[action];
  const count = operation.total;
  const these = count === 1 ? "this order" : `these ${count} orders`;

  async function run() {
    if (!(await operation.run())) return;
    toast.success(`${count} order${count === 1 ? "" : "s"} ${MOVED[action]}.`);
    onClose();
  }

  return (
    <Modal
      open
      size="md"
      title={label}
      setIsOpen={(open) => !open && !operation.pending && onClose()}
      closable={!operation.pending}
      actions={
        <ModalActions
          confirmLabel={operation.error ? "Retry remaining orders" : label}
          onConfirm={() => void run()}
          onCancel={onClose}
          pending={operation.pending}
          pendingLabel="Saving orders..."
        />
      }
    >
      <p className="text-sm leading-relaxed text-black/70 dark:text-white/70">
        {action === "fulfillment"
          ? `Use this after you've emailed fulfillment. Moves ${these} to Sent to fulfillment, dated today.`
          : action === "production"
            ? `Use this once fulfillment confirms they're being made. Moves ${these} to In production, dated today.`
            : action === "done"
              ? `Marks ${these} finished.`
              : `Moves ${these} back one stage: Done → In production → Sent to fulfillment → Ready to send.`}
      </p>
      {operation.error && (
        <div className="mt-4 space-y-2">
          <ErrorCallout>{operation.error}</ErrorCallout>
          <p className="text-sm text-black/70 dark:text-white/70">
            {operation.completed} of {count} saved. Retry uses the same
            operation, so nothing moves twice. If an order changed, close and
            review the rest.
          </p>
        </div>
      )}
    </Modal>
  );
}
