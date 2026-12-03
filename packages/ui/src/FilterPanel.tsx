"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { FiChevronDown, FiFilter, FiX } from "react-icons/fi";
import { AnimatedCollapse } from "./AnimatedCollapse";
import { Card } from "./Card";
import { ClearFiltersButton } from "./ClearFiltersButton";
import { FilterChip } from "./FilterChip";

export type ActiveFilter = {
  id: string;
  label: string;
  /** Selections with the same group id share one visible label. */
  group?: { id: string; label: string };
  onRemove: () => void;
};

export type FilterPanelProps = {
  children: ReactNode;
  collapseOnMobile?: boolean;
  count: number;
  className?: string;
  controlsClassName?: string;
  defaultExpanded?: boolean;
  /** Controls that remain available when the filter fields are collapsed. */
  headerActions?: ReactNode;
  onClear?: () => void;
  preferenceStorageKey?: string;
  /** Short status at the end of the toggle row, such as a result count. */
  summary?: ReactNode;
  /** Removable selections that remain visible while the controls are collapsed. */
  activeFilters?: ActiveFilter[];
};

const FilterPanel = ({
  children,
  collapseOnMobile = false,
  count,
  className,
  controlsClassName,
  defaultExpanded = false,
  headerActions,
  onClear,
  preferenceStorageKey,
  summary,
  activeFilters = [],
}: FilterPanelProps) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const panelId = useId();
  const summaryId = useId();
  const filterGroups = new Map<
    string,
    { label?: string; filters: ActiveFilter[] }
  >();
  for (const filter of activeFilters) {
    const key = filter.group
      ? `group:${filter.group.id}`
      : `filter:${filter.id}`;
    const group = filterGroups.get(key);
    if (group) group.filters.push(filter);
    else
      filterGroups.set(key, { label: filter.group?.label, filters: [filter] });
  }

  useEffect(() => {
    const mobileQuery = collapseOnMobile
      ? window.matchMedia("(max-width: 639px)")
      : null;

    queueMicrotask(() => {
      if (mobileQuery?.matches) {
        setExpanded(false);
        return;
      }
      if (!preferenceStorageKey) return;

      const saved = localStorage.getItem(preferenceStorageKey);
      if (saved !== null) setExpanded(saved === "true");
    });

    function handleMobileChange(event: MediaQueryListEvent) {
      if (event.matches) setExpanded(false);
    }

    mobileQuery?.addEventListener("change", handleMobileChange);
    return () => mobileQuery?.removeEventListener("change", handleMobileChange);
  }, [collapseOnMobile, preferenceStorageKey]);

  const toggle = (
    <button
      type="button"
      aria-expanded={expanded}
      aria-controls={panelId}
      aria-describedby={summary ? summaryId : undefined}
      onClick={() => setExpanded((current) => !current)}
      className={`flex cursor-pointer items-center gap-2 text-left text-xs font-semibold transition hover:text-black focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none focus-visible:ring-inset dark:hover:text-white dark:focus-visible:ring-white/30 ${headerActions ? "shrink-0 rounded-xl p-1 text-black/70 dark:text-white/70" : "w-full rounded-2xl p-4 text-black/70 dark:text-white/70"}`}
    >
      <FiFilter aria-hidden />
      Filters
      {count > 0 && (
        <b className="grid h-5 min-w-5 place-items-center rounded-full bg-black px-1 text-2xs text-white dark:bg-white dark:text-black">
          {count}
        </b>
      )}
      {summary && (
        // Hidden from the name so the toggle stays "Filters"; it is the description instead.
        <span
          id={summaryId}
          aria-hidden
          className={`${headerActions ? "" : "ml-auto"} font-medium whitespace-nowrap`}
        >
          {summary}
        </span>
      )}
      <FiChevronDown
        aria-hidden
        className={`${headerActions || summary ? "" : "ml-auto"} transition-transform duration-200 motion-reduce:transition-none ${expanded ? "rotate-180" : ""}`}
      />
    </button>
  );

  return (
    <Card size="none" className={className}>
      {headerActions ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 p-3 sm:px-4">
          {toggle}
          <div className="w-full min-w-0 sm:w-auto sm:flex-1">
            {headerActions}
          </div>
        </div>
      ) : (
        toggle
      )}
      {activeFilters.length > 0 && (
        <div
          role="group"
          aria-label="Active filters"
          className="flex flex-wrap items-center gap-2 px-4 pb-4"
        >
          {Array.from(filterGroups, ([key, group]) => (
            <div
              key={key}
              role={group.label ? "group" : undefined}
              aria-label={group.label}
              className={
                group.label
                  ? "flex max-w-full min-w-0 flex-wrap items-center gap-1 rounded-2xl border border-black/10 bg-black/5 p-1 dark:border-white/10 dark:bg-white/5"
                  : "contents"
              }
            >
              {group.label && (
                <span className="px-2 py-1 text-xs font-semibold text-black/70 dark:text-white/70">
                  {group.label}:
                </span>
              )}
              {group.filters.map((filter) => (
                <FilterChip
                  key={filter.id}
                  active
                  variant="soft"
                  aria-label={`Remove filter: ${group.label ? `${group.label}: ` : ""}${filter.label}`}
                  onClick={filter.onRemove}
                  className="inline-flex max-w-full min-w-0 items-center gap-2 text-left"
                >
                  <span className="min-w-0 break-words">{filter.label}</span>
                  <FiX aria-hidden className="shrink-0" />
                </FilterChip>
              ))}
            </div>
          ))}
          {onClear && <ClearFiltersButton onClick={onClear} />}
        </div>
      )}
      <AnimatedCollapse id={panelId} open={expanded}>
        <div className="pb-4">
          <div
            className={`flex items-center gap-2 overflow-x-auto px-4 pb-1 ${controlsClassName ?? ""}`}
          >
            {children}
            {count > 0 && onClear && activeFilters.length === 0 && (
              <ClearFiltersButton onClick={onClear} />
            )}
          </div>
        </div>
      </AnimatedCollapse>
    </Card>
  );
};

export { FilterPanel };
