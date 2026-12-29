"use client";

import { useRef, useState, type DragEvent } from "react";
import Image from "next/image";
import {
  AnimatedCollapse,
  Button,
  ConfirmationDialog,
  DisclosureCard,
  IconButton,
  MetaLabel,
  Tooltip,
  SkeletonBar,
} from "@ryanmeetup/ui";
import {
  FiExternalLink,
  FiFile,
  FiLink,
  FiPaperclip,
  FiTrash2,
  FiUploadCloud,
} from "react-icons/fi";
import { CountBadge, ShowMoreToggle } from "@/components/global";
import { formatFileSize, formatMimeSubtype } from "@/lib/presentation";
import {
  attachmentFileUrl,
  attachmentThumbnailUrl,
} from "@/lib/resources/attachment-file-url";
import {
  isImageAttachment,
  isLinkAttachment,
} from "@/lib/tasks/task-attachments";
import type { TaskAttachment } from "@/lib/tasks/task-types";
import { LinkPreviewThumbnail } from "@/components/global/LinkPreviewThumbnail";
import { TaskLinkFields } from "./TaskLinkFields";
import {
  TaskAttachmentPreview,
  type PreviewComments,
} from "./TaskAttachmentPreview";

/** How many attachments show before the rest fold behind "Show all". */
const VISIBLE_ATTACHMENTS = 5;

const ACCEPTED_FILES = ".pdf,.txt,image/jpeg,image/png,image/webp";

/** Mirrors an attachment's thumbnail, name, and details while they load. */
function TaskAttachmentSkeletons() {
  return ["w-1/2", "w-2/5"].map((width) => (
    <div
      key={width}
      aria-hidden="true"
      data-task-attachment-skeleton=""
      className="flex items-center gap-3 rounded-xl border border-black/10 p-2 dark:border-white/10"
    >
      <SkeletonBar className="h-12 w-12 shrink-0" />
      <div className="min-w-0 flex-1 space-y-2">
        <SkeletonBar className={`h-4 ${width}`} />
        <SkeletonBar className="h-3 w-20" />
      </div>
    </div>
  ));
}

