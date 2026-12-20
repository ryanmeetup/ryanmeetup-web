import clsx from "clsx";
import type { ReactNode } from "react";
import type { IconType } from "react-icons";
import { Heading, Text } from "@ryanmeetup/ui";

/*
  Anything riding alongside the title. `align-middle` centers a box on the
  baseline plus half the *x-height*, but the title is display type whose
  capitals reach well above that, so a star or badge parked there reads low
  against them. The nudge lifts it the rest of the way to the cap-height
  centre, and scales with the heading because it is expressed in `em`.
*/
const inlineWithTitle = "inline-flex -translate-y-[0.11em] align-middle";

/**
 * The standard top of a workspace screen: an optional kicker, the page icon and
 * title, an optional trailing badge, the one-line description, and any actions
 * that belong beside the title.
 *
 * Every page uses this rather than composing its own heading, so the icon
 * treatment, description tone, and action alignment stay identical across the
 * app and can be changed in one place.
 */
export function PageHeader({
  actions,
  badge,
  className,
  description,
  icon: Icon,
  kicker,
  title,
  titleActions,
}: {
  actions?: ReactNode;
  badge?: ReactNode;
  className?: string;
  description?: ReactNode;
  icon?: IconType;
  kicker?: ReactNode;
  title: ReactNode;
  titleActions?: ReactNode;
}) {
  return (
    <div className={className}>
      {/* Above the row, not inside it: the actions line up with the title's
          first line, and a kicker in the same column would push them up
          beside the kicker instead. */}
      {kicker && (
        <p className="text-meta font-semibold tracking-caps text-black/70 uppercase dark:text-white/70">
          {kicker}
        </p>
      )}
      {/* `sm:items-start` pins the actions to the title's first line, whose
          line height matches a small button's, so a title that wraps or a
          long description never leaves them floating beside a later line. */}
      <div
        className={clsx(
          "flex flex-col items-start gap-4 sm:flex-row sm:justify-between",
          kicker && "mt-2",
        )}
      >
        {/* `w-full` keeps the stacked mobile column from sizing to its widest
            child: `items-start` above makes that column shrink-to-fit, so a
            long unbroken title (a domain name, say) would set the column's
            width and carry the whole header off the right edge. */}
        <div className="w-full min-w-0 flex-1">
          {/* Inline flow, not a flex row: a flex item that has to shrink to
              the container's width leaves no room beside it, so the badge and
              title actions of a title long enough to wrap would be pushed onto
              a line of their own. Inline boxes ride along with the last word
              instead. Beside actions, `text-balance` evens out a wrapped
              title's lines; with the row to itself, the title runs the full
              width and wraps only when it must. */}
          <Heading
            size="h1"
            className={clsx(
              "text-page-title wrap-anywhere",
              actions && "text-balance",
            )}
          >
            {/* Muted so the icon labels the page without competing with it. */}
            {Icon && (
              <Icon
                aria-hidden
                className={clsx(
                  inlineWithTitle,
                  "mr-2 text-black/50 dark:text-white/50",
                )}
              />
            )}
            {title}
            {badge && (
              <span className={clsx(inlineWithTitle, "ml-2")}>{badge}</span>
            )}
            {titleActions && (
              <span className={clsx(inlineWithTitle, "ml-1")}>
                {titleActions}
              </span>
            )}
          </Heading>
          {description && <Text className="mt-2 text-body">{description}</Text>}
        </div>
        {/*
          `shrink-0` is load-bearing. The actions sit behind `sm:justify-end`
          at their own call sites, and a container that shrinks below its
          buttons overflows a justify-end row from the *left* — the buttons
          ride out over the description instead of the description wrapping
          short of them.
        */}
        {actions && (
          <div className="w-full sm:w-auto sm:shrink-0">{actions}</div>
        )}
      </div>
    </div>
  );
}
