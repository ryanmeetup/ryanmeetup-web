import Link from "next/link";
import type { ReactNode } from "react";

export type Breadcrumb = {
  current?: boolean;
  icon?: ReactNode;
  href: string;
  title: string;
};

export type BreadcrumbsProps = {
  crumbs: Breadcrumb[];
  className?: string;
  variant?: "default" | "compact";
};

const Breadcrumbs = ({
  crumbs,
  className = "",
  variant = "default",
}: BreadcrumbsProps) => {
  const compact = variant === "compact";

  return (
    <nav aria-label="Breadcrumb" className={`min-w-0 ${className}`}>
      {/* The trail never wraps: ancestors keep their full label and the
          current crumb absorbs the leftover width by truncating. */}
      <ol
        className={
          compact
            ? "flex min-w-0 items-center gap-2"
            : "mb-2 flex min-w-0 items-center gap-x-3 sm:gap-x-4"
        }
      >
        {crumbs.map((crumb, index) => {
          const current = index === crumbs.length - 1 || crumb.current === true;

          return (
            <li
              className={
                compact
                  ? `flex min-w-0 items-center gap-2 text-sm ${current ? "flex-1" : "shrink-0"}`
                  : `flex min-w-0 items-center gap-3 text-lg sm:gap-4 ${current ? "flex-1" : "shrink-0"}`
              }
              key={`${crumb.href}-${crumb.title}`}
            >
              {/* Labels are spans, not Text: Text's own colour would win
                  over the link's and make every crumb look the same. */}
              {current ? (
                <span
                  aria-current="page"
                  title={crumb.title}
                  className={
                    compact
                      ? "inline-flex min-w-0 items-center gap-1.5 text-sm font-semibold text-black dark:text-white"
                      : "flex min-w-0 items-center font-semibold text-black dark:text-white"
                  }
                >
                  {crumb.icon}
                  <span
                    className={
                      compact
                        ? "truncate tracking-wide"
                        : "title truncate tracking-wide"
                    }
                  >
                    {crumb.title}
                  </span>
                </span>
              ) : (
                <Link
                  href={crumb.href}
                  aria-current={current ? "page" : undefined}
                  className={
                    compact
                      ? "group inline-flex min-w-0 items-center gap-1.5 rounded text-sm font-semibold text-black/70 hover:text-black hover:underline focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none dark:text-white/70 dark:hover:text-white dark:focus-visible:ring-white/40"
                      : "group timing flex min-w-0 items-center hover:scale-102 hover:underline"
                  }
                >
                  {crumb.icon}
                  <span
                    className={
                      compact
                        ? "tracking-wide whitespace-nowrap"
                        : "tracking-wide whitespace-nowrap text-black/70 group-hover:text-black dark:text-white/70 dark:group-hover:text-white"
                    }
                  >
                    {crumb.title}
                  </span>
                </Link>
              )}

              {index !== crumbs.length - 1 && (
                <span
                  aria-hidden
                  className="shrink-0 text-black/50 dark:text-white/50"
                >
                  /
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export { Breadcrumbs };
