"use client";

import { useRef, useState } from "react";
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
import {
  RYD_MAILTO_LIMIT,
  rydContactGroups,
  type RydContactResult,
} from "@/lib/ryd/bulk-operations";
import { rydMailtoHref, rydUnmatchedEmail } from "@/lib/ryd/emails";
import { RydDraftCard } from "./RydDraftCard";

/**
 * Email, or record contact with, people whose form response matches no order.
 * Like the buyer reminder: one draft confirms from the footer, several confirm
 * one at a time, and recording contact already made confirms everyone at once.
 */
export function RydContactDialog({
  emails,
  draft,
  title,
  onClose,
  onRecorded,
  onChanged,
}: {
  emails: string[];
  draft: boolean;
  title: string;
  onClose: () => void;
  onRecorded: (result: RydContactResult) => void;
  onChanged: () => Promise<void>;
}) {
  const [groups] = useState(() =>
    rydContactGroups(emails, draft).map((addresses, index) => ({
      operationId: crypto.randomUUID(),
      emails: addresses,
      index,
    })),
  );
  const [pending, setPending] = useState<number | null>(null);
  const active = useRef(false);
  const [completed, setCompleted] = useState<ReadonlySet<number>>(new Set());
  const [error, setError] = useState("");
  const message = rydUnmatchedEmail();
  const count = groups.reduce((total, group) => total + group.emails.length, 0);
  const footerConfirm = !draft || groups.length === 1;

  /** Records the groups in order, and closes once none are left. */
  async function confirm(pick: typeof groups) {
    if (active.current) return;
    active.current = true;
    setError("");
    let done = completed;
    let marked = 0;
    try {
      for (const group of pick) {
        if (done.has(group.index)) continue;
        setPending(group.index);
        const result = await mutate<RydContactResult>(
          "/api/ryd/submitter-contacts",
          {
            method: "POST",
            body: JSON.stringify({
              operationId: group.operationId,
              emails: group.emails,
            }),
          },
        );
        marked += result.markedCount;
        done = new Set([...done, group.index]);
        setCompleted(done);
        onRecorded(result);
      }
    } catch (failure) {
      // A retry reuses the same operation, so it can never add a second attempt.
      setError(
        errorMessage(
          failure,
          "Contact couldn't be recorded. Try again; anything already saved stays saved.",
        ),
      );
    } finally {
      active.current = false;
      setPending(null);
    }
    if (!marked) return;
    toast.success(
      `Recorded contact for ${marked} ${marked === 1 ? "person" : "people"}.`,
    );
    try {
      await onChanged();
    } catch {
      toast.error(
        "The contacts were recorded, but the queue could not reload. Do not record them again.",
      );
    }
    if (done.size === groups.length) onClose();
  }

  const markLabel = draft ? "Mark as emailed" : "Mark contacted";

  return (
    <Modal
      open
      title={title}
      size={draft ? "lg" : "md"}
      description={
        draft
          ? `Open the draft, send it from your mail app, then mark ${groups.length === 1 ? "it" : "each one"} emailed. Opening a draft records nothing, and drafts go out Bcc so nobody sees anyone else's address.`
          : undefined
      }
      setIsOpen={(open) => !open && pending === null && onClose()}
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
      {!draft && (
        // A plain confirmation, laid out like the shared ConfirmationDialog.
        <p className="text-sm leading-relaxed text-black/70 dark:text-white/70">
          Record that you already reached{" "}
          {count === 1 ? "this person" : `these ${count} people`} outside the
          app. Nothing is emailed.
        </p>
      )}
      <ErrorCallout>{error}</ErrorCallout>
      {draft && (
        <ul className="space-y-4">
          {groups.map((group) => {
            const done = completed.has(group.index);
            const mail = { bcc: group.emails };
            return (
              <li key={group.operationId}>
                <RydDraftCard
                  id={group.operationId}
                  title={
                    groups.length === 1
                      ? "Draft message"
                      : `Draft message ${group.index + 1}`
                  }
                  mail={mail}
                  draft={message}
                  disabled={
                    pending !== null ||
                    done ||
                    rydMailtoHref({ ...mail, ...message }).length >
                      RYD_MAILTO_LIMIT
                  }
                  footer={
                    !footerConfirm && (
                      <Button
                        size="sm"
                        className="w-full sm:w-auto"
                        leftIcon={<FiCheck aria-hidden />}
                        aria-label={
                          done
                            ? undefined
                            : `Mark draft ${group.index + 1} as emailed`
                        }
                        disabled={done || pending !== null}
                        loading={pending === group.index}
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
