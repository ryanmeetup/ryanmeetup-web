"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";

export type PartnershipSection = {
  /** The id of the section this jumps to, without the `#`. */
  id: string;
  label: string;
  icon: ReactNode;
};

/** The sidebar's page menu, marking the section being read. */
const PartnershipSectionNav = ({
  sections,
}: {
  sections: PartnershipSection[];
}) => {
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    let frame = 0;
    // The section being read is the last one to pass a line a third of the way
    // down the screen. Above the first section, nothing is marked.
    const update = () => {
      frame = 0;
      const line = window.innerHeight / 3;
      const passed = sections.filter(({ id }) => {
        const element = document.getElementById(id);
        return element && element.getBoundingClientRect().top <= line;
      });
      setActiveId(passed.at(-1)?.id ?? null);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [sections]);

  return (
    <nav aria-label="On this page">
      <ul className="space-y-1">
        {sections.map(({ id, label, icon }) => {
          const active = id === activeId;
          return (
            <li key={id}>
              <a
                href={`#${id}`}
                aria-current={active ? "location" : undefined}
                className={`flex items-center gap-3 rounded-r-lg border-l-2 px-3 py-2.5 text-sm transition focus-visible:ring-2 focus-visible:ring-black/40 focus-visible:outline-none dark:focus-visible:ring-white/40 ${
                  active
                    ? "border-black bg-black/5 font-semibold text-black dark:border-white dark:bg-white/10 dark:text-white"
                    : "border-transparent text-black/70 hover:bg-black/5 hover:text-black dark:text-white/70 dark:hover:bg-white/5 dark:hover:text-white"
                }`}
              >
                <span aria-hidden className="shrink-0">
                  {icon}
                </span>
                {label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

export { PartnershipSectionNav };
