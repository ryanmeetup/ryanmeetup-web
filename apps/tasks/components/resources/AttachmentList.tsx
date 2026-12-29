"use client";

import Image from "next/image";
import { useId } from "react";
import type { CSSProperties, ReactNode } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import type { DragEndEvent } from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { FormattedTextPreview, IconButton } from "@ryanmeetup/ui";
import {
  FiEdit2,
  FiExternalLink,
  FiFile,
  FiFileText,
  FiMove,
  FiTrash2,
} from "react-icons/fi";
import { formatFileSize } from "@/lib/presentation";
import {
  resourceAttachmentFileUrl,
  resourceAttachmentThumbnailUrl,
} from "@/lib/resources/attachment-file-url";
import type { ResourceAttachmentDraft } from "@/lib/resources/resource-management";

type DropEdge = "before" | "after";

function AttachmentListSkeleton({ type }: { type: "note" | "file" }) {
  const label = `Loading ${type === "note" ? "notes" : "attachments"}`;

  return (
    <div
      role="status"
      className="rounded-lg border border-black/10 bg-white/60 p-3 dark:border-white/10 dark:bg-black/10"
    >
      <span className="sr-only">{label}</span>
      <div
        aria-hidden="true"
        className="flex animate-pulse items-start gap-3 motion-reduce:animate-none"
      >
        <span className="h-10 w-10 shrink-0 rounded-lg bg-black/[0.08] dark:bg-white/10" />
        <span className="min-w-0 flex-1 space-y-2 py-1">
          <span className="block h-3 w-2/5 rounded-full bg-black/[0.08] dark:bg-white/10" />
          <span className="block h-2.5 w-3/5 rounded-full bg-black/[0.06] dark:bg-white/[0.08]" />
        </span>
        <span className="h-9 w-9 shrink-0 rounded-lg bg-black/[0.06] dark:bg-white/[0.08]" />
        {type === "note" && (
          <span className="h-9 w-9 shrink-0 rounded-lg bg-black/[0.06] dark:bg-white/[0.08]" />
        )}
      </div>
    </div>
  );
}

function SortableAttachment({
  item,
  reorderable,
  children,
}: {
  item: ResourceAttachmentDraft;
  reorderable: boolean;
  children: ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id, disabled: !reorderable });
  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };
  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-start gap-3 rounded-lg border border-black/10 bg-white/60 p-3 dark:border-white/10 dark:bg-black/10 ${isDragging ? "relative z-10 border-blue-500/60 opacity-80 shadow-lg dark:border-blue-400/60" : ""}`}
    >
      {reorderable && (
        <button
          type="button"
          aria-label={`Drag to reorder “${item.name}”`}
          className="grid h-10 w-8 shrink-0 cursor-grab touch-none place-items-center rounded-lg border border-transparent text-black/50 transition hover:border-black/10 hover:bg-black/5 hover:text-black/70 focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none active:cursor-grabbing dark:text-white/50 dark:hover:border-white/10 dark:hover:bg-white/10 dark:hover:text-white/70 dark:focus-visible:ring-white/30"
          {...attributes}
          {...listeners}
        >
          <FiMove aria-hidden />
        </button>
      )}
      {children}
    </div>
  );
}

export function AttachmentList({
  items,
  type,
  loading,
  disabled,
  onEdit,
  onRemove,
  onReorder,
}: {
  items: ResourceAttachmentDraft[];
  type: "note" | "file";
  loading: boolean;
  disabled: boolean;
  onEdit?: (item: ResourceAttachmentDraft) => void;
  onRemove: (item: ResourceAttachmentDraft) => void;
  onReorder?: (
    item: ResourceAttachmentDraft,
    targetId: string | undefined,
    edge: DropEdge,
  ) => void;
}) {
  // See ResourceLinksFields: an explicit id keeps dnd-kit's aria-describedby
  // stable across the server render and hydration.
  const dndId = useId();
  const reorderable = Boolean(onReorder) && !disabled && items.length > 1;
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  function finishReorder(event: DragEndEvent) {
    if (!event.over || event.active.id === event.over.id) return;
    const fromIndex = items.findIndex((item) => item.id === event.active.id);
    const toIndex = items.findIndex((item) => item.id === event.over?.id);
    const draggedItem = items[fromIndex];
    if (draggedItem && toIndex >= 0)
      onReorder?.(
        draggedItem,
        items[toIndex]?.id,
        fromIndex < toIndex ? "after" : "before",
      );
  }

  return (
    <DndContext
      id={dndId}
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={finishReorder}
    >
      <SortableContext
        items={items.map((item) => item.id)}
        strategy={verticalListSortingStrategy}
      >
        <div
          className={
            items.length
              ? "max-h-[min(18rem,35dvh)] space-y-2 overflow-y-auto overscroll-contain pr-1"
              : undefined
          }
          aria-busy={loading}
        >
          {loading && items.length === 0 && (
            <AttachmentListSkeleton type={type} />
          )}
          {items.map((item) => (
            <SortableAttachment
              key={item.id}
              item={item}
              reorderable={reorderable}
            >
              {type === "file" &&
              item.mime_type?.startsWith("image/") &&
              item.url !== "#" ? (
                <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-black/5 dark:bg-white/5">
                  <Image
                    src={resourceAttachmentThumbnailUrl(item)}
                    alt=""
                    fill
                    unoptimized
                    sizes="48px"
                    className="object-cover"
                  />
                </span>
              ) : (
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-black/5 text-black/70 dark:bg-white/5 dark:text-white/70">
                  {type === "note" ? (
                    <FiFileText aria-hidden />
                  ) : (
                    <FiFile aria-hidden />
                  )}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{item.name}</p>
                {type === "note" ? (
                  <FormattedTextPreview
                    text={item.body ?? ""}
                    maxLines={2}
                    maxLength={120}
                    className="mt-1 text-sm break-words text-black/70 dark:text-white/70"
                  />
                ) : (
                  <p className="mt-0.5 text-xs text-black/70 dark:text-white/70">
                    {formatFileSize(item.size_bytes) || "File"}
                  </p>
                )}
              </div>
              {type === "note" && onEdit && (
                <IconButton
                  type="button"
                  label={`Edit “${item.name}”`}
                  variant="edit"
                  disabled={disabled}
                  onClick={() => onEdit(item)}
                >
                  <FiEdit2 />
                </IconButton>
              )}
              {type === "file" && item.url !== "#" && (
                <a
                  href={resourceAttachmentFileUrl(item)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${item.name} in a new tab`}
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-lg transition hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none dark:hover:bg-white/10 dark:focus-visible:ring-white/30"
                >
                  <FiExternalLink aria-hidden />
                </a>
              )}
              <IconButton
                type="button"
                label={`Remove “${item.name}”`}
                variant="danger"
                disabled={disabled}
                onClick={() => onRemove(item)}
              >
                <FiTrash2 />
              </IconButton>
            </SortableAttachment>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
