"use client";

import { useState } from "react";
import {
  Button,
  ErrorCallout,
  Modal,
  ModalActions,
  toast,
} from "@ryanmeetup/ui";
import { FiCheck } from "react-icons/fi";
import { mutate } from "@/lib/mutation-client";
import { errorMessage } from "@/lib/presentation";
import type { RydQueueOrder } from "@/lib/ryd/queue-types";
import { rydReminderGroups, type RydReminderResult } from "@/lib/ryd/reminders";
import { RydDraftCard } from "./RydDraftCard";

/**
 * A draft is confirmed separately; opening or closing it never records a send.
 * With `draft` off it is a plain confirmation that records contact already
 * made for everyone at once. The dialog closes once every group is recorded.
 */
export function RydRemindDialog({
  orders,
  title = "Email buyers",
  draft = true,
  onClose,
  onChanged,
}: {
  orders: RydQueueOrder[];
  title?: string;
  draft?: boolean;
  onClose: () => void;
  onChanged: () => Promise<void>;
}) {
  const [groups] = useState(() =>
    rydReminderGroups(orders).map((group) => ({
      ...group,
      operationId: crypto.randomUUID(),
    })),
  );
  // The page clears its selection once a group is recorded; keep the count
  // the dialog opened with.
  const [heading] = useState(title);
  const [pending, setPending] = useState<string | null>(null);
  const [completed, setCompleted] = useState<ReadonlySet<string>>(new Set());
  const [error, setError] = useState("");

  // One draft confirms from the footer; several confirm one at a time.
  // Recording contact already made needs no drafts, so it confirms them all.
  const footerConfirm = !draft || groups.length === 1;
  const people = groups.reduce(
    (total, group) => total + group.addresses.length,
    0,
  );

  /** Records the groups in order, and closes once none are left. */
  async function confirm(pick: typeof groups) {
    setError("");
    let done = completed;
    let marked = 0;
    let skipped = 0;
    try {
      for (const group of pick) {
        if (done.has(group.key)) continue;
        setPending(group.key);
        const result = await mutate<RydReminderResult>("/api/ryd/reminders", {
          method: "POST",
          body: JSON.stringify({
            operationId: group.operationId,
            targets: group.targets,
          }),
        });
        marked += result.markedCount;
        skipped += result.skippedCount;
        done = new Set([...done, group.key]);
        setCompleted(done);
      }
    } catch (failure) {
      setError(
        errorMessage(
          failure,
          draft
            ? "That draft couldn't be recorded. Try again."
            : "Contact couldn't be recorded. Try again; anything already saved stays saved.",
        ),
      );
    } finally {
      setPending(null);
    }
    if (!marked && !skipped) return;
    toast.success(
      `Marked ${marked} order${marked === 1 ? "" : "s"} contacted.` +
        (skipped
          ? ` ${skipped} no longer waiting on the buyer were left alone.`
          : ""),
    );
    try {
      await onChanged();
    } catch {
      toast.error(
        "Contact was recorded, but the queue could not reload. Refresh the page to see it.",
      );
    }
    // Nothing left to record, so nothing left to do here.
    if (done.size === groups.length) onClose();
  }

  const markLabel = draft ? "Mark as emailed" : "Mark contacted";

  return (
    <Modal
      open
      setIsOpen={(open) => !open && pending === null && onClose()}
      size={draft ? "lg" : "md"}
      title={heading}
      description={
        draft
          ? `Open the draft, send it from your mail app, then mark ${groups.length === 1 ? "it" : "each one"} emailed. Opening a draft records nothing, and groups go out Bcc so buyers never see each other's addresses.`
          : undefined
      }
      closable={pending === null}
      actions={
        footerConfirm && groups.length ? (
          <ModalActions
            confirmLabel={markLabel}
            confirmIcon={<FiCheck aria-hidden />}
            pending={pending !== null}
            pendingLabel="Recording..."
            onConfirm={() => confirm(groups)}
            onCancel={onClose}
          />
        ) : (
          <Button
            type="button"
            variant="secondary"
            className="w-full sm:w-auto"
            disabled={pending !== null}
            onClick={onClose}
          >
            Cancel
          </Button>
        )
      }
    >
      {!draft && groups.length > 0 && (
        // A plain confirmation, laid out like the shared ConfirmationDialog.
        <p className="text-sm leading-relaxed text-black/70 dark:text-white/70">
          Record that you already reached{" "}
          {people === 1 ? "this buyer" : `these ${people} buyers`} outside the
          app. Nothing is emailed.
        </p>
      )}
      <ErrorCallout>{error}</ErrorCallout>
      {!groups.length && (
        <p className="text-sm text-black/70 dark:text-white/70">
          No buyers in this selection can be {draft ? "emailed" : "contacted"}.
        </p>
      )}
      {draft && (
        <ul className="space-y-4">
          {groups.map((group, index) => {
            const done = completed.has(group.key);
            return (
              <li key={group.key}>
                <RydDraftCard
                  id={group.key}
                  title={
                    groups.length === 1
                      ? "Draft message"
                      : `Draft message ${index + 1}`
                  }
                  mail={
                    group.addresses.length === 1
                      ? { to: group.addresses }
                      : { bcc: group.addresses }
                  }
                  draft={group.draft}
                  disabled={pending !== null || done}
                  footer={
                    !footerConfirm && (
                      <Button
                        size="sm"
                        className="w-full sm:w-auto"
                        leftIcon={<FiCheck aria-hidden />}
                        aria-label={
                          done
                            ? undefined
                            : `Mark draft ${index + 1} as emailed`
                        }
                        disabled={done || pending !== null}
                        loading={pending === group.key}
                        loadingText="Recording..."
                        onClick={() => confirm([group])}
                      >
                        {done ? "Email recorded" : markLabel}
                      </Button>
                    )
                  }
                />
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
}
