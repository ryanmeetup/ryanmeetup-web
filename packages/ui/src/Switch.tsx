import clsx from "clsx";
import { forwardRef, type InputHTMLAttributes } from "react";

export type SwitchProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "role"
> & {
  /** Classes for the wrapper, e.g. layout. The input stays visually hidden. */
  className?: string;
};

/**
 * An on/off switch: a native checkbox with the switch role, drawn as a track
 * and knob. Wrap it in a <label> with its text, or give it an aria-label.
 */
export const Switch = forwardRef<HTMLInputElement, SwitchProps>(
  function Switch({ className, ...props }, ref) {
    return (
      <span className={clsx("relative inline-flex shrink-0", className)}>
        <input
          {...props}
          ref={ref}
          type="checkbox"
          role="switch"
          className="peer sr-only"
        />
        <span
          aria-hidden
          className="h-7 w-12 rounded-full bg-black/15 transition peer-checked:bg-black peer-focus-visible:ring-2 peer-focus-visible:ring-black/30 peer-focus-visible:ring-offset-2 peer-disabled:cursor-not-allowed peer-disabled:opacity-50 dark:bg-white/20 dark:peer-checked:bg-white dark:peer-focus-visible:ring-white/40 dark:peer-focus-visible:ring-offset-[#181818]"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-5 motion-reduce:transition-none dark:bg-black"
        />
      </span>
    );
  },
);
