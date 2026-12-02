"use client";

import { useState } from "react";
import {
  Button,
  ErrorCallout,
  Modal,
  ModalActions,
  toast,
} from "@ryanmeetup/ui";
import { FiCheck, FiMail } from "react-icons/fi";
import { CopyButton } from "@/components/global";
import { mutate } from "@/lib/mutation-client";
import { errorMessage } from "@/lib/presentation";
import { rydMailtoHref } from "@/lib/ryd/emails";
import type { RydQueueOrder } from "@/lib/ryd/queue-types";
import { rydReminderGroups, type RydReminderResult } from "@/lib/ryd/reminders";

/**
 * A draft is confirmed separately; opening or closing it never records a send.
 * With `draft` off it only records contact already made, the same way. The
 * dialog closes once every group is recorded.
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
  const single = groups.length === 1;

  async function confirm(group: (typeof groups)[number]) {
    setPending(group.key);
    setError("");
    try {
      const result = await mutate<RydReminderResult>("/api/ryd/reminders", {
        method: "POST",
        body: JSON.stringify({
          operationId: group.operationId,
          targets: group.targets,
        }),
      });
      const next = new Set([...completed, group.key]);
      setCompleted(next);
      toast.success(
        `Marked ${result.markedCount} order${result.markedCount === 1 ? "" : "s"} contacted.` +
          (result.skippedCount
            ? ` ${result.skippedCount} no longer waiting on the buyer were left alone.`
            : ""),
      );
      try {
        await onChanged();
      } catch {
        toast.error(
          "The email was recorded, but the queue could not reload. Refresh the page to see it.",
        );
      }
      // Nothing left to record, so nothing left to do here.
      if (next.size === groups.length) onClose();
    } catch (failure) {
      setError(
        errorMessage(failure, "That draft couldn't be recorded. Try again."),
      );
    } finally {
      setPending(null);
    }
  }

  const markLabel = draft ? "Mark as emailed" : "Mark contacted";

  return (
    <Modal
      open
      setIsOpen={(open) => !open && pending === null && onClose()}
      size="lg"
      title={heading}
      description={
        draft
          ? `Open the draft, send it from your mail app, then mark ${single ? "it" : "each one"} emailed. Opening a draft records nothing, and groups go out Bcc so buyers never see each other's addresses.`
          : `Record contact you already made, without opening a draft.${single ? "" : " Mark only the groups you contacted."}`
      }
      closable={pending === null}
      actions={
        single ? (
          <ModalActions
            confirmLabel={markLabel}
            confirmIcon={<FiCheck aria-hidden />}
            pending={pending !== null}
            pendingLabel="Recording..."
            onConfirm={() => confirm(groups[0]!)}
          />
        ) : undefined
      }
    >
      <ErrorCallout>{error}</ErrorCallout>
      {!groups.length && (
        <p className="text-sm text-black/70 dark:text-white/70">
          No buyers in this selection can be {draft ? "emailed" : "contacted"}.
        </p>
      )}
      <ul className="space-y-4">
        {groups.map((group, index) => {
          const done = completed.has(group.key);
          const name = single
            ? group.label
            : `${draft ? "Draft" : "Group"} ${index + 1}: ${group.label}`;
          const mail =
            group.addresses.length === 1
              ? { to: group.addresses }
              : { bcc: group.addresses };
          return (
            <li key={group.key}>
              <section
                aria-label={name}
                className="space-y-3 rounded-2xl border border-black/10 p-4 dark:border-white/10"
              >
                <p className="text-sm font-semibold">{name}</p>
                {draft && (
                  <div className="rounded-xl border border-black/10 bg-black/[0.02] p-3 text-sm dark:border-white/10 dark:bg-white/[0.03]">
                    <p className="font-semibold">{group.draft.subject}</p>
                    <p className="mt-2 break-words whitespace-pre-line text-black/70 dark:text-white/70">
                      {group.draft.body}
                    </p>
                  </div>
                )}
                {draft && (
                  <Button.Link
                    href={rydMailtoHref({ ...mail, ...group.draft })}
                    size="sm"
                    variant="secondary"
                    className="w-full"
                    leftIcon={<FiMail aria-hidden />}
                    prefetch={false}
                    newTab
                    disabled={pending !== null || done}
                  >
                    Open draft
                  </Button.Link>
                )}
                {/* A mailto link needs a mail app, and long Bcc lists can
                    outgrow what one accepts; copying always works. */}
                <div className="flex flex-wrap items-center gap-x-1 gap-y-2 text-xs text-black/70 dark:text-white/70">
                  {draft && <span>Draft didn&apos;t open?</span>}
                  <CopyButton
                    value={group.addresses.join(", ")}
                    label="Addresses"
                    variant="ghost"
                  >
                    Copy addresses
                  </CopyButton>
                  {draft && (
                    <CopyButton
                      value={`Subject: ${group.draft.subject}\n\n${group.draft.body}`}
                      label="Email"
                      variant="ghost"
                    >
                      Copy email
                    </CopyButton>
                  )}
                </div>
                {!single && (
                  <Button
                    size="sm"
                    className="w-full sm:w-auto"
                    leftIcon={<FiCheck aria-hidden />}
                    aria-label={
                      done
                        ? undefined
                        : draft
                          ? `Mark draft ${index + 1} as emailed`
                          : `Mark group ${index + 1} as contacted`
                    }
                    disabled={done || pending !== null}
                    loading={pending === group.key}
                    loadingText="Recording..."
                    onClick={() => confirm(group)}
                  >
                    {done
                      ? draft
                        ? "Email recorded"
                        : "Contact recorded"
                      : markLabel}
                  </Button>
                )}
              </section>
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}
