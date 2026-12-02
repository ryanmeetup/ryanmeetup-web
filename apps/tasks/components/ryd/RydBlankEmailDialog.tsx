"use client";

import { useState } from "react";
import { Button, Heading, Modal } from "@ryanmeetup/ui";
import { FiEdit3, FiMail } from "react-icons/fi";
import { CopyButton } from "@/components/global";
import { rydBlankEmailGroups } from "@/lib/ryd/bulk-operations";
import { rydMailtoHref, rydNamedAddress } from "@/lib/ryd/emails";
import { normalizeEmail } from "@/lib/ryd/normalize";
import type { RydQueueOrder } from "@/lib/ryd/queue-types";

/**
 * A blank email to every selected buyer, whatever their order's status. It
 * only opens the reviewer's mail app; nothing is recorded as contacted.
 */
export function RydBlankEmailDialog({
  orders,
  onClose,
}: {
  orders: RydQueueOrder[];
  onClose: () => void;
}) {
  // Pin recipients to the selection the dialog opened with.
  const [groups] = useState(() => rydBlankEmailGroups(orders));
  // Who each address belongs to, for the list and for copying.
  const [named] = useState(() => {
    const names = new Map<string, string>();
    for (const order of orders) {
      const key = normalizeEmail(order.email);
      const name = [order.firstName, order.lastName].filter(Boolean).join(" ");
      if (name && !names.has(key)) names.set(key, name);
    }
    return (address: string) =>
      rydNamedAddress(names.get(normalizeEmail(address)) ?? "", address);
  });
  const [selectedCount] = useState(orders.length);
  const people = groups.reduce((total, group) => total + group.length, 0);
  const left = selectedCount - people;
  const single = groups.length === 1;

  /** Open email and Copy addresses for one batch of recipients. */
  function actionsFor(addresses: string[], closeOnOpen: boolean) {
    const mail =
      addresses.length === 1 ? { to: addresses } : { bcc: addresses };
    return {
      copy: (
        <CopyButton value={addresses.map(named).join(", ")} label="Addresses">
          Copy addresses
        </CopyButton>
      ),
      open: (
        <Button.Link
          href={rydMailtoHref(mail)}
          size="xs"
          leftIcon={<FiMail aria-hidden />}
          prefetch={false}
          newTab
          // Nothing is recorded, so once the mail app has it this is done.
          onClick={closeOnOpen ? onClose : undefined}
        >
          Open email
        </Button.Link>
      ),
    };
  }
  const only = single ? actionsFor(groups[0]!, true) : null;

  return (
    <Modal
      open
      setIsOpen={(open) => !open && onClose()}
      size={single ? "md" : "lg"}
      title={`Email ${people} ${people === 1 ? "buyer" : "buyers"}`}
      description={
        !groups.length
          ? undefined
          : [
              "Opens a blank email in your mail app with buyers in Bcc, so they can't see each other's addresses. Nothing is recorded here.",
              single
                ? ""
                : "Large selections are split so each email opens; send each one.",
              left > 0
                ? `${left} selected order${left === 1 ? " shares" : "s share"} an address with another or ${left === 1 ? "has" : "have"} no usable email.`
                : "",
            ]
              .filter(Boolean)
              .join(" ")
      }
      actions={
        // Primary on the right, and on top once stacked.
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" size="xs" onClick={onClose}>
            Cancel
          </Button>
          {only?.copy}
          {only?.open}
        </div>
      }
    >
      {!groups.length ? (
        <p className="text-sm text-black/70 dark:text-white/70">
          None of the selected orders has an email address that can be used.
        </p>
      ) : single ? (
        <RecipientList addresses={groups[0]!.map(named)} label="Recipients" />
      ) : (
        <ul className="space-y-4">
          {groups.map((addresses, index) => {
            const label = `Email ${index + 1} of ${groups.length}`;
            const { copy, open } = actionsFor(addresses, false);
            return (
              <li key={addresses[0]}>
                <section
                  aria-labelledby={`blank-email-${index}`}
                  className="space-y-3 rounded-2xl border border-black/10 p-4 dark:border-white/10"
                >
                  <Heading
                    size="h3"
                    variant="normal"
                    bold
                    id={`blank-email-${index}`}
                    className="text-lg tracking-normal"
                  >
                    {label}
                  </Heading>
                  <RecipientList
                    addresses={addresses.map(named)}
                    label={`Recipients of email ${index + 1}`}
                  />
                  <div className="flex flex-col gap-2 sm:flex-row [&>*]:flex-1">
                    {open}
                    {copy}
                  </div>
                </section>
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
}

/** Who the email goes to, scrolling within its rules once the list is long. */
function RecipientList({
  addresses,
  label,
}: {
  addresses: string[];
  label: string;
}) {
  return (
    <ul
      aria-label={label}
      tabIndex={0}
      className="max-h-56 divide-y divide-black/10 overflow-y-auto border-y border-black/10 text-sm focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none dark:divide-white/10 dark:border-white/10 dark:focus-visible:ring-white/40"
    >
      {addresses.map((address) => (
        <li key={address} className="py-2 break-all">
          {address}
        </li>
      ))}
    </ul>
  );
}

/** Opens a blank email to everyone selected, whatever their status. */
export function RydBlankEmailButton({
  selectedCount,
  disabled,
  onClick,
}: {
  selectedCount: number;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      size="sm"
      variant="secondary"
      className="w-full sm:w-auto"
      leftIcon={<FiEdit3 aria-hidden />}
      disabled={disabled || !selectedCount}
      title="A blank email to every selected buyer, whatever their status."
      onClick={onClick}
    >
      Blank email{selectedCount ? ` (${selectedCount})` : ""}
    </Button>
  );
}
