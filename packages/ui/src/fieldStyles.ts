// Apps can adjust label density without changing the public sites' 14px/20px default.
const fieldLabelBaseClasses =
  "inline-flex items-center gap-1 text-[length:var(--field-label-font-size,0.875rem)] leading-[var(--field-label-line-height,1.25rem)] font-semibold";
const fieldLabelMutedClasses = "text-black dark:text-white";

const getFieldLabelClasses = (muted = true) =>
  `${fieldLabelBaseClasses} ${muted ? fieldLabelMutedClasses : ""}`.trim();

// One height for page-level controls in every app: 32px on phones, 40px from `sm`.
// Search boxes inside menus stay 32px at every width.
// Single-line controls take this; a control that can wrap uses the min-height.
const fieldControlHeightClasses = "h-8 sm:h-10";
const fieldControlMinHeightClasses = "min-h-8 sm:min-h-10";

// Surface only; Input adds the fixed height and Textarea its own padding.
const fieldControlBaseClasses =
  "w-full rounded-lg border border-black/20 bg-white px-4 text-sm text-ellipsis text-black shadow-sm transition placeholder:text-black/70 focus:border-black/40 focus:outline-none focus:ring-2 focus:ring-black/20 disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none dark:border-white/20 dark:bg-white/10 dark:text-white dark:placeholder:text-white/70 dark:focus:border-white/50 dark:focus:ring-white/20";

const fieldSelectButtonClasses = `${fieldControlMinHeightClasses} inline-flex w-full items-center justify-between gap-2 rounded-lg border border-black/20 bg-white px-4 py-1 text-sm font-semibold text-black shadow-sm transition hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/20 dark:bg-white/10 dark:text-white dark:hover:bg-white/15 dark:focus-visible:ring-white/30`;

export {
  fieldControlBaseClasses,
  fieldControlHeightClasses,
  fieldControlMinHeightClasses,
  fieldSelectButtonClasses,
  getFieldLabelClasses,
};
