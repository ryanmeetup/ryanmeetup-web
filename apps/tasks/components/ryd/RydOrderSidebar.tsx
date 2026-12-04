"use client";

import type { ReactNode } from "react";
import {
  CopyText,
  DisclosureCard,
  IconButton,
  Textarea,
  Tooltip,
  Timestamp,
} from "@ryanmeetup/ui";
import type { IconType } from "react-icons";
import {
  FiCalendar,
  FiCreditCard,
  FiFileText,
  FiHash,
  FiLock,
  FiMail,
  FiPackage,
  FiSend,
  FiTruck,
  FiUnlock,
} from "react-icons/fi";
import { rydCardProblems, type RydCard } from "@/lib/ryd/card";
import { formatRydOrderTotal } from "@/lib/ryd/orders";
import type { RydQueueOrder } from "@/lib/ryd/queue-types";
import { RydCardFields } from "./RydCardFields";
import { RydEmailLink } from "./RydEmailLink";
import { rydProductionSummary } from "./RydStatusChip";
import { RydTrackingLink, rydTrackingDetail } from "./RydTrackingLink";

function ReviewSection({
  title,
  defaultOpen = true,
  action,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  /** Beside the chevron, outside the toggle so it can be its own button. */
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <DisclosureCard
      defaultOpen={defaultOpen}
      actions={action}
      actionsClassName="absolute right-6 top-1/2 -translate-y-1/2"
      className="pb-4 last:pb-0"
      buttonClassName="flex w-full items-center justify-between gap-3 rounded-lg py-1 text-left text-black/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-black/30 dark:text-white/70 dark:focus-visible:ring-white/40"
      panelClassName="pt-3"
      iconClassName="h-3.5 w-3.5 motion-reduce:transition-none"
      summary={
        <span className="flex items-center gap-3 text-xs font-semibold tracking-caps uppercase">
          <span className="shrink-0">{title}</span>
          <span
            aria-hidden
            className="h-px flex-1 bg-black/10 dark:bg-white/10"
          />
          {action && <span aria-hidden className="w-8 shrink-0" />}
        </span>
      }
    >
      {children}
    </DisclosureCard>
  );
}

export type RydCardLock = "final" | "locked" | "unlocked";

/**
 * The card's lock once fulfillment has it. A sent card unlocks on purpose and
 * stays sent; locking again drops unsaved edits. A done card never unlocks,
 * so it shows a lock, not a button.
 */
function RydCardLockControl({
  lock,
  missing,
  disabled,
  onChange,
}: {
  lock: RydCardLock;
  missing: string[];
  disabled: boolean;
  onChange: (unlocked: boolean) => void;
}) {
  const gaps = missing.length ? ` It's missing ${missing.join(", ")}.` : "";
  if (lock === "final")
    return (
      <Tooltip content={`Locked because this order is done.${gaps}`}>
        <span
          role="img"
          aria-label="Card locked: this order is done"
          className="inline-flex h-8 w-8 items-center justify-center text-black/70 dark:text-white/70"
        >
          <FiLock aria-hidden />
        </span>
      </Tooltip>
    );
  const unlocked = lock === "unlocked";
  return (
    <IconButton
      label={unlocked ? "Lock card" : "Unlock card"}
      tooltip={
        unlocked
          ? "Unlocked. Saving keeps the order sent to fulfillment, so send them the updated cards CSV. Lock again to drop unsaved edits."
          : `Locked because this order went to fulfillment.${gaps} Unlock to edit it; it stays sent to fulfillment.`
      }
      variant="plain"
      aria-pressed={unlocked}
      disabled={disabled}
      onClick={() => onChange(!unlocked)}
    >
      {unlocked ? <FiUnlock aria-hidden /> : <FiLock aria-hidden />}
    </IconButton>
  );
}

