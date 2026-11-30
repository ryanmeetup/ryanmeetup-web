import clsx from "clsx";
import type { HTMLAttributes } from "react";

export type WordmarkProps = Omit<
  HTMLAttributes<HTMLSpanElement>,
  "children"
> & {
  /** The display name, such as "RYAN" or "RYANCON". */
  name: string;
  /** A small line set beneath the name. */
  tagline?: string;
  /** Steps the name down below `sm` so a long name stays on one line beside phone header controls. */
  compact?: boolean;
};

/**
 * The site name for a header. Renders spans rather than a heading so each
 * page keeps a single `<h1>` of its own; wrap it in the app's home link.
 */
const Wordmark = ({
  name,
  tagline,
  compact = false,
  className,
  ...props
}: WordmarkProps) => (
  <span
    {...props}
    className={clsx(
      "inline-grid w-fit text-black dark:text-white",
      tagline && "gap-1",
      className,
    )}
  >
    <span
      className={clsx(
        "whitespace-nowrap font-cooper tracking-wider sm:text-3xl",
        compact ? "text-lg" : "text-2xl",
        tagline && "leading-none",
      )}
    >
      {name}
    </span>
    {tagline && (
      <span className="whitespace-nowrap text-2xs font-bold uppercase leading-none tracking-caps text-black/70 dark:text-white/70">
        {tagline}
      </span>
    )}
  </span>
);

export { Wordmark };
