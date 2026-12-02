"use client";

import { useId, useState, type ReactNode } from "react";
import {
  FiCheck,
  FiChevronDown,
  FiExternalLink,
  FiGrid,
  FiEye,
  FiList,
  FiRotateCcw,
  FiTrash2,
} from "react-icons/fi";
import {
  AnimatedCollapse,
  Button,
  Checkbox,
  DropdownSelect,
  IconButton,
  type DropdownSelectOption,
  MetaLabel,
  SegmentedControl,
  type SegmentedControlOption,
} from "@ryanmeetup/ui";
import type { RydSubmission, RydSubmitter } from "@/lib/ryd/matching";
import type { RydQueue } from "@/lib/ryd/queue-types";
import { rydSubmissionFileIds } from "@/lib/ryd/submission-view";
import { RydEmailLink } from "./RydEmailLink";
import { RydResponseCards, RydSubmissionDetails } from "./RydSubmissionDetails";
import { isRydContactEmail } from "@/lib/ryd/normalize";
import { RydContactedChip } from "./RydStatusChip";
import {
  EvidenceTile,
  noteText,
  PLATFORM_ICONS,
  RydCardFooter,
  RydSubmissionCard,
} from "./RydSubmissionCard";
import { tableHeadClassName } from "@/components/global";

export type RydUnmatchedLayout = "cards" | "table";

const LAYOUTS: SegmentedControlOption<RydUnmatchedLayout>[] = [
  { value: "cards", label: "Cards", icon: <FiGrid aria-hidden /> },
  { value: "table", label: "Table", icon: <FiList aria-hidden /> },
];

/** Thumbnails a table row shows before it summarizes the rest. */
const ROW_TILES = 4;

export function RydUnmatchedLayoutToggle({
  layout,
  onChange,
}: {
  layout: RydUnmatchedLayout;
  onChange: (layout: RydUnmatchedLayout) => void;
}) {
  return (
    <SegmentedControl
      aria-label="Layout"
      options={LAYOUTS}
      value={layout}
      onChange={onChange}
      // Full width on phones, like the buttons stacked above it.
      fill
      className="shrink-0 sm:inline-grid sm:w-auto sm:self-start"
    />
  );
}

/**
 * Form answers no order has claimed, newest first: as a masonry of full
 * cards for reading the evidence, or a table for working down the list.
 */
