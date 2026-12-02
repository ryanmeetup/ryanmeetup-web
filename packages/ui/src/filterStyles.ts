const filterControlBaseClasses =
  "inline-flex items-center justify-center gap-2 rounded-lg border bg-white px-3 py-1.5 text-xs font-semibold text-black transition hover:bg-black/5 focus-visible:relative focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-black/30 dark:bg-white/5 dark:text-white dark:hover:bg-white/10 dark:focus-visible:ring-white/30";

const getFilterControlClasses = (active = false) =>
  `${filterControlBaseClasses} ${
    active
      ? "border-black/60 bg-black/[0.06] shadow-sm dark:border-white/60 dark:bg-white/15"
      : "border-black/10 dark:border-white/10"
  }`;

/**
 * Below lg a filter control can stack into a full-width row: its label in a
 * fixed column, the value, then the chevron. From lg it is inline again.
 * Pair with getFilterControlClasses; the label stays in sentence case.
 */
const stackedFilterControlClasses =
  "!grid grid-cols-[7rem_minmax(0,1fr)_auto] justify-stretch gap-3 min-h-8 px-3 py-1 text-left sm:min-h-10 lg:!inline-flex lg:min-h-0 lg:w-auto lg:justify-center lg:gap-2 lg:px-3 lg:py-1.5";

export { getFilterControlClasses, stackedFilterControlClasses };
