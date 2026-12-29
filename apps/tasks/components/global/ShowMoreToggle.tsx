import { FiChevronDown } from "react-icons/fi";

const variantStyles = {
  text: "underline decoration-black/25 underline-offset-2 dark:decoration-white/25",
  row: "flex w-full items-center justify-center gap-1.5 rounded-xl bg-black/[0.03] px-3 py-2.5 hover:bg-black/[0.06] dark:bg-white/[0.04] dark:hover:bg-white/[0.08]",
};

/**
 * Unfolds a capped list in place: "Show all 12 items" / "Show fewer".
 *
 * A quiet text control rather than a Button, because it sits under the list
 * it belongs to and should not compete with the list's own actions. Under a
 * list of bordered rows, `variant="row"` spans the list as its last row.
 */
export function ShowMoreToggle({
  expanded,
  total,
  noun,
  label,
  controls,
  variant = "text",
  className = "",
  onToggle,
}: {
  expanded: boolean;
  total: number;
  /** Plural noun for the collapsed label, as in "Show all 12 {noun}". */
  noun: string;
  /** Replaces the collapsed label, for counts that are not "all". */
  label?: string;
  /** The id of the list this unfolds. */
  controls?: string;
  variant?: keyof typeof variantStyles;
  className?: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={expanded}
      aria-controls={controls}
      className={`cursor-pointer text-xs font-semibold text-black/70 transition hover:text-black focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none dark:text-white/70 dark:hover:text-white dark:focus-visible:ring-white/40 ${variantStyles[variant]} ${className}`}
    >
      {expanded ? "Show fewer" : (label ?? `Show all ${total} ${noun}`)}
      {variant === "row" && (
        <FiChevronDown
          aria-hidden
          className={`h-3.5 w-3.5 transition-transform motion-reduce:transition-none ${expanded ? "rotate-180" : ""}`}
        />
      )}
    </button>
  );
}