export function RydUnmatchedView({
  submitters,
  dismissed,
  contacts,
  layout,
  orderOptions,
  linking,
  busy,
  contacting,
  onLink,
  onRemove,
  onRestore,
  onMarkContacted,
  selection,
  footer,
}: {
  /** Already sorted and paginated as whole people. */
  submitters: RydSubmitter[];
  footer?: ReactNode;
  dismissed: RydSubmission[];
  contacts: RydQueue["contacts"];
  layout: RydUnmatchedLayout;
  orderOptions: DropdownSelectOption[];
  linking: string | null;
  /** A response being removed or restored; every control waits on it. */
  busy: string | null;
  /** Contact is being recorded; every contact control waits on it. */
  contacting: boolean;
  onLink: (submitter: RydSubmitter, orderId: string) => void;
  onRemove: (submission: RydSubmission) => void;
  onRestore: (submission: RydSubmission) => void;
  onMarkContacted: (email: string) => void;
  /** Stable submitter keys ticked for the bulk actions above the list. */
  selection: {
    selected: ReadonlySet<string>;
    onToggle: (key: string) => void;
    disabled?: boolean;
    selectAll: ReactNode;
  };
}) {
  const [detailsKey, setDetailsKey] = useState<string | null>(null);
  const details = submitters.find((submitter) => submitter.key === detailsKey);
  const results =
    layout === "cards" ? (
      <UnmatchedCards
        submitters={submitters}
        contacts={contacts}
        linkControl={linkControl}
        removeControl={removeControl}
        contactControl={contactControl}
        selectControl={selectControl}
        detailControl={detailControl}
      />
    ) : (
      <UnmatchedTable
        selectAll={selection.selectAll}
        submitters={submitters}
        contacts={contacts}
        linkControl={linkControl}
        removeControl={removeControl}
        contactControl={contactControl}
        selectControl={selectControl}
        detailControl={detailControl}
      />
    );
  return (
    <div className="space-y-6">
      {layout === "cards" && submitters.length > 0 && (
        <label className="flex items-center gap-3 text-sm font-semibold">
          {selection.selectAll}
          Select all
        </label>
      )}
      {submitters.length > 0 && (
        <div inert={selection.disabled || undefined}>{results}</div>
      )}
      {footer}
      {details && (
        <RydSubmissionDetails
          submitter={details}
          onClose={() => setDetailsKey(null)}
        />
      )}
      {dismissed.length > 0 && (
        <RemovedResponses
          dismissed={dismissed}
          busy={busy}
          onRestore={onRestore}
        />
      )}
    </div>
  );

  function detailControl(
    submitter: RydSubmitter,
    remainingFiles?: number,
    iconOnly = false,
  ) {
    const name =
      submitter.submissions.find((s) => s.legalName)?.legalName ||
      submitter.email ||
      "unnamed submitter";
    if (iconOnly)
      return (
        <IconButton
          label={`View responses from ${name}`}
          tooltip="View responses"
          variant="subtle"
          size="sm"
          disabled={selection.disabled}
          onClick={() => setDetailsKey(submitter.key)}
        >
          <FiEye aria-hidden />
        </IconButton>
      );
    return (
      <Button
        type="button"
        size="xs"
        variant="ghost"
        leftIcon={
          remainingFiles === undefined ? <FiEye aria-hidden /> : undefined
        }
        aria-label={
          remainingFiles === undefined
            ? `View responses from ${name}`
            : `View all uploaded files from ${name}`
        }
        disabled={selection.disabled}
        onClick={() => setDetailsKey(submitter.key)}
      >
        {remainingFiles === undefined
          ? "View responses"
          : `+${remainingFiles} more`}
      </Button>
    );
  }

  function removeControl(submission: RydSubmission) {
    return (
      <IconButton
        label={`Remove the response sent ${submission.submittedAt || "without a date"}`}
        variant="danger"
        size="sm"
        disabled={
          selection.disabled || busy !== null || linking !== null || contacting
        }
        onClick={() => onRemove(submission)}
      >
        <FiTrash2 aria-hidden />
      </IconButton>
    );
  }

  function linkControl(submitter: RydSubmitter) {
    return (
      <DropdownSelect
        variant="compact"
        label="Link to order"
        options={orderOptions}
        value=""
        onChange={(orderId) => onLink(submitter, orderId)}
        searchPlaceholder="Search by name, email, or order number..."
        menuWidth="wide"
        disabled={
          selection.disabled ||
          linking !== null ||
          busy !== null ||
          contacting ||
          !orderOptions.length
        }
      />
    );
  }

  function selectControl(submitter: RydSubmitter) {
    const name =
      submitter.submissions.find((s) => s.legalName)?.legalName ||
      submitter.email;
    return (
      <Checkbox
        className="align-middle"
        aria-label={`Select ${name}`}
        checked={selection.selected.has(submitter.key)}
        disabled={selection.disabled || !isRydContactEmail(submitter.email)}
        onChange={() => selection.onToggle(submitter.key)}
      />
    );
  }

  function contactControl(submitter: RydSubmitter, iconOnly = false) {
    const disabled =
      selection.disabled ||
      linking !== null ||
      busy !== null ||
      contacting ||
      !isRydContactEmail(submitter.email);
    if (iconOnly)
      return (
        <IconButton
          label={`Mark ${submitter.email} as contacted`}
          tooltip="Mark contacted"
          variant="subtle"
          size="sm"
          disabled={disabled}
          onClick={() => onMarkContacted(submitter.email)}
        >
          <FiCheck aria-hidden />
        </IconButton>
      );
    return (
      <Button
        type="button"
        size="xs"
        variant="secondary"
        leftIcon={<FiCheck aria-hidden />}
        aria-label={`Mark ${submitter.email} as contacted`}
        loadingText="Marking..."
        disabled={disabled}
        onClick={() => onMarkContacted(submitter.email)}
      >
        Mark contacted
      </Button>
    );
  }
}

type Controls = {
  submitters: RydSubmitter[];
  contacts: RydQueue["contacts"];
  linkControl: (submitter: RydSubmitter) => ReactNode;
  removeControl: (submission: RydSubmission) => ReactNode;
  contactControl: (submitter: RydSubmitter, iconOnly?: boolean) => ReactNode;
  selectControl: (submitter: RydSubmitter) => ReactNode;
  detailControl: (
    submitter: RydSubmitter,
    remainingFiles?: number,
    iconOnly?: boolean,
  ) => ReactNode;
};

