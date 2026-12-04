import clsx from "clsx";
import type { ComponentPropsWithoutRef } from "react";

export type KbdProps = ComponentPropsWithoutRef<"kbd">;

/** One keyboard key, drawn as a key cap. Use one per key in a shortcut. */
export function Kbd({ className, ...props }: KbdProps) {
  return (
    <kbd
      {...props}
      className={clsx(
        "inline-flex h-5 min-w-5 items-center justify-center rounded border border-b-2 border-black/15 bg-black/5 px-1.5 font-sans text-2xs font-semibold text-black/80 dark:border-white/20 dark:bg-white/10 dark:text-white/80",
        className,
      )}
    />
  );
}
