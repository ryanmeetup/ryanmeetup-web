"use client";

import {
  useEffect,
  useEffectEvent,
  useId,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import Image from "next/image";
import { Button, IconButton, Modal, Spinner, Text } from "@ryanmeetup/ui";
import {
  FiChevronLeft,
  FiChevronRight,
  FiExternalLink,
  FiFile,
  FiMessageSquare,
  FiMinimize,
  FiZoomIn,
  FiZoomOut,
} from "react-icons/fi";
import { attachmentFileUrl } from "@/lib/resources/attachment-file-url";
import { MAX_ZOOM, MIN_ZOOM, type ImageZoom } from "@/lib/tasks/image-zoom";
import { isImageAttachment } from "@/lib/tasks/task-attachments";
import type { TaskAttachment } from "@/lib/tasks/task-types";
import { AttachmentThumbnailStrip } from "./AttachmentThumbnailStrip";
import { useImageZoom } from "./useImageZoom";

function PreviewNotice({
  children,
  action,
}: {
  children: string;
  action?: ReactNode;
}) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
      <FiFile
        aria-hidden
        className="h-10 w-10 text-black/70 dark:text-white/70"
      />
      <Text>{children}</Text>
      {action}
    </div>
  );
}

/** One image on the stage: the open one, or a hidden neighbour loading early. */
function PreviewImage({
  attachment,
  zoom,
  animate,
  imageRef,
}: {
  attachment: TaskAttachment;
  /** Set only for the open image. */
  zoom: ImageZoom | null;
  animate: boolean;
  imageRef?: Ref<HTMLImageElement>;
}) {
  const [status, setStatus] = useState<"loading" | "loaded" | "failed">(
    "loading",
  );
  const active = zoom !== null;

  if (status === "failed")
    return active ? (
      <PreviewNotice>
        This image could not be loaded. Try opening the original.
      </PreviewNotice>
    ) : null;

  return (
    <div aria-hidden={!active} className={active ? undefined : "invisible"}>
      <Image
        ref={imageRef}
        src={attachmentFileUrl("task", attachment)}
        alt={active ? `Preview of ${attachment.name}` : ""}
        fill
        unoptimized
        loading="eager"
        draggable={false}
        sizes="100vw"
        onLoad={() => setStatus("loaded")}
        onError={() => setStatus("failed")}
        style={
          zoom
            ? {
                transform: `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.scale})`,
              }
            : undefined
        }
        className={`object-contain select-none ${animate ? "transition-transform duration-200 ease-out motion-reduce:transition-none" : ""}`}
      />
      {active && status === "loading" && (
        <div className="absolute inset-0 grid place-items-center text-black/70 dark:text-white/70">
          <Spinner size={28} label="Loading image" />
        </div>
      )}
    </div>
  );
}

/** How the preview shows an attachment's comments, without owning them. */
export type PreviewComments = {
  open: boolean;
  setOpen: (open: boolean) => void;
  countFor: (attachment: TaskAttachment) => number;
  render: (attachment: TaskAttachment, id: string) => ReactNode;
};

