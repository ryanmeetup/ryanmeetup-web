import { Fragment, type ReactNode } from "react";
import { Tooltip } from "./Tooltip";

export type SegmentedControlOption<T extends string = string> = {
  value: T;
  label: ReactNode;
  icon?: ReactNode;
  /** Set when the option cannot be chosen; the text says why, in a tooltip. */
  unavailable?: string;
};

export type SegmentedControlProps<T extends string = string> = {
  "aria-label": string;
  options: readonly SegmentedControlOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /**
   * `track` is a bordered, squared group for app toolbars and forms. `bare`
   * is the same buttons without a track, for a toolbar that draws its own.
   * `pill` is the rounded, high-contrast switch the public sites use.
   */
  variant?: "track" | "bare" | "pill";
  /** Stretch to the container's width with equal segments. */
  fill?: boolean;
  className?: string;
};

const trackClasses = {
  track:
    "rounded-lg border border-black/10 bg-white p-0.5 dark:border-white/10 dark:bg-white/5",
  bare: "p-1",
  pill: "rounded-full border border-black/15 bg-black/5 p-1 shadow-sm dark:border-white/15 dark:bg-white/5",
};

const squareSegment =
  "rounded-md px-3 py-2 text-sm/4 [&_svg]:size-4 focus-visible:ring-black/10 dark:focus-visible:ring-white/10";
const squareIdle =
  "text-black/70 hover:text-black dark:text-white/70 dark:hover:text-white";
const squareActive =
  "bg-black/10 text-black shadow-sm ring-1 ring-inset ring-black/10 hover:bg-black/15 dark:bg-white dark:text-black dark:ring-0 dark:hover:bg-white";

const segmentClasses = {
  track: { base: squareSegment, idle: squareIdle, active: squareActive },
  bare: { base: squareSegment, idle: squareIdle, active: squareActive },
  pill: {
    base: "min-h-9 rounded-full px-3 text-xs [&_svg]:size-3.5 focus-visible:ring-black/30 dark:focus-visible:ring-white/30",
    idle: "text-black/70 hover:bg-black/10 hover:text-black dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-white",
    active: "bg-black text-white shadow-sm dark:bg-white dark:text-black",
  },
};

/**
 * A row of mutually exclusive options that apply immediately, such as a view
 * or layout switch. Each option is a toggle button with `aria-pressed`, so the
 * selection is announced and is not shown by color alone.
 */
const SegmentedControl = <T extends string = string>({
  "aria-label": ariaLabel,
  options,
  value,
  onChange,
  variant = "track",
  fill = false,
  className = "",
}: SegmentedControlProps<T>) => {
  const segment = segmentClasses[variant];

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`${fill ? "grid w-full auto-cols-fr grid-flow-col" : "inline-flex"} min-w-0 ${trackClasses[variant]} ${className}`}
    >
      {options.map((option) => {
        const active = option.value === value;
        const button = (
          <button
            type="button"
            aria-pressed={option.unavailable ? undefined : active}
            disabled={Boolean(option.unavailable)}
            onClick={() => onChange(option.value)}
            className={`flex min-w-0 items-center justify-center gap-2 font-semibold transition focus:outline-none focus-visible:ring-2 disabled:opacity-40 [&_svg]:shrink-0 ${fill ? "w-full" : ""} ${segment.base} ${active ? segment.active : segment.idle}`}
          >
            {option.icon}
            {option.label}
          </button>
        );

        return option.unavailable ? (
          <Tooltip key={option.value} content={option.unavailable}>
            {button}
          </Tooltip>
        ) : (
          <Fragment key={option.value}>{button}</Fragment>
        );
      })}
    </div>
  );
};

export { SegmentedControl };
