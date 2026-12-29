"use client";

import { useLayoutEffect, useRef } from "react";
import { FiLoader } from "react-icons/fi";

export type BusyOverlayProps = {
  /** Shown beside the loader and announced, so it should say what is happening. */
  label: string;
  /**
   * For content taller than the screen: the message follows the viewport
   * instead of sitting in the middle of the content, where it could be out of
   * sight.
   */
  tall?: boolean;
  /** For matching the corner radius of the container underneath. */
  className?: string;
};

/**
 * Covers its positioned parent while the content cannot be used. Render it
 * beside that content, and make the content `inert` for as long as it shows.
 *
 * It takes focus, since inert fields would drop it, then hands it back to
 * whichever field had it.
 */
export function BusyOverlay({
  label,
  tall = false,
  className,
}: BusyOverlayProps) {
  const overlay = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const previous = document.activeElement;
    overlay.current?.focus({ preventScroll: true });
    return () => {
      // The fields stop being inert in this same commit.
      requestAnimationFrame(() => {
        if (previous instanceof HTMLElement && previous.isConnected)
          previous.focus({ preventScroll: true });
      });
    };
  }, []);
  return (
    <div
      ref={overlay}
      tabIndex={-1}
      role="status"
      className={`absolute inset-0 z-30 grid justify-items-center bg-white/80 p-6 backdrop-blur-sm outline-none dark:bg-[#181818]/80 ${tall ? "items-start" : "items-center"} ${className ?? ""}`}
    >
      <span
        className={`flex items-center gap-3 rounded-xl border border-black/15 bg-white px-5 py-3 text-sm font-semibold shadow-lg dark:border-white/15 dark:bg-[#181818] ${tall ? "sticky top-[45dvh]" : ""}`}
      >
        <FiLoader
          aria-hidden
          className="h-5 w-5 shrink-0 animate-spin motion-reduce:animate-none"
        />
        {label}
      </span>
    </div>
  );
}