export function TaskAttachmentPreview({
  attachments,
  selectedId,
  comments,
  onSelect,
}: {
  attachments: TaskAttachment[];
  selectedId: string;
  comments: PreviewComments;
  onSelect: (attachment: TaskAttachment | null) => void;
}) {
  const index = attachments.findIndex((item) => item.id === selectedId);
  const selected = attachments[index] as TaskAttachment | undefined;
  const count = attachments.length;
  const hasMultiple = count > 1;
  const commentsId = useId();
  const showsImage = Boolean(selected && isImageAttachment(selected));

  function move(offset: number) {
    if (!hasMultiple || index === -1) return;
    onSelect(attachments[(index + offset + count) % count]);
  }

  const {
    stageRef,
    imageRef,
    zoom,
    hovering,
    animate,
    zoomIn,
    zoomOut,
    reset,
    stageHandlers,
  } = useImageZoom({
    imageId: selectedId,
    zoomable: showsImage,
    onSwipe: move,
  });

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      !(event.target instanceof HTMLElement) ||
      event.target.closest("input, textarea, select, [contenteditable]") ||
      event.target.closest('[role="dialog"]') !==
        stageRef.current?.closest('[role="dialog"]')
    )
      return;

    const action = {
      ArrowLeft: () => move(-1),
      ArrowRight: () => move(1),
      "+": zoomIn,
      "=": zoomIn,
      "-": zoomOut,
      "0": reset,
    }[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  });

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => onKeyDown(event);
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  if (!selected) return null;

  const href = attachmentFileUrl("task", selected);
  // The neighbours stay mounted so they are ready to show. Preloading by URL
  // would not hold: each request for a stored file signs a new address.
  const nearby = new Set([
    selected,
    attachments[(index + 1) % count],
    attachments[(index - 1 + count) % count],
  ]);
  const zoomed = zoom.scale > MIN_ZOOM;
  const commentCount = comments.countFor(selected);

  return (
    <Modal
      open
      setIsOpen={(open) => {
        if (!open) onSelect(null);
      }}
      title={
        <span className="line-clamp-2 break-words" title={selected.name}>
          {selected.name}
        </span>
      }
      maxWidth={comments.open ? "66rem" : "52rem"}
      maxHeight="min(42rem, 100%)"
      panelClassName="h-full"
      bodyClassName="flex h-full flex-col gap-3 !p-3 sm:!p-4 md:flex-row"
      dismissOnOutsideClick
      footerContent={
        hasMultiple && (
          <div className="flex items-center justify-between gap-2 sm:gap-3">
            <IconButton
              label="Previous attachment"
              tooltip="Previous attachment (←)"
              size="md"
              onClick={() => move(-1)}
            >
              <FiChevronLeft aria-hidden />
            </IconButton>
            <AttachmentThumbnailStrip
              attachments={attachments}
              selectedId={selected.id}
              onSelect={onSelect}
            />
            <IconButton
              label="Next attachment"
              tooltip="Next attachment (→)"
              size="md"
              onClick={() => move(1)}
            >
              <FiChevronRight aria-hidden />
            </IconButton>
          </div>
        )
      }
    >
      <div className="relative min-h-40 flex-1 overflow-hidden rounded-xl bg-black/5 dark:bg-black/30">
        <div
          ref={stageRef}
          {...stageHandlers}
          className={`absolute inset-0 touch-none ${
            hovering
              ? zoomed
                ? "cursor-grab active:cursor-grabbing"
                : "cursor-zoom-in"
              : ""
          }`}
        >
          {[...nearby].filter(isImageAttachment).map((item) => {
            const active = item.id === selected.id;
            return (
              <PreviewImage
                key={item.id}
                attachment={item}
                zoom={active ? zoom : null}
                animate={active && animate}
                imageRef={active ? imageRef : undefined}
              />
            );
          })}
        </div>
        {!showsImage && (
          <PreviewNotice
            action={
              href !== "#" && (
                <Button.Link
                  href={href}
                  newTab
                  prefetch={false}
                  variant="secondary"
                  leftIcon={<FiExternalLink aria-hidden />}
                  className="w-full sm:w-auto"
                >
                  Open original
                </Button.Link>
              )
            }
          >
            {href === "#"
              ? "This demo attachment has no file to preview."
              : "Open the original to view this attachment."}
          </PreviewNotice>
        )}
        {hasMultiple && (
          <span
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-black/70 px-3 py-1 text-xs text-white tabular-nums"
          >
            <span className="sr-only">Attachment </span>
            {index + 1} of {count}
            <span className="sr-only">: {selected.name}</span>
          </span>
        )}
        <button
          type="button"
          aria-expanded={comments.open}
          aria-controls={comments.open ? commentsId : undefined}
          onClick={() => comments.setOpen(!comments.open)}
          className="absolute top-3 right-3 flex h-10 items-center gap-2 rounded-full border border-white/50 bg-black/70 px-4 text-sm font-semibold text-white shadow-lg backdrop-blur transition hover:bg-black/85 focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:outline-none"
        >
          <FiMessageSquare aria-hidden />
          {comments.open ? "Hide comments" : "Comments"}
          {commentCount > 0 && (
            <span className="tabular-nums">{commentCount}</span>
          )}
        </button>
        {showsImage && (
          <div className="absolute right-3 bottom-3 flex items-center gap-2">
            {zoomed && (
              <IconButton
                label="Reset zoom"
                tooltip="Reset zoom (0)"
                variant="overlay"
                size="md"
                onClick={reset}
              >
                <FiMinimize aria-hidden />
              </IconButton>
            )}
            {/* Not `disabled`: that would drop focus, and the arrow keys with it. */}
            <IconButton
              label="Zoom out"
              tooltip="Zoom out (-)"
              variant="overlay"
              size="md"
              aria-disabled={!zoomed}
              className="aria-disabled:opacity-60"
              onClick={zoomOut}
            >
              <FiZoomOut aria-hidden />
            </IconButton>
            <IconButton
              label="Zoom in"
              tooltip="Zoom in (+)"
              variant="overlay"
              size="md"
              aria-disabled={zoom.scale >= MAX_ZOOM}
              className="aria-disabled:opacity-60"
              onClick={zoomIn}
            >
              <FiZoomIn aria-hidden />
            </IconButton>
            <IconButton.Link
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              prefetch={false}
              label="Open original"
              variant="overlay"
              size="md"
            >
              <FiExternalLink aria-hidden />
            </IconButton.Link>
          </div>
        )}
      </div>
      {comments.open && comments.render(selected, commentsId)}
    </Modal>
  );
}
