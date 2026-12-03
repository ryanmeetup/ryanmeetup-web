"use client";

import { useMemo, useRef, useState } from "react";
import {
  Button,
  DropdownSelect,
  MetaLabel,
  Modal,
  toast,
} from "@ryanmeetup/ui";
import type { IconType } from "react-icons";
import {
  FiAlertTriangle,
  FiArrowRight,
  FiCheck,
  FiClock,
  FiInfo,
  FiLink,
  FiMail,
  FiPaperclip,
  FiPlus,
  FiSave,
  FiX,
} from "react-icons/fi";
import { errorMessage } from "@/lib/presentation";
import { rydCardProblems, type RydCard } from "@/lib/ryd/card";
import type { RydSubmission } from "@/lib/ryd/matching";
import type { RydOrderStatus } from "@/lib/ryd/orders";
import type { RydQueueChange } from "@/lib/ryd/queue-reconciliation";
import type { RydQueueOrder } from "@/lib/ryd/queue-types";
import { canEmailRydOrder, orderSubmissions } from "@/lib/ryd/queue-view";
import {
  changeRydLinks,
  decideRydOrder,
  saveRydCard,
  saveRydNote,
  rydDecisionLocked,
} from "@/lib/ryd/ryd-decisions";
import {
  RydConfidenceChip,
  RydProductionChip,
  RydStatusChip,
} from "./RydStatusChip";
import { rydReminderHasEvidence } from "@/lib/ryd/reminders";
import { RydCancelDialog } from "./RydCancelDialog";
import { RydOrderSidebar } from "./RydOrderSidebar";
import { RydRemindDialog } from "./RydRemindDialog";
import { RydReviewAction } from "./RydReviewAction";
import { RydSubmissionCard } from "./RydSubmissionCard";

/**
 * The ways an order can be decided. The dialog, and the bulk bar on the page,
 * offer every one except where the order already stands, so a decided order
 * shows only a change of mind.
 */
export const RYD_DECISIONS: {
  status: Exclude<RydOrderStatus, "pending">;
  label: string;
  icon: IconType;
}[] = [
  { status: "rejected", label: "Cancel order", icon: FiX },
  { status: "verified", label: "Verify", icon: FiCheck },
];

/** A reason the form suggested this pairing; caveats get a softer icon. */
function Reason({ reason }: { reason: string }) {
  const Icon =
    /match/i.test(reason) && !/differ/i.test(reason) ? FiCheck : FiInfo;
  return (
    <li className="inline-flex items-center gap-1.5 rounded-full border border-black/10 px-2.5 py-0.5 text-xs text-black/80 dark:border-white/10 dark:text-white/80">
      <Icon aria-hidden className="h-3 w-3 shrink-0" />
      {reason}
    </li>
  );
}

/**
 * Review one order: what fulfillment sent, what the buyer sent the form, and
 * a decision. Pairing and the decision are saved separately so a reviewer can
 * link the right submission, look, and then decide.
 */
