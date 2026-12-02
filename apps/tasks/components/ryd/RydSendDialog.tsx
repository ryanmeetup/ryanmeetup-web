"use client";

import { useEffect, useState } from "react";
import { Button, ErrorCallout, Modal, Spinner, toast } from "@ryanmeetup/ui";
import { FiDownload, FiRefreshCw } from "react-icons/fi";
import { mutate } from "@/lib/mutation-client";
import { errorMessage } from "@/lib/presentation";
import type { RydFulfillmentPreview } from "@/lib/ryd/fulfillment";
import type { RydProductionResult } from "@/lib/ryd/bulk-operations";
import type { RydQueueOrder } from "@/lib/ryd/queue-types";
import { RydDraftCard } from "./RydDraftCard";
import { useRydProductionOperation } from "./useRydProductionOperation";

export function RydSendDialog({
  orders,
  onApplied,
  onClose,
}: {
  orders: RydQueueOrder[];
  onApplied: (result: RydProductionResult) => void;
  onClose: () => void;
}) {
  const [preview, setPreview] = useState<RydFulfillmentPreview | null>(null);
  const [downloadUrl, setDownloadUrl] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [orderIds] = useState(() => orders.map((order) => order.orderId));
  const operation = useRydProductionOperation(orders, "fulfillment", onApplied);
  const started =
    operation.pending || operation.completed > 0 || !!operation.error;

  // Marking sent is the last step, so the dialog closes once it saves.
  async function markSent() {
    if (!(await operation.run())) return;
    const count = operation.total;
    toast.success(
      `${count} order${count === 1 ? "" : "s"} marked sent to fulfillment.`,
    );
    onClose();
  }

  function regenerate() {
    setPreview(null);
    setDownloadUrl("");
    setLoading(true);
    setError("");
    setAttempt((value) => value + 1);
  }

  useEffect(() => {
    let active = true;
    let objectUrl = "";
    mutate<RydFulfillmentPreview>("/api/ryd/batches", {
      method: "POST",
      body: JSON.stringify({ orderIds }),
    })
      .then((result) => {
        if (active) {
          objectUrl = URL.createObjectURL(
            new Blob([result.csv], { type: "text/csv;charset=utf-8" }),
          );
          setDownloadUrl(objectUrl);
          setPreview(result);
        }
      })
      .catch((failure) => {
        if (active)
          setError(
            errorMessage(failure, "The email and CSV could not be generated."),
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [attempt, orderIds]);

  return (
    <Modal
      open
      setIsOpen={(open) => !open && !operation.pending && onClose()}
      closable={!operation.pending}
      size="lg"
      title="Fulfillment email & CSV"
      description="Download the CSV, attach it to the draft, and send it from your mail app. Then mark the orders sent to fulfillment."
      supportingActions={
        preview && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="w-full sm:w-auto"
            leftIcon={<FiRefreshCw aria-hidden />}
            onClick={regenerate}
            disabled={started}
          >
            Regenerate email &amp; CSV
          </Button>
        )
      }
      actions={
        <>
          <Button
            type="button"
            variant="secondary"
            className="w-full sm:w-auto"
            disabled={operation.pending}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            onClick={() => void markSent()}
            disabled={loading || !preview || operation.total === 0}
            loading={operation.pending}
            loadingText="Saving orders..."
            className="w-full sm:w-auto"
          >
            {operation.error
              ? "Retry remaining orders"
              : "Mark all sent to fulfillment"}
          </Button>
        </>
      }
    >
      {loading && (
        <div className="flex items-center gap-3" role="status">
          <Spinner aria-hidden /> Generating email and CSV…
        </div>
      )}
      <ErrorCallout>{error}</ErrorCallout>
      <ErrorCallout>{operation.error}</ErrorCallout>
      {operation.error && (
        <p className="mt-2 text-sm text-black/70 dark:text-white/70">
          Completed groups stay saved. Retry safely to confirm the remaining
          orders. If an order has changed, close and reload the queue to review
          it.
        </p>
      )}
      {!preview && !loading && (
        <Button
          variant="secondary"
          className="mt-4 w-full sm:w-auto"
          onClick={regenerate}
        >
          Try again
        </Button>
      )}
      {preview && (
        <div className="space-y-4">
          {started && (
            <p
              role="status"
              className="text-sm text-black/70 dark:text-white/70"
            >
              {operation.completed} of {operation.total} orders marked sent to
              fulfillment.
            </p>
          )}
          <RydDraftCard
            id="fulfillment"
            title="Draft message"
            mail={{ to: [preview.recipient] }}
            draft={preview.draft}
            copyAddresses={false}
            lead={
              <Button.Link
                href={downloadUrl || "#"}
                download={preview.filename}
                disabled={!downloadUrl}
                size="xs"
                variant="secondary"
                leftIcon={<FiDownload aria-hidden />}
                prefetch={false}
              >
                Download CSV
              </Button.Link>
            }
          >
            <p className="text-sm text-black/70 dark:text-white/70">
              To{" "}
              <span className="font-semibold break-all text-black dark:text-white">
                {preview.recipient}
              </span>
              . Attach the CSV; it holds only the {preview.orderCount} ready{" "}
              {preview.orderCount === 1 ? "order" : "orders"} you selected.
            </p>
          </RydDraftCard>
        </div>
      )}
    </Modal>
  );
}