/**
 * One block per person. Several responses from one email are one person
 * answering twice, so they share a frame and a single link control, and each
 * can be removed on its own.
 */
function UnmatchedCards({
  submitters,
  contacts,
  linkControl,
  removeControl,
  contactControl,
  selectControl,
  detailControl,
}: Controls) {
  return (
    <div className="columns-1 gap-4 xl:columns-2 2xl:columns-3">
      {submitters.map((submitter) =>
        submitter.submissions.length === 1 ? (
          <div key={submitter.key} className="mb-4 break-inside-avoid">
            <RydSubmissionCard
              submission={submitter.submissions[0]}
              badge={<RydContactedChip contact={contacts[submitter.email]} />}
              action={selectControl(submitter)}
              footer={
                <>
                  {linkControl(submitter)}
                  {contactControl(submitter)}
                  {detailControl(submitter)}
                  <span className="ml-auto">
                    {removeControl(submitter.submissions[0])}
                  </span>
                </>
              }
            />
          </div>
        ) : (
          <section
            key={submitter.key}
            aria-label={`${submitter.submissions.length} responses from ${submitter.email}`}
            className="mb-4 break-inside-avoid space-y-3 rounded-2xl border border-dashed border-black/15 p-3 dark:border-white/15"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex flex-wrap items-center gap-2">
                <MetaLabel>
                  {submitter.submissions.length} responses, same email
                </MetaLabel>
                <RydContactedChip contact={contacts[submitter.email]} />
              </div>
              {selectControl(submitter)}
            </div>
            <RydResponseCards
              submissions={submitter.submissions}
              footer={(submission) => (
                <span className="ml-auto">{removeControl(submission)}</span>
              )}
            />
            <RydCardFooter>
              {linkControl(submitter)}
              {contactControl(submitter)}
              {detailControl(submitter)}
            </RydCardFooter>
          </section>
        ),
      )}
    </div>
  );
}