/** A fact about the order: the icon leads, the label is for screen readers. */
function Detail({
  icon: Icon,
  label,
  children,
}: {
  icon: IconType;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <dt className="mt-0.5 shrink-0 text-black/70 dark:text-white/70">
        <Icon aria-hidden className="h-4 w-4" />
        <span className="sr-only">{label}</span>
      </dt>
      <dd className="min-w-0 text-sm break-words">{children}</dd>
    </div>
  );
}

export function RydOrderSidebar({
  order,
  card,
  note,
  busy,
  locked,
  cardLock,
  onCardLockChange,
  onCardChange,
  onNoteChange,
}: {
  order: RydQueueOrder;
  card: RydCard;
  note: string;
  busy: boolean;
  locked: boolean;
  /** Set once the order is with fulfillment: done, locked, or unlocked. */
  cardLock?: RydCardLock;
  onCardLockChange?: (unlocked: boolean) => void;
  onCardChange: (card: RydCard) => void;
  onNoteChange: (note: string) => void;
}) {
  return (
    <section
      aria-label="Order details"
      tabIndex={0}
      className="min-h-0 min-w-0 space-y-4 focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none focus-visible:ring-inset lg:[scrollbar-gutter:stable] lg:overflow-y-auto lg:overscroll-contain lg:border-r lg:border-black/10 lg:py-6 lg:pr-4 dark:focus-visible:ring-white/40 lg:dark:border-white/10"
    >
      <ReviewSection title="Order">
        <dl className="space-y-3">
          <Detail icon={FiHash} label="Order number">
            <CopyText value={order.orderId} label="order number">
              Order {order.orderId}
            </CopyText>
          </Detail>
          {order.salesOrder && (
            <Detail icon={FiFileText} label="Sales order number">
              <CopyText value={order.salesOrder} label="sales order number">
                Sales order {order.salesOrder}
              </CopyText>
            </Detail>
          )}
          <Detail icon={FiMail} label="Email">
            <RydEmailLink email={order.displayEmail} className="break-all" />
          </Detail>
          <Detail icon={FiCalendar} label="Ordered">
            {order.orderedAt || "Not given"}
          </Detail>
          {order.total && (
            <Detail icon={FiCreditCard} label="Total">
              {formatRydOrderTotal(order.total)}
            </Detail>
          )}
          {order.status === "verified" && (
            <Detail icon={FiPackage} label="Progress">
              {rydProductionSummary(order)}
            </Detail>
          )}
          {order.tracking && (
            <Detail icon={FiTruck} label="Tracking">
              <RydTrackingLink tracking={order.tracking} />
              {rydTrackingDetail(order.tracking) && (
                <span className="block text-black/70 dark:text-white/70">
                  {rydTrackingDetail(order.tracking)}
                </span>
              )}
            </Detail>
          )}
          {order.lastEmailedAt && (
            <Detail icon={FiSend} label="Last emailed">
              <Timestamp label="Emailed" value={order.lastEmailedAt} />
            </Detail>
          )}
        </dl>
      </ReviewSection>
      {order.status !== "rejected" && (
        <ReviewSection
          title="Card"
          action={
            cardLock && (
              <RydCardLockControl
                lock={cardLock}
                missing={rydCardProblems(card)}
                disabled={busy}
                onChange={(unlocked) => onCardLockChange?.(unlocked)}
              />
            )
          }
        >
          <RydCardFields
            card={card}
            hint={order.cardHint}
            saved={order.cardSaved}
            disabled={busy}
            locked={locked}
            onChange={onCardChange}
          />
        </ReviewSection>
      )}
      <ReviewSection title="Notes" defaultOpen={Boolean(order.note?.trim())}>
        <Textarea
          id="ryd-order-note"
          name="note"
          label="Note"
          rows={4}
          maxLength={2000}
          value={note}
          disabled={busy}
          onChange={(event) => onNoteChange(event.target.value)}
          placeholder="What did you check? e.g. gift for her son Ryan."
        />
      </ReviewSection>
    </section>
  );
}
