"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  Checkbox,
  DropdownSelect,
  ErrorCallout,
  FileDropField,
  MetaLabel,
  Modal,
  ModalActions,
  Text,
  toast,
  type DropdownSelectOption,
} from "@ryanmeetup/ui";
import { FiCheck, FiTruck, FiUpload } from "react-icons/fi";
import { mutate } from "@/lib/mutation-client";
import { errorMessage } from "@/lib/presentation";
import { decodeCsvBytes } from "@/lib/ryd/csv";
import { RYD_FULFILLMENT_LABELS } from "@/lib/ryd/fulfillment-view";
import {
  RYD_CARRIER_LABELS,
  type RydTracking,
  type RydTrackingEntry,
} from "@/lib/ryd/tracking";
import {
  matchRydTracking,
  parseRydTrackingCsv,
  RYD_TRACKING_LIMIT,
  type RydShippedOrder,
  type RydTrackingLabel,
  type RydTrackingMatch,
  type RydTrackingSkip,
} from "@/lib/ryd/tracking-import";
import { RydTrackingLink } from "./RydTrackingLink";

const FORM = "ryd-tracking-form";

type Review = {
  matches: RydTrackingMatch[];
  skipped: RydTrackingSkip[];
  orders: Map<string, RydShippedOrder>;
  options: DropdownSelectOption[];
};

const sameTracking = (a: RydTracking | null, b: RydTracking) =>
  a?.carrier === b.carrier &&
  a.number === b.number &&
  a.service === b.service &&
  a.shippedOn === b.shippedOn;

function trackingText(tracking: RydTracking) {
  return `${RYD_CARRIER_LABELS[tracking.carrier]} ${tracking.number}`;
}

function orderOption(order: RydShippedOrder): DropdownSelectOption {
  return {
    value: order.orderId,
    label: `${order.name || "No name"} · Order ${order.orderId}`,
    details: [
      ...(order.cardName ? [{ text: `Card: ${order.cardName}` }] : []),
      ...(order.location ? [{ text: order.location }] : []),
      { text: RYD_FULFILLMENT_LABELS[order.stage] },
      ...(order.tracking
        ? [{ text: `Has ${trackingText(order.tracking)}` }]
        : []),
    ],
  };
}

/**
 * Where each label starts: a confident match to an order without tracking is
 * in; replacing an order's other number, or choosing between orders, waits for
 * a person.
 */
function initialChoices(review: Review) {
  return Object.fromEntries(
    review.matches.map((match) => {
      const order = match.orderId ? review.orders.get(match.orderId) : null;
      return [match.label.row, order && !order.tracking ? order.orderId : ""];
    }),
  );
}

function LabelSummary({ label }: { label: RydTrackingLabel }) {
  const place = [label.city, label.state].filter(Boolean).join(", ");
  return (
    <div className="min-w-0">
      <p className="text-sm font-medium break-words">
        {label.recipient || `Row ${label.row}`}
      </p>
      <p className="text-sm text-black/70 dark:text-white/70">
        {[place, `Row ${label.row}`].filter(Boolean).join(" · ")}
      </p>
      <RydTrackingLink tracking={label.tracking} className="text-xs" />
    </div>
  );
}

function Group({
  title,
  count,
  description,
  children,
}: {
  title: string;
  count: number;
  description?: string;
  children: ReactNode;
}) {
  if (!count) return null;
  return (
    <section className="space-y-2 border-t border-black/10 pt-4 dark:border-white/10">
      <MetaLabel as="h3">
        {title} ({count})
      </MetaLabel>
      {description && <Text className="text-sm">{description}</Text>}
      <ul className="divide-y divide-black/10 dark:divide-white/10">
        {children}
      </ul>
    </section>
  );
}

