"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { FiFile, FiLink } from "react-icons/fi";
import { attachmentThumbnailUrl } from "@/lib/resources/attachment-file-url";
import {
  isImageAttachment,
  isLinkAttachment,
} from "@/lib/tasks/task-attachments";
import type { TaskAttachment } from "@/lib/tasks/task-types";

const edgeRule =
  "pointer-events-none absolute inset-y-0 w-px bg-black/20 transition-opacity duration-200 motion-reduce:transition-none dark:bg-white/25";

/** Every attachment on the task, for jumping straight to one. */
export function AttachmentThumbnailStrip({
  attachments,
  selectedId,
  onSelect,
}: {
  attachments: TaskAttachment[];
  selectedId: string;
  onSelect: (attachment: TaskAttachment) => void;
}) {
  const stripRef = useRef<HTMLUListElement>(null);
  const [clipped, setClipped] = useState({ start: false, end: false });

  function updateClipped() {
    const strip = stripRef.current;
    if (!strip) return;
    const start = strip.scrollLeft > 1;
    const end = strip.scrollLeft < strip.scrollWidth - strip.clientWidth - 1;
    setClipped((previous) =>
      previous.start === start && previous.end === end
        ? previous
        : { start, end },
    );
  }

  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    // Runs once on observe, so this also places the strip when it opens.
    const observer = new ResizeObserver(() => {
      const selected = strip.querySelector<HTMLElement>(
        '[aria-current="true"]',
      );
      if (selected) {
        const item = selected.getBoundingClientRect();
        const bounds = strip.getBoundingClientRect();
        strip.scrollLeft +=
          item.left + item.width / 2 - (bounds.left + bounds.width / 2);
      }
      updateClipped();
    });
    observer.observe(strip);
    return () => observer.disconnect();
  }, [attachments.length, selectedId]);

  return (
    <div className="relative min-w-0 [@media(max-height:500px)]:hidden">
      <ul
        ref={stripRef}
        aria-label="All attachments"
        onScroll={updateClipped}
        className="flex gap-2 overflow-x-auto p-1"
      >
        {attachments.map((item) => {
          const current = item.id === selectedId;
          return (
            <li key={item.id} className="shrink-0">
              <button
                type="button"
                aria-label={`Show ${item.name}`}
                aria-current={current || undefined}
                title={item.name}
                onClick={() => onSelect(item)}
                className={`relative grid h-12 w-12 place-items-center overflow-hidden rounded-lg bg-black/5 text-black/70 transition focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none dark:bg-white/5 dark:text-white/70 dark:focus-visible:ring-white/30 ${
                  current
                    ? "outline-2 outline-black dark:outline-white"
                    : "opacity-70 hover:opacity-100 focus-visible:opacity-100"
                }`}
              >
                {isImageAttachment(item) ? (
                  <Image
                    src={attachmentThumbnailUrl("task", item)}
                    alt=""
                    fill
                    unoptimized
                    sizes="48px"
                    className="object-cover"
                  />
                ) : isLinkAttachment(item) ? (
                  <FiLink aria-hidden />
                ) : (
                  <FiFile aria-hidden />
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <span
        aria-hidden
        className={`${edgeRule} left-0 ${clipped.start ? "opacity-100" : "opacity-0"}`}
      />
      <span
        aria-hidden
        className={`${edgeRule} right-0 ${clipped.end ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  );
}
