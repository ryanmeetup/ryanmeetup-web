"use client";

import { DropdownMenuButton } from "@ryanmeetup/ui";
import { FiMoreVertical } from "react-icons/fi";

/**
 * The "more actions" trigger beside a page's buttons. Square, with the same
 * height and corners as a small `Button`, so the pair reads as one group;
 * row and card menus keep the round `ResponsiveTableMenuButton`.
 */
export function PageMenuButton({
  label,
  disabled,
}: {
  label: string;
  disabled?: boolean;
}) {
  return (
    <DropdownMenuButton
      unstyled
      disabled={disabled}
      aria-label={label}
      className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-lg border border-black/10 text-black transition hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 data-open:bg-black/5 dark:border-white/10 dark:text-white dark:hover:bg-white/10 dark:focus-visible:ring-white/30 dark:data-open:bg-white/10"
    >
      <FiMoreVertical aria-hidden />
    </DropdownMenuButton>
  );
}
