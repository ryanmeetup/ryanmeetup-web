/**
 * Unfolds a capped list in place: "Show all 12 items" / "Show fewer".
 *
 * A quiet text control rather than a Button, because it sits under the list
 * it belongs to and should not compete with the list's own actions.
 */
export function ShowMoreToggle({
  expanded,
  total,
  noun,
  label,
  controls,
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
  className?: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={expanded}
      aria-controls={controls}
      className={`cursor-pointer text-xs font-semibold text-black/70 underline decoration-black/25 underline-offset-2 transition hover:text-black focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none dark:text-white/70 dark:decoration-white/25 dark:hover:text-white dark:focus-visible:ring-white/40 ${className}`}
    >
      {expanded ? "Show fewer" : (label ?? `Show all ${total} ${noun}`)}
    </button>
  );
}
