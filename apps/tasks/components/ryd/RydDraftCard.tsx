"use client";

import type { ReactNode } from "react";
import { Button, Heading } from "@ryanmeetup/ui";
import { FiMail } from "react-icons/fi";
import { CopyButton } from "@/components/global";
import { rydMailtoHref, type RydDraft } from "@/lib/ryd/emails";

/**
 * One email to send from the reviewer's own mail app: a heading, the draft,
 * and one row of actions led by Open draft. Copying is the fallback when no
 * mail app takes the link, or a long Bcc list outgrows what one accepts.
 */
export function RydDraftCard({
  id,
  title,
  mail,
  draft,
  disabled,
  lead,
  copyAddresses = true,
  children,
  footer,
}: {
  /** Unique within the dialog; names the section after its heading. */
  id: string;
  title: string;
  mail: { to?: string[]; bcc?: string[] };
  draft: RydDraft;
  disabled?: boolean;
  /** An action before Open draft, such as downloading an attachment. */
  lead?: ReactNode;
  /** Off when the heading already names a single recipient. */
  copyAddresses?: boolean;
  /** Shown under the heading, such as who the draft is addressed to. */
  children?: ReactNode;
  /** Shown under the actions, such as a per-draft confirm. */
  footer?: ReactNode;
}) {
  const recipients = [...(mail.to ?? []), ...(mail.bcc ?? [])];
  return (
    <section
      aria-labelledby={`${id}-title`}
      className="space-y-3 rounded-2xl border border-black/10 p-4 dark:border-white/10"
    >
      <Heading
        size="h3"
        variant="normal"
        bold
        id={`${id}-title`}
        className="text-lg tracking-normal"
      >
        {title}
      </Heading>
      {children}
      <div className="rounded-xl border border-black/10 bg-black/[0.02] p-3 text-sm dark:border-white/10 dark:bg-white/[0.03]">
        <p className="font-semibold">{draft.subject}</p>
        <p className="mt-2 break-words whitespace-pre-line text-black/70 dark:text-white/70">
          {draft.body}
        </p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row [&>*]:flex-1">
        {lead}
        <Button.Link
          href={rydMailtoHref({ ...mail, ...draft })}
          size="xs"
          leftIcon={<FiMail aria-hidden />}
          prefetch={false}
          newTab
          disabled={disabled}
        >
          Open draft
        </Button.Link>
        {copyAddresses && recipients.length > 0 && (
          <CopyButton value={recipients.join(", ")} label="Addresses">
            Copy addresses
          </CopyButton>
        )}
        <CopyButton
          value={`Subject: ${draft.subject}\n\n${draft.body}`}
          label="Email"
        >
          Copy email
        </CopyButton>
      </div>
      {footer}
    </section>
  );
}