export function RydOrderDialog({
  order,
  submissions,
  claimedKeys,
  fulfillmentEmail,
  onClose,
  onChanged,
  onApplied,
  onVerifiedNext,
  hasNextOrder = false,
}: {
  order: RydQueueOrder;
  submissions: RydSubmission[];
  /** Linked to another order; one submission vouches for one Ryan. */
  claimedKeys: ReadonlySet<string>;
  /** Who the cancellation request is addressed to. */
  fulfillmentEmail: string | null;
  onClose: () => void;
  onChanged: () => Promise<void>;
  onApplied: (change: RydQueueChange) => void;
  onVerifiedNext?: () => void | Promise<void>;
  hasNextOrder?: boolean;
}) {
  const [note, setNote] = useState(order.note ?? "");
  const [card, setCard] = useState<RydCard>(order.card);
  const [pending, setPending] = useState<string | null>(null);
  const inFlight = useRef(false);
  const [cardUnlocked, setCardUnlocked] = useState(false);
  const [linkChoice, setLinkChoice] = useState("");
  const [emailOpen, setEmailOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const shown = orderSubmissions(order, submissions);

  const linkOptions = useMemo(
    () =>
      submissions
        .filter(
          (submission) =>
            !order.linkedKeys.includes(submission.key) &&
            !claimedKeys.has(submission.key),
        )
        .map((submission) => ({
          value: submission.key,
          label: submission.legalName || "No name given",
          details: [
            { icon: <FiMail aria-hidden />, text: submission.email },
            { icon: <FiClock aria-hidden />, text: submission.submittedAt },
            {
              icon: <FiPaperclip aria-hidden />,
              text: `${submission.fileIds.length} file${submission.fileIds.length === 1 ? "" : "s"}`,
            },
          ].filter((detail) => detail.text),
        })),
    [submissions, order.linkedKeys, claimedKeys],
  );

  async function run(
    label: string,
    action: () => Promise<RydQueueChange>,
    success: string,
    afterWrite?: () => void | Promise<void>,
  ) {
    if (inFlight.current) return false;
    inFlight.current = true;
    setPending(label);
    try {
      const change = await action();
      onApplied(change);
      // Reload status belongs to the queue; this write is already confirmed.
      if (afterWrite) await afterWrite();
      else void onChanged().catch(() => {});
      toast.success(success);
      return true;
    } catch (error) {
      toast.error(errorMessage(error, "That didn't save. Try again."));
      return false;
    } finally {
      inFlight.current = false;
      setPending(null);
    }
  }

  const link = (submissionKey: string, source: "suggested" | "manual") =>
    changeRydLinks(order.orderId, [submissionKey], true, source);

  async function decide(status: RydOrderStatus, advance = false) {
    const saved = await run(
      advance ? "verify-next" : status,
      () => decideRydOrder(order, submissions, status, note, card),
      status === "verified"
        ? `${card.firstName} ${card.lastName} is verified.`
        : status === "rejected"
          ? "Order cancelled."
          : "Decision saved.",
      advance ? onVerifiedNext : undefined,
    );
    if (saved && !advance) onClose();
  }

  const noteChanged = note.trim() !== (order.note ?? "");
  const cardChanged =
    !order.cardSaved ||
    (Object.keys(card) as (keyof RydCard)[]).some(
      (field) => card[field].trim() !== order.card[field],
    );
  const cardProblems = rydCardProblems(card);
  const cardComplete = cardProblems.length === 0;
  const cardExplanation = `Complete or correct these card fields: ${cardProblems.join(", ")}. Every line is required to verify.`;

  async function saveCard() {
    await run(
      "card",
      () => saveRydCard(order, card, cardUnlocked),
      cardUnlocked
        ? `Card saved. It's still ${order.productionStartedAt ? "in production" : "sent to fulfillment"}, so send them the updated cards CSV.`
        : order.status === "verified"
          ? "Card saved. That's what fulfillment will print."
          : "Card saved.",
    );
  }

  async function saveNote() {
    if (await run("note", () => saveRydNote(order, note), "Note saved."))
      onClose();
  }

  const busy = pending !== null;
  const busyExplanation = "Wait for the current change to finish saving.";
  // Fulfillment was told, or it's being made: the decision is settled. The
  // routes refuse a change; the buttons just don't offer one.
  const locked = rydDecisionLocked(order);
  const showVerifyNext =
    order.status === "pending" && !locked && Boolean(onVerifiedNext);
  // Unlocking frees only the card, and only until the order is done.
  const cardLocked = locked && !cardUnlocked;
  const showSaveCard =
    !cardLocked && order.status !== "rejected" && cardChanged;
  const showSaveNote = order.status !== "pending" && noteChanged;
  const decisions = locked
    ? []
    : RYD_DECISIONS.filter(({ status }) => status !== order.status);
  const showAskToVerify = canEmailRydOrder(order);
  // On phones the actions fill two columns: Ask to verify and the saves on
  // top, the decisions below. With an odd count, the first one spans the row.
  const topActions = [
    showAskToVerify && "ask",
    showSaveCard && "card",
    showSaveNote && "note",
  ].filter(Boolean);
  const spanning =
    (topActions.length + decisions.length + Number(showVerifyNext)) % 2 === 1
      ? (topActions[0] ?? "decision")
      : null;
  const spanClass = (key: string) => (spanning === key ? "col-span-2" : "");
  const name =
    `${order.firstName} ${order.lastName}`.trim() || order.displayEmail;

  if (emailOpen)
    return (
      <RydRemindDialog
        orders={[order]}
        title={`Email ${order.firstName || "buyer"}`}
        onClose={() => setEmailOpen(false)}
        onChanged={onChanged}
      />
    );

  if (cancelOpen)
    return (
      <RydCancelDialog
        orders={[order]}
        fulfillmentEmail={fulfillmentEmail}
        onConfirm={() => decide("rejected")}
        onClose={() => setCancelOpen(false)}
      />
    );

  return (
    <Modal
      open
      setIsOpen={(open) => !open && !busy && onClose()}
      size="xl"
      panelClassName="h-[44rem]"
      bodyClassName="lg:h-full lg:py-0"
      closable={!busy}
      title={
        <span className="flex flex-wrap items-center gap-3">
          {name}
          <RydStatusChip status={order.status} />
          {order.status === "verified" && <RydProductionChip order={order} />}
        </span>
      }
      // Nothing to do on a sent order with no edits: leave the footer out.
      actions={
        topActions.length + decisions.length > 0 && (
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-row sm:flex-wrap sm:justify-end">
            {showAskToVerify && (
              <RydReviewAction
                tooltip={
                  busy
                    ? busyExplanation
                    : "Prepare an email draft asking the buyer for verification details. Contact is recorded only after you confirm it was sent."
                }
                type="button"
                size="sm"
                variant="secondary"
                className="whitespace-nowrap"
                triggerClassName={`max-sm:order-first ${spanClass("ask")}`}
                leftIcon={<FiMail aria-hidden />}
                disabled={busy}
                onClick={() => setEmailOpen(true)}
              >
                {rydReminderHasEvidence(order)
                  ? "Ask for more"
                  : "Ask to verify"}
              </RydReviewAction>
            )}
            {decisions.map(({ status, label, icon: Icon }) => (
              <RydReviewAction
                key={status}
                tooltip={
                  busy
                    ? busyExplanation
                    : status === "verified"
                      ? cardComplete
                        ? "Verify this order and approve the card exactly as shown."
                        : cardExplanation
                      : "Prepare cancellation and refund email drafts, then confirm the cancellation."
                }
                type="button"
                size="sm"
                triggerClassName={spanClass("decision")}
                variant={
                  status === "verified" &&
                  order.status === "pending" &&
                  !showVerifyNext
                    ? "primary"
                    : "secondary"
                }
                leftIcon={<Icon aria-hidden />}
                disabled={busy || (status === "verified" && !cardComplete)}
                loading={pending === status}
                onClick={() =>
                  status === "rejected" ? setCancelOpen(true) : decide(status)
                }
              >
                {label}
              </RydReviewAction>
            ))}
            {showVerifyNext && (
              <RydReviewAction
                tooltip={
                  busy
                    ? busyExplanation
                    : !cardComplete
                      ? cardExplanation
                      : hasNextOrder
                        ? "Verify this order and open the next pending order in these results."
                        : "Verify this order and finish reviewing these results."
                }
                type="button"
                size="sm"
                variant="primary"
                leftIcon={<FiArrowRight aria-hidden />}
                disabled={busy || !cardComplete}
                loading={pending === "verify-next"}
                onClick={() => void decide("verified", true)}
              >
                {hasNextOrder ? "Verify and next" : "Verify and finish"}
              </RydReviewAction>
            )}
            {showSaveCard && (
              <RydReviewAction
                tooltip={
                  busy
                    ? busyExplanation
                    : order.status === "verified" && !cardComplete
                      ? cardExplanation
                      : order.status === "verified"
                        ? "Save and approve the updated card for printing."
                        : "Save the card details without verifying the order. Unfinished cards can be saved."
                }
                type="button"
                size="sm"
                variant="secondary"
                triggerClassName={`max-sm:order-first ${spanClass("card")}`}
                leftIcon={<FiSave aria-hidden />}
                disabled={
                  busy || (order.status === "verified" && !cardComplete)
                }
                loading={pending === "card"}
                onClick={saveCard}
              >
                Save card
              </RydReviewAction>
            )}
            {showSaveNote && (
              <RydReviewAction
                tooltip={
                  busy
                    ? busyExplanation
                    : "Save the note without changing the order's verification status."
                }
                type="button"
                size="sm"
                triggerClassName={`max-sm:order-first ${spanClass("note")}`}
                leftIcon={<FiSave aria-hidden />}
                disabled={busy}
                loading={pending === "note"}
                onClick={saveNote}
              >
                Save note
              </RydReviewAction>
            )}
          </div>
        )
      }
    >
      <div className="grid min-h-0 gap-6 lg:h-full lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
        <RydOrderSidebar
          order={order}
          card={card}
          note={note}
          busy={busy}
          locked={cardLocked}
          cardLock={
            !locked
              ? undefined
              : order.doneAt
                ? "final"
                : cardUnlocked
                  ? "unlocked"
                  : "locked"
          }
          onCardLockChange={(unlocked) => {
            setCardUnlocked(unlocked);
            // Locking again drops edits that weren't saved.
            if (!unlocked) setCard(order.card);
          }}
          onCardChange={setCard}
          onNoteChange={setNote}
        />

        <section
          aria-labelledby="ryd-submissions-heading"
          tabIndex={0}
          className="min-h-0 min-w-0 space-y-4 focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none focus-visible:ring-inset lg:[scrollbar-gutter:stable] lg:overflow-y-auto lg:overscroll-contain lg:py-6 lg:pr-1 dark:focus-visible:ring-white/40"
        >
          <div className="flex flex-wrap items-center gap-3">
            <MetaLabel id="ryd-submissions-heading" as="h3">
              {shown.linked ? "Linked" : "From the form"}
            </MetaLabel>
            {!shown.linked && order.suggestion && (
              <RydConfidenceChip confidence={order.suggestion.confidence} />
            )}
          </div>

          {!shown.linked && order.suggestion && (
            <ul
              aria-label="Why it was suggested"
              className="flex flex-wrap gap-2"
            >
              {order.suggestion.reasons.map((reason) => (
                <Reason key={reason} reason={reason} />
              ))}
            </ul>
          )}
          {shown.missing > 0 && (
            <p className="flex items-center gap-2 text-sm text-black/70 dark:text-white/70">
              <FiAlertTriangle aria-hidden className="shrink-0" />
              {shown.missing === 1
                ? "A linked submission is no longer in the form."
                : `${shown.missing} linked submissions are no longer in the form.`}
            </p>
          )}

          {shown.submissions.length ? (
            <div className="space-y-3">
              {shown.submissions.map((submission) => (
                <RydSubmissionCard
                  key={submission.key}
                  submission={submission}
                  action={
                    shown.linked ? (
                      <Button
                        type="button"
                        size="xs"
                        variant="ghost"
                        disabled={busy}
                        loading={pending === `unlink:${submission.key}`}
                        onClick={() =>
                          run(
                            `unlink:${submission.key}`,
                            () =>
                              changeRydLinks(
                                order.orderId,
                                [submission.key],
                                false,
                              ),
                            "Unlinked.",
                          )
                        }
                      >
                        Unlink
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="xs"
                        variant="secondary"
                        leftIcon={<FiLink aria-hidden />}
                        disabled={busy}
                        // Verify links these too, so they load with it.
                        loading={
                          pending === `link:${submission.key}` ||
                          pending === "verified"
                        }
                        loadingText="Linking..."
                        onClick={() =>
                          run(
                            `link:${submission.key}`,
                            () => link(submission.key, "suggested"),
                            "Linked to this order.",
                          )
                        }
                      >
                        Link
                      </Button>
                    )
                  }
                />
              ))}
            </div>
          ) : (
            <p className="rounded-2xl border border-dashed border-black/15 p-4 text-sm text-black/70 dark:border-white/15 dark:text-white/70">
              Nothing on the form matches {order.firstName || "this buyer"}.
              Ordered for someone else? Link their submission below.
            </p>
          )}

          {linkOptions.length > 0 &&
            (choosing || !shown.submissions.length ? (
              <div className="flex flex-col gap-2 border-t border-black/10 pt-4 sm:flex-row sm:items-end dark:border-white/10">
                <div className="min-w-0 flex-1">
                  <DropdownSelect
                    variant="field"
                    label="Link another submission"
                    options={linkOptions}
                    value={linkChoice}
                    onChange={setLinkChoice}
                    searchPlaceholder="Search by name or email..."
                    disabled={busy}
                  />
                </div>
                <RydReviewAction
                  tooltip={
                    busy
                      ? busyExplanation
                      : !linkChoice
                        ? "Choose a submission to link to this order first."
                        : "Link the selected submission to this order without verifying it."
                  }
                  type="button"
                  size="field"
                  variant="secondary"
                  className="w-full sm:w-auto"
                  leftIcon={<FiLink aria-hidden />}
                  disabled={busy || !linkChoice}
                  loading={pending === "manual"}
                  onClick={async () => {
                    if (
                      await run(
                        "manual",
                        () => link(linkChoice, "manual"),
                        "Linked to this order.",
                      )
                    ) {
                      setLinkChoice("");
                      setChoosing(false);
                    }
                  }}
                >
                  Link
                </RydReviewAction>
              </div>
            ) : (
              <Button
                type="button"
                size="xs"
                variant="ghost"
                leftIcon={<FiPlus aria-hidden />}
                disabled={busy}
                onClick={() => setChoosing(true)}
              >
                Link another submission
              </Button>
            ))}
        </section>
      </div>
    </Modal>
  );
}