export function RydTrackingDialog({
  onClose,
  onChanged,
}: {
  onClose: () => void;
  onChanged: () => Promise<void>;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [review, setReview] = useState<Review | null>(null);
  const [choices, setChoices] = useState<Record<number, string>>({});
  const [pending, setPending] = useState<"read" | "save" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const groups = useMemo(() => {
    const empty = {
      ready: [] as RydTrackingMatch[],
      replaces: [] as RydTrackingMatch[],
      choose: [] as RydTrackingMatch[],
      missing: [] as RydTrackingMatch[],
      saved: [] as RydTrackingMatch[],
    };
    if (!review) return empty;
    for (const match of review.matches) {
      const order = match.orderId ? review.orders.get(match.orderId) : null;
      if (match.kind === "ambiguous") empty.choose.push(match);
      else if (match.kind === "unmatched") empty.missing.push(match);
      else if (order && sameTracking(order.tracking, match.label.tracking))
        empty.saved.push(match);
      else if (order?.tracking) empty.replaces.push(match);
      else empty.ready.push(match);
    }
    return empty;
  }, [review]);

  const entries: RydTrackingEntry[] = useMemo(() => {
    if (!review) return [];
    return review.matches.flatMap((match) => {
      const orderId = choices[match.label.row];
      const order = orderId ? review.orders.get(orderId) : null;
      if (!order || sameTracking(order.tracking, match.label.tracking))
        return [];
      return [{ orderId, ...match.label.tracking }];
    });
  }, [review, choices]);
  const repeated = entries.find(
    (entry, index) =>
      entries.findIndex((other) => other.orderId === entry.orderId) !== index,
  );

  async function read() {
    if (!file) return;
    setPending("read");
    setError(null);
    try {
      const parsed = parseRydTrackingCsv(
        decodeCsvBytes(await file.arrayBuffer()),
      );
      if (!parsed.ok) return setError(parsed.error);
      if (!parsed.labels.length && !parsed.skipped.length)
        return setError("That file has no labels in it.");
      const { orders } = await mutate<{ orders: RydShippedOrder[] }>(
        "/api/ryd/tracking",
        { method: "GET", cache: "no-store" },
      );
      const next: Review = {
        matches: matchRydTracking(parsed.labels, orders),
        skipped: parsed.skipped,
        orders: new Map(orders.map((order) => [order.orderId, order])),
        options: orders.map(orderOption),
      };
      setReview(next);
      setChoices(initialChoices(next));
    } catch (failure) {
      setError(errorMessage(failure, "That file couldn't be read."));
    } finally {
      setPending(null);
    }
  }

  async function save() {
    if (!entries.length || repeated) return;
    setPending("save");
    setError(null);
    try {
      const result = await mutate<{ savedCount: number }>("/api/ryd/tracking", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ entries }),
      });
      toast.success(
        `Saved tracking for ${result.savedCount} order${result.savedCount === 1 ? "" : "s"}.`,
      );
      try {
        await onChanged();
      } catch {
        toast.error(
          "The tracking saved, but the queue could not reload. Refresh the page to see it.",
        );
      }
      onClose();
    } catch (failure) {
      setError(errorMessage(failure, "The tracking couldn't be saved."));
    } finally {
      setPending(null);
    }
  }

  const choose = (row: number, orderId: string) =>
    setChoices((current) => ({ ...current, [row]: orderId }));

  const chooser = (
    match: RydTrackingMatch,
    options: DropdownSelectOption[],
  ) => (
    <li
      key={match.label.row}
      className="grid gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] sm:items-start"
    >
      <LabelSummary label={match.label} />
      <div className="min-w-0 space-y-1">
        <DropdownSelect
          variant="field"
          label="Order"
          value={choices[match.label.row] ?? ""}
          onChange={(value) => choose(match.label.row, value)}
          options={[{ value: "", label: "Skip this label" }, ...options]}
          searchPlaceholder="Search by name, card name, order number, or location..."
          disabled={pending !== null}
        />
        <Text className="text-sm">{match.reason}.</Text>
      </div>
    </li>
  );

  const toggle = (match: RydTrackingMatch, label: ReactNode) => {
    const orderId = match.orderId ?? "";
    const order = review?.orders.get(orderId);
    return (
      <li
        key={match.label.row}
        className="grid gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] sm:items-start"
      >
        <LabelSummary label={match.label} />
        <label className="flex min-w-0 items-start gap-3 text-sm">
          <Checkbox
            className="mt-0.5"
            checked={choices[match.label.row] === orderId}
            disabled={pending !== null}
            onChange={(event) =>
              choose(match.label.row, event.target.checked ? orderId : "")
            }
          />
          <span className="min-w-0">
            <span className="block break-words">
              {order?.name || "No name"} · Order {orderId}
            </span>
            <span className="block text-black/70 dark:text-white/70">
              {label}
            </span>
          </span>
        </label>
      </li>
    );
  };

  const skippedRows = review?.skipped ?? [];

  return (
    <Modal
      open
      size={review ? "lg" : "md"}
      setIsOpen={(open) => !open && pending !== "save" && onClose()}
      title="Upload tracking"
      description={
        review
          ? "Check each label's order, then save. Nothing is saved until you do, and no one is emailed."
          : "The label export from the shipping tool, with a Recipient and a Tracking Number column. Each label is matched to a shipped order by the buyer's or card's name, with the card's location settling repeated names."
      }
      closable={pending !== "save"}
      formId={FORM}
      onSubmit={(event) => {
        event.preventDefault();
        void (review ? save() : read());
      }}
      actions={
        <ModalActions
          confirmForm={FORM}
          confirmLabel={
            review ? `Save tracking (${entries.length})` : "Match labels"
          }
          confirmIcon={
            review ? <FiCheck aria-hidden /> : <FiUpload aria-hidden />
          }
          confirmDisabled={
            review ? !entries.length || Boolean(repeated) : !file
          }
          confirmTooltip={
            repeated
              ? `Two labels are set to order ${repeated.orderId}. Skip one.`
              : review && !entries.length
                ? "Choose at least one label to save."
                : undefined
          }
          cancelLabel={review ? "Back" : "Cancel"}
          onCancel={() => (review ? setReview(null) : onClose())}
          pending={pending !== null}
          pendingLabel={pending === "save" ? "Saving..." : "Matching..."}
        />
      }
    >
      <div className="space-y-4">
        {review ? (
          <>
            <p className="flex items-start gap-2 text-sm">
              <FiTruck aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {review.matches.length} label
                {review.matches.length === 1 ? "" : "s"}: {groups.ready.length}{" "}
                matched
                {groups.choose.length + groups.missing.length
                  ? `, ${groups.choose.length + groups.missing.length} to choose`
                  : ""}
                {groups.replaces.length
                  ? `, ${groups.replaces.length} would replace tracking`
                  : ""}
                {groups.saved.length
                  ? `, ${groups.saved.length} already saved`
                  : ""}
                .
                {skippedRows.length
                  ? ` ${skippedRows.length} row${skippedRows.length === 1 ? " has" : "s have"} no label.`
                  : ""}
              </span>
            </p>
            <Group
              title="Choose an order"
              count={groups.choose.length}
              description="Several shipped orders could be this label's. Pick one, or skip it."
            >
              {groups.choose.map((match) =>
                chooser(
                  match,
                  match.candidates.flatMap((id) => {
                    const order = review.orders.get(id);
                    return order ? [orderOption(order)] : [];
                  }),
                ),
              )}
            </Group>
            <Group
              title="Not found"
              count={groups.missing.length}
              description="No shipped order has this name. Pick the order it belongs to, or skip it."
            >
              {groups.missing.map((match) => chooser(match, review.options))}
            </Group>
            <Group
              title="Replaces tracking"
              count={groups.replaces.length}
              description="These orders already have a different tracking number. Tick a label to replace it."
            >
              {groups.replaces.map((match) => {
                const current = review.orders.get(
                  match.orderId ?? "",
                )?.tracking;
                return toggle(
                  match,
                  current ? `Replaces ${trackingText(current)}` : match.reason,
                );
              })}
            </Group>
            <Group title="Matched" count={groups.ready.length}>
              {groups.ready.map((match) => toggle(match, match.reason))}
            </Group>
            <Group
              title="Already saved"
              count={groups.saved.length}
              description="These orders already have this exact label."
            >
              {groups.saved.map((match) => (
                <li key={match.label.row} className="py-3">
                  <LabelSummary label={match.label} />
                </li>
              ))}
            </Group>
            <Group
              title="Rows without a label"
              count={skippedRows.length}
              description="Nothing can be saved from these rows."
            >
              {skippedRows.map((skip) => (
                <li key={skip.row} className="py-3 text-sm">
                  <span className="font-medium">
                    {skip.recipient || `Row ${skip.row}`}
                  </span>
                  <span className="text-black/70 dark:text-white/70">
                    {" "}
                    · Row {skip.row} · {skip.reason}
                  </span>
                </li>
              ))}
            </Group>
          </>
        ) : (
          <FileDropField
            label="Label CSV"
            name="file"
            accept=".csv,text/csv"
            required
            disabled={pending !== null}
            file={file}
            hint={`CSV of up to ${RYD_TRACKING_LIMIT} labels`}
            rejectMessage="That isn't a CSV. Drop the shipping tool's label export."
            onFileChange={(next) => {
              setFile(next);
              setError(null);
            }}
          />
        )}
        <ErrorCallout>{error}</ErrorCallout>
      </div>
    </Modal>
  );
}
