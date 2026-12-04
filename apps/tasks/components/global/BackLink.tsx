"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { FiArrowLeft } from "react-icons/fi";

/** Whether the browser's own Back would land on this path. */
function backLeadsTo(href: string) {
  // Not every supported browser has the Navigation API.
  if (!("navigation" in window)) return false;
  const index = window.navigation.currentEntry?.index ?? 0;
  const previous = window.navigation.entries()[index - 1]?.url;
  return Boolean(previous) && new URL(previous!).pathname === href;
}

/**
 * The way back to the one screen a page sits under. When that screen is also
 * where the reader came from, this is the browser's Back, so a list returns
 * with the search, filters, and scroll position it was left at.
 */
export function BackLink({ href, title }: { href: string; title: string }) {
  const router = useRouter();

  function goBack(event: MouseEvent) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    if (!backLeadsTo(href)) return;
    event.preventDefault();
    router.back();
  }

  return (
    <Link
      href={href}
      onClick={goBack}
      aria-label={`Back to ${title}`}
      className="-ml-2 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-semibold text-black/70 transition hover:bg-black/5 hover:text-black focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-white dark:focus-visible:ring-white/40"
    >
      <FiArrowLeft aria-hidden className="shrink-0" />
      {title}
    </Link>
  );
}