export function TaskAttachmentsPanel({
  addingUrl,
  attachmentUrl,
  attachmentTitle,
  attachments: loadedAttachments,
  comments,
  loading,
  onAddUrl,
  onAttachmentUrlChange,
  onAttachmentTitleChange,
  onRemove,
  onUploadFiles,
  previewAttachment,
  setPreviewAttachment,
  taskId,
  uploadingFiles,
}: {
  addingUrl: boolean;
  attachmentUrl: string;
  attachmentTitle: string;
  attachments: TaskAttachment[];
  comments: PreviewComments;
  /** The task's attachments are being fetched, so any held here may be stale. */
  loading: boolean;
  onAddUrl: () => void;
  onAttachmentUrlChange: (value: string) => void;
  onAttachmentTitleChange: (value: string) => void;
  onRemove: (item: TaskAttachment) => void;
  onUploadFiles: (files: File[]) => void;
  previewAttachment: TaskAttachment | null;
  setPreviewAttachment: (item: TaskAttachment | null) => void;
  taskId: string;
  uploadingFiles: boolean;
}) {
  const [draggingFiles, setDraggingFiles] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [linkFieldsOpen, setLinkFieldsOpen] = useState(false);
  const [pendingRemove, setPendingRemove] = useState<TaskAttachment | null>(
    null,
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const attachments = loading ? [] : loadedAttachments;
  const hasAttachments = attachments.length > 0;
  // Folding a single attachment would only swap its row for the toggle's.
  const foldable = attachments.length > VISIBLE_ATTACHMENTS + 1;
  const visible =
    expanded || !foldable
      ? attachments
      : attachments.slice(0, VISIBLE_ATTACHMENTS);
  const listId = `task-${taskId}-attachments`;
  const linkFieldsId = `task-${taskId}-attachment-link-fields`;

  // The whole panel takes a drop, so the full drop zone only needs to show
  // while nothing is attached yet.
  const dropHandlers = {
    onDragEnter: (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      if (event.dataTransfer.types.includes("Files")) setDraggingFiles(true);
    },
    onDragOver: (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
    },
    onDragLeave: (event: DragEvent<HTMLDivElement>) => {
      const nextTarget = event.relatedTarget;
      if (
        !(nextTarget instanceof Node) ||
        !event.currentTarget.contains(nextTarget)
      )
        setDraggingFiles(false);
    },
    onDrop: (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      setDraggingFiles(false);
      onUploadFiles(Array.from(event.dataTransfer.files));
    },
  };

  const fileInput = (
    <input
      ref={fileInputRef}
      aria-label="Upload task attachments"
      type="file"
      multiple
      accept={ACCEPTED_FILES}
      className="sr-only"
      onChange={(event) => {
        onUploadFiles(Array.from(event.target.files ?? []));
        event.target.value = "";
      }}
    />
  );

  const linkFields = (
    <TaskLinkFields
      namePrefix={`task-${taskId}-attachment`}
      url={attachmentUrl}
      title={attachmentTitle}
      adding={addingUrl}
      onUrlChange={onAttachmentUrlChange}
      onTitleChange={onAttachmentTitleChange}
      onAdd={() => {
        // Someone adding links tends to add several; the fields stay open
        // rather than folding away under the first one.
        setLinkFieldsOpen(true);
        onAddUrl();
      }}
    />
  );

  return (
    <DisclosureCard
      defaultOpen
      className="border-t border-black/10 pt-5 dark:border-white/10"
      buttonClassName="flex w-full items-center justify-between gap-3 rounded-lg py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-black/25 dark:focus-visible:ring-white/30"
      panelClassName="pt-3"
      iconClassName="h-3.5 w-3.5"
      summary={
        <MetaLabel as="span" className="flex items-center gap-2">
          <FiPaperclip aria-hidden /> Attachments
          {!loading && <CountBadge>{attachments.length}</CountBadge>}
        </MetaLabel>
      }
    >
      <div
        {...dropHandlers}
        className={`-m-1.5 space-y-3 rounded-xl p-1.5 transition duration-200 ease-in-out ${
          draggingFiles && hasAttachments
            ? "bg-black/5 ring-2 ring-black/20 dark:bg-white/10 dark:ring-white/25"
            : ""
        }`}
      >
        {loading && (
          <>
            <span className="sr-only" role="status">
              Loading attachments
            </span>
            <TaskAttachmentSkeletons />
          </>
        )}
        {hasAttachments && (
          <ul id={listId} aria-label="Attachments" className="space-y-2">
            {visible.map((item) => {
              const href = attachmentFileUrl("task", item);
              return (
                <li
                  key={item.id}
                  className="flex items-center gap-3 rounded-xl border border-black/10 p-2 dark:border-white/10"
                >
                  {isImageAttachment(item) ? (
                    <button
                      type="button"
                      aria-label={`Preview ${item.name}`}
                      onClick={() => setPreviewAttachment(item)}
                      className="relative h-12 w-12 shrink-0 cursor-zoom-in overflow-hidden rounded-lg bg-black/5 focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none dark:bg-white/5 dark:focus-visible:ring-white/30"
                    >
                      <Image
                        src={attachmentThumbnailUrl("task", item)}
                        alt=""
                        fill
                        unoptimized
                        sizes="48px"
                        className="object-cover"
                      />
                    </button>
                  ) : isLinkAttachment(item) ? (
                    <LinkPreviewThumbnail url={item.url} size="lg" />
                  ) : (
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-black/5 text-black/70 dark:bg-white/5 dark:text-white/70">
                      <FiFile aria-hidden />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => setPreviewAttachment(item)}
                      className="block max-w-full truncate rounded-sm text-left text-sm font-semibold hover:underline focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none dark:focus-visible:ring-white/30"
                    >
                      {item.name}
                    </button>
                    <p className="mt-0.5 truncate text-xs text-black/70 dark:text-white/70">
                      {isLinkAttachment(item)
                        ? item.url
                        : [
                            formatMimeSubtype(item.mime_type),
                            formatFileSize(item.size_bytes),
                          ]
                            .filter(Boolean)
                            .join(" · ") || "Attachment"}
                    </p>
                  </div>
                  <Tooltip content="Open in new tab">
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${item.name} in a new tab`}
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-lg transition hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none dark:hover:bg-white/10 dark:focus-visible:ring-white/30"
                    >
                      <FiExternalLink aria-hidden />
                    </a>
                  </Tooltip>
                  <IconButton
                    label={`Remove “${item.name}”`}
                    variant="danger"
                    onClick={() => setPendingRemove(item)}
                  >
                    <FiTrash2 />
                  </IconButton>
                </li>
              );
            })}
          </ul>
        )}
        {foldable && (
          <ShowMoreToggle
            variant="row"
            expanded={expanded}
            total={attachments.length}
            noun="attachments"
            controls={listId}
            onToggle={() => setExpanded(!expanded)}
          />
        )}

        {hasAttachments ? (
          // Once something is attached, adding more is a choice rather than
          // the panel's main content, so it folds to one strip.
          <div className="space-y-3">
            <div
              className={`flex flex-wrap items-center gap-3 rounded-xl border border-dashed p-3 transition duration-200 ease-in-out ${
                draggingFiles
                  ? "border-black/50 dark:border-white/60"
                  : "border-black/20 dark:border-white/20"
              }`}
            >
              <div className="flex min-w-56 flex-1 items-center gap-3">
                <FiUploadCloud
                  aria-hidden
                  className="h-5 w-5 shrink-0 text-black/70 dark:text-white/70"
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold">
                    <span className="sm:hidden">Attach something else</span>
                    <span className="hidden sm:inline">
                      {draggingFiles
                        ? "Drop to attach"
                        : "Drop or paste files here"}
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-black/70 dark:text-white/70">
                    PDF, text, or image, up to 10 MB each
                  </p>
                </div>
              </div>
              <div className="flex w-full gap-2 sm:w-auto">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  leftIcon={<FiLink aria-hidden />}
                  aria-expanded={linkFieldsOpen}
                  aria-controls={linkFieldsId}
                  onClick={() => setLinkFieldsOpen(!linkFieldsOpen)}
                  className="flex-1 sm:flex-none"
                >
                  Add link
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  leftIcon={<FiPaperclip aria-hidden />}
                  loading={uploadingFiles}
                  loadingText="Uploading..."
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 sm:flex-none"
                >
                  Add files
                </Button>
              </div>
              {fileInput}
            </div>
            <AnimatedCollapse id={linkFieldsId} open={linkFieldsOpen}>
              {linkFields}
            </AnimatedCollapse>
          </div>
        ) : (
          !loading && (
            <>
              {linkFields}
              <div
                className={`rounded-xl border border-dashed p-3 text-center transition duration-200 ease-in-out sm:p-4 ${
                  draggingFiles
                    ? "border-black/50 bg-black/5 ring-2 ring-black/10 dark:border-white/60 dark:bg-white/10 dark:ring-white/15"
                    : "border-black/20 bg-black/[0.02] dark:border-white/20 dark:bg-white/[0.03]"
                }`}
              >
                <FiPaperclip className="mx-auto mb-1.5 h-5 w-5 text-black/50 sm:mb-2 dark:text-white/50" />
                <p className="text-sm font-semibold">
                  <span className="sm:hidden">Add files</span>
                  <span className="hidden sm:inline">Drop files here</span>
                </p>
                <p className="mt-1 text-xs text-black/70 dark:text-white/70">
                  <span className="sm:hidden">
                    Choose files · 10 MB maximum each
                  </span>
                  <span className="hidden sm:inline">
                    Paste, drop, or choose files · 10 MB maximum per file
                  </span>
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  className="mt-3 w-full sm:w-auto"
                  loading={uploadingFiles}
                  loadingText="Uploading..."
                  onClick={() => fileInputRef.current?.click()}
                >
                  Choose files
                </Button>
                {fileInput}
              </div>
            </>
          )
        )}
      </div>

      {previewAttachment && (
        <TaskAttachmentPreview
          attachments={attachments}
          selectedId={previewAttachment.id}
          comments={comments}
          onSelect={setPreviewAttachment}
        />
      )}

      <ConfirmationDialog
        open={Boolean(pendingRemove)}
        setOpen={(open) => {
          if (!open) setPendingRemove(null);
        }}
        title="Remove attachment?"
        description={
          pendingRemove && isLinkAttachment(pendingRemove)
            ? `The link to “${pendingRemove.name}” will be removed from this task.`
            : `“${pendingRemove?.name ?? ""}” will be permanently deleted.`
        }
        confirmLabel="Remove attachment"
        destructive
        onConfirm={() => {
          if (pendingRemove) onRemove(pendingRemove);
          setPendingRemove(null);
        }}
      />
    </DisclosureCard>
  );
}
