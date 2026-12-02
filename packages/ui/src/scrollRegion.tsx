"use client";

import { MdKeyboardArrowDown } from "react-icons/md";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { MetaLabel } from "./MetaLabel";

/**
 * The scrolling body shared by `Modal` and `Drawer`. A shade marks content
 * scrolled past at the top, and a matching shade plus a small "Scroll for
 * more" pill marks content still below, so nothing past the fold is missed.
 * With a footer below, the pill sits centered on the footer's top border;
 * without one it sits just inside the bottom edge so the panel can't clip it.
 */
export const ScrollRegion = ({
  children,
  contentClassName,
  hasFooter = false,
}: {
  children: ReactNode;
  contentClassName?: string;
  /** A bordered footer follows the region, so the pill can straddle its line. */
  hasFooter?: boolean;
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const scrollContentRef = useRef<HTMLDivElement>(null);
  const [scrollState, setScrollState] = useState({
    canScrollUp: false,
    canScrollDown: false,
  });

  const updateScrollState = useCallback(() => {
    const container = scrollContainerRef.current;

    if (!container) return;

    const scrollBuffer = 2;
    setScrollState({
      canScrollUp: container.scrollTop > scrollBuffer,
      canScrollDown:
        container.scrollTop + container.clientHeight <
        container.scrollHeight - scrollBuffer,
    });
  }, []);

  useEffect(() => {
    const container = scrollContainerRef.current;
    const content = scrollContentRef.current;

    if (!container || !content) return;

    updateScrollState();

    const resizeObserver = new ResizeObserver(updateScrollState);
    resizeObserver.observe(container);
    resizeObserver.observe(content);

    return () => resizeObserver.disconnect();
  }, [updateScrollState]);

  return (
    <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
      <div
        ref={scrollContainerRef}
        onScroll={updateScrollState}
        className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain"
      >
        <div ref={scrollContentRef} className={`p-6 ${contentClassName ?? ""}`}>
          {children}
        </div>
      </div>
      {scrollState.canScrollUp && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-6 bg-gradient-to-b from-black/15 to-transparent dark:from-black/45"
        />
      )}
      {scrollState.canScrollDown && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-6 bg-gradient-to-t from-black/15 to-transparent dark:from-black/45"
          />
          <MetaLabel
            as="span"
            size="2xs"
            aria-hidden="true"
            className={`pointer-events-none absolute left-1/2 z-10 flex -translate-x-1/2 items-center gap-0.5 rounded-full border border-black/10 bg-white py-0.5 pr-1.5 pl-2.5 dark:border-white/10 dark:bg-[#181818] ${hasFooter ? "bottom-0 translate-y-1/2" : "bottom-2"}`}
          >
            Scroll for more
            <MdKeyboardArrowDown className="h-3.5 w-3.5" />
          </MetaLabel>
        </>
      )}
    </div>
  );
};
