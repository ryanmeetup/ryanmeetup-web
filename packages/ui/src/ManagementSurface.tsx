import type { ReactNode } from "react";
import { Heading } from "./Heading";

export type ManagementSurfaceProps = {
  title: ReactNode;
  /** Compact status or control displayed beside the page title. */
  titleAccessory?: ReactNode;
  /**
   * Controls pinned to the right end of the title line, such as icon buttons
   * that should stay beside the heading when `actions` wrap below it.
   */
  titleActions?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
};

/**
 * A full-page management composition with a heading, toolbar, and bordered
 * content area. Unlike `Modal`, this surface has no dialog lifecycle or
 * dismissal behavior.
 */
const ManagementSurface = ({
  title,
  titleAccessory,
  titleActions,
  description,
  actions,
  children,
  className,
}: ManagementSurfaceProps) => (
  <section
    className={`overflow-hidden rounded-2xl border border-black/10 bg-white shadow-sm dark:border-white/10 dark:bg-[#181818] ${className ?? ""}`}
  >
    {title && (
      <div className="flex flex-col gap-4 border-b border-black/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-white/10">
        <div className="min-w-0">
          <div className="flex min-w-0 items-center gap-2">
            <Heading size="h1" className="min-w-0 text-2xl sm:text-3xl">
              {title}
            </Heading>
            {titleAccessory && (
              <div className="flex shrink-0 items-center">{titleAccessory}</div>
            )}
            {titleActions && (
              <div className="ml-auto flex shrink-0 items-center gap-2">
                {titleActions}
              </div>
            )}
          </div>
          {description && (
            <div className="mt-2 text-sm leading-relaxed text-black/70 dark:text-white/70">
              {description}
            </div>
          )}
        </div>
        {actions && (
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center">
            {actions}
          </div>
        )}
      </div>
    )}
    <div className="p-5">{children}</div>
  </section>
);

export { ManagementSurface };