function UnmatchedTable({
  selectAll,
  submitters,
  contacts,
  linkControl,
  removeControl,
  contactControl,
  selectControl,
  detailControl,
}: Controls & { selectAll: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-black/10 dark:border-white/10">
      <div
        className="overflow-x-auto focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none focus-visible:ring-inset dark:focus-visible:ring-white/40"
        role="region"
        aria-label="Unmatched submission table"
        tabIndex={0}
      >
        <table className="w-full min-w-[920px] table-fixed text-left text-sm">
          <caption className="sr-only">Unmatched submissions</caption>
          <colgroup>
            <col className="w-10" />
            <col className="w-[16%]" />
            <col className="w-[16%]" />
            <col />
            <col />
            <col className="w-64" />
          </colgroup>
          <thead className={tableHeadClassName}>
            <tr>
              <th className="py-3 pl-4">{selectAll}</th>
              <th className="px-4 py-3 font-semibold">Ryan</th>
              <th className="px-3 py-3 font-semibold">Sent</th>
              <th className="px-3 py-3 font-semibold">Evidence</th>
              <th className="px-3 py-3 font-semibold">Links and notes</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10 dark:divide-white/10">
            {submitters.map((submitter) => {
              const { submissions } = submitter;
              const name =
                submissions.find((s) => s.legalName)?.legalName ||
                "No name given";
              const fileIds = rydSubmissionFileIds(submissions);
              // A second response often repeats the first one's links.
              const links = [
                ...new Map(
                  submissions
                    .flatMap((s) => s.socialLinks)
                    .map((link) => [link.url, link]),
                ).values(),
              ];
              const notes = submissions
                .map((s) => noteText(s.socialText))
                .filter((note): note is string => Boolean(note));
              return (
                <tr
                  key={submitter.key}
                  className="align-top transition hover:bg-black/[0.025] dark:hover:bg-white/[0.025]"
                >
                  <td className="py-2.5 pl-4">{selectControl(submitter)}</td>
                  <td className="px-4 py-2.5">
                    <span className="block truncate font-semibold" title={name}>
                      {name}
                    </span>
                    <RydEmailLink
                      email={submitter.email}
                      className="block truncate text-xs text-black/70 dark:text-white/70"
                    />
                    {contacts[submitter.email] && (
                      <span className="mt-1 block">
                        <RydContactedChip contact={contacts[submitter.email]} />
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-1.5 text-xs text-black/70 dark:text-white/70">
                    <ul
                      aria-label={`${submissions.length} response${submissions.length === 1 ? "" : "s"}`}
                    >
                      {submissions.map((submission) => (
                        <li
                          key={submission.key}
                          className="flex items-center justify-between gap-1"
                        >
                          <span className="truncate">
                            {submission.submittedAt || "No date"}
                          </span>
                          {removeControl(submission)}
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td className="px-3 py-2.5">
                    {fileIds.length ? (
                      <div className="space-y-1.5">
                        <div className="grid grid-cols-4 gap-1.5">
                          {fileIds.slice(0, ROW_TILES).map((fileId, index) => (
                            <div key={fileId} className="min-w-0">
                              <EvidenceTile fileId={fileId} index={index} />
                            </div>
                          ))}
                        </div>
                        {fileIds.length > ROW_TILES && (
                          <div>
                            {detailControl(
                              submitter,
                              fileIds.length - ROW_TILES,
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-black/70 dark:text-white/70">
                        No files
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    {links.length > 0 && (
                      <ul
                        className="flex flex-wrap gap-1.5"
                        aria-label="Social links"
                      >
                        {links.map((link) => (
                          <li key={link.url}>
                            <a
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={link.url}
                              className="inline-flex max-w-full items-center gap-1 rounded-full border border-black/10 px-2 py-0.5 text-xs font-semibold text-black/80 transition hover:border-black/30 focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none dark:border-white/10 dark:text-white/80 dark:hover:border-white/30 dark:focus-visible:ring-white/40"
                            >
                              {PLATFORM_ICONS[link.platform]}
                              <span className="truncate">{link.label}</span>
                              <FiExternalLink
                                aria-hidden
                                className="shrink-0 opacity-60"
                              />
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                    {notes.length > 0 && (
                      <p
                        className={`line-clamp-2 text-xs text-black/70 dark:text-white/70 ${links.length ? "mt-1.5" : ""}`}
                        title={notes.join("\n\n")}
                      >
                        {notes.join(" · ")}
                      </p>
                    )}
                    {!links.length && !notes.length && (
                      <span className="text-xs text-black/70 dark:text-white/70">
                        None
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center justify-end gap-2 whitespace-nowrap">
                      {linkControl(submitter)}
                      {contactControl(submitter, true)}
                      {detailControl(submitter, undefined, true)}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Responses set aside, tucked away but a click from coming back. */
function RemovedResponses({
  dismissed,
  busy,
  onRestore,
}: {
  dismissed: RydSubmission[];
  busy: string | null;
  onRestore: (submission: RydSubmission) => void;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <div className="border-t border-black/10 pt-4 dark:border-white/10">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
        className="inline-flex items-center gap-2 rounded text-xs font-semibold tracking-caps-tight text-black/70 uppercase transition hover:text-black focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none dark:text-white/70 dark:hover:text-white dark:focus-visible:ring-white/40"
      >
        <FiChevronDown
          aria-hidden
          className={`h-3.5 w-3.5 transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
        />
        Removed responses {dismissed.length}
      </button>
      <AnimatedCollapse id={panelId} open={open}>
        <ul className="mt-3 divide-y divide-black/10 rounded-2xl border border-black/10 dark:divide-white/10 dark:border-white/10">
          {dismissed.map((submission) => (
            <li
              key={submission.key}
              className="flex flex-col gap-2 px-4 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate font-semibold">
                  {submission.legalName || "No name given"}
                </p>
                <p className="truncate text-xs text-black/70 dark:text-white/70">
                  {submission.email} · {submission.submittedAt || "No date"} ·{" "}
                  {submission.fileIds.length} file
                  {submission.fileIds.length === 1 ? "" : "s"}
                </p>
              </div>
              <Button
                type="button"
                size="xs"
                variant="secondary"
                leftIcon={<FiRotateCcw aria-hidden />}
                disabled={busy !== null}
                loading={busy === submission.key}
                aria-label={`Restore the response from ${submission.legalName || submission.email} sent ${submission.submittedAt || "without a date"}`}
                tabIndex={open ? undefined : -1}
                onClick={() => onRestore(submission)}
              >
                Restore
              </Button>
            </li>
          ))}
        </ul>
      </AnimatedCollapse>
    </div>
  );
}
