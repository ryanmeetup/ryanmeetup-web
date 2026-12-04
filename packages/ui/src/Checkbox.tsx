"use client";

import clsx from "clsx";
import { useHydrated } from "@ryanmeetup/hooks";
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  type InputHTMLAttributes,
} from "react";

export type CheckboxProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type"
> & {
  /** The mixed state of a select-all box when only some items are chosen. */
  indeterminate?: boolean;
  /**
   * `auto` follows the theme. `light` keeps the dark check for a control that
   * always sits on a light surface, such as a map legend.
   */
  tone?: "auto" | "light";
};

const toneStyles = {
  auto: "border-black/30 accent-black focus-visible:outline-black dark:border-white/30 dark:accent-white dark:focus-visible:outline-white",
  light: "border-black/30 accent-black focus-visible:outline-black",
};

/**
 * The native checkbox with the kit's size, accent, focus ring and disabled
 * state. Pass layout classes such as `mt-0.5` to align it with a label.
 */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  function Checkbox(
    { className, disabled, indeterminate = false, tone = "auto", ...props },
    ref,
  ) {
    // A controlled box ticked before hydration would show but record nothing.
    const hydrated = useHydrated();
    const waiting = props.checked !== undefined && !hydrated;
    const input = useRef<HTMLInputElement>(null);
    useImperativeHandle(ref, () => input.current as HTMLInputElement, []);
    // `indeterminate` is a DOM property with no HTML attribute.
    useEffect(() => {
      if (input.current) input.current.indeterminate = indeterminate;
    }, [indeterminate]);

    return (
      <input
        {...props}
        ref={input}
        type="checkbox"
        disabled={disabled || waiting}
        className={clsx(
          "size-4 shrink-0 cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
          toneStyles[tone],
          className,
        )}
      />
    );
  },
);
