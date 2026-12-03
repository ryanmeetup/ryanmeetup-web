"use client";

import { Popover, PopoverButton, PopoverPanel } from "@headlessui/react";
import { Fragment, useId, useState, type ReactNode } from "react";
import { FiCheck, FiChevronDown, FiMinus, FiPlus } from "react-icons/fi";
import {
  AnimatedCollapse,
  Avatar,
  type AvatarProps,
  getFilterControlClasses,
  MetaLabel,
  stackedFilterControlClasses,
  useProximityOptions,
} from "@ryanmeetup/ui";

export type InclusionFilterOption = {
  avatar?: AvatarProps;
  /** Swatch for options that carry one of their own, such as a status. */
  color?: string | null;
  group?: {
    color?: string | null;
    icon?: ReactNode;
    label: string;
    defaultCollapsed?: boolean;
  };
  label: string;
  value: string;
};

/**
 * A filter whose options can each be included or excluded, shared by the task
 * board and the activity log.
 */
export function InclusionFilterMenu({
  label,
  emptyLabel,
  options,
  includedValues,
  excludedValues,
  onIncludedChange,
  onExcludedChange,
  proximityGroup,
  proximityValue,
  stackLabelOnMobile = false,
}: {
  label: string;
  /** Summary shown while nothing is picked. Defaults to "Any <label>". */
  emptyLabel?: string;
  options: InclusionFilterOption[];
  includedValues: string[];
  excludedValues: string[];
  onIncludedChange: (values: string[]) => void;
  onExcludedChange: (values: string[]) => void;
  proximityGroup?: string;
  proximityValue?: string;
  stackLabelOnMobile?: boolean;
}) {
  const { orderedOptions, setAnchorElement, setScrollElement } =
    useProximityOptions(options, proximityValue, proximityGroup);
  const included = new Set(includedValues);
  const excluded = new Set(excludedValues);
  const active = included.size > 0 || excluded.size > 0;
  const optionRuns = orderedOptions.reduce<
    {
      group?: InclusionFilterOption["group"];
      options: InclusionFilterOption[];
    }[]
  >((runs, option) => {
    const last = runs[runs.length - 1];
    if (last && last.group?.label === option.group?.label)
      last.options.push(option);
    else runs.push({ group: option.group, options: [option] });
    return runs;
  }, []);
  const summary = active
    ? [
        included.size ? `${included.size} included` : "",
        excluded.size ? `${excluded.size} excluded` : "",
      ]
        .filter(Boolean)
        .join(" · ")
    : (emptyLabel ?? `Any ${label.toLowerCase()}`);

  function include(value: string) {
    onIncludedChange(
      included.has(value)
        ? includedValues.filter((item) => item !== value)
        : [...includedValues, value],
    );
    if (excluded.has(value))
      onExcludedChange(excludedValues.filter((item) => item !== value));
  }

  function exclude(value: string) {
    onExcludedChange(
      excluded.has(value)
        ? excludedValues.filter((item) => item !== value)
        : [...excludedValues, value],
    );
    if (included.has(value))
      onIncludedChange(includedValues.filter((item) => item !== value));
  }

  return (
    <Popover className="relative min-w-0 shrink-0">
      <PopoverButton
        className={`${getFilterControlClasses(active)} ${stackLabelOnMobile ? `w-full ${stackedFilterControlClasses}` : ""}`}
      >
        <span className="text-black/70 dark:text-white/70">{label}</span>
        <span className="min-w-0 truncate">{summary}</span>
        <FiChevronDown
          aria-hidden
          className={`${stackLabelOnMobile ? "ml-auto" : ""} text-black/50 dark:text-white/50`}
        />
      </PopoverButton>
      <PopoverPanel
        ref={setAnchorElement}
        anchor={{ to: "bottom start", padding: 16 }}
        className={`z-50 mt-2 max-w-[calc(100vw-2rem)] rounded-xl border border-black/10 bg-white/95 p-2 text-black shadow-xl backdrop-blur dark:border-white/10 dark:bg-[#181818]/95 dark:text-white ${stackLabelOnMobile ? "w-[var(--button-width)] lg:w-80" : "w-80"}`}
      >
        <MetaLabel as="div" size="2xs" className="flex items-center px-2 pb-2">
          <span className="flex-1">{label}</span>
          <span className="w-16 text-center">Include</span>
          <span className="w-16 text-center">Exclude</span>
        </MetaLabel>
        <div ref={setScrollElement} className="max-h-64 overflow-y-auto">
          {optionRuns.map(({ group, options: runOptions }) => (
            <InclusionFilterGroup
              key={`${group?.label ?? ""}:${runOptions[0].value}`}
              group={group}
            >
              {runOptions.map((option) => {
                const accessibleLabel = option.group
                  ? `${option.group.label}: ${option.label}`
                  : option.label;

                return (
                  <div
                    key={option.value}
                    className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-black/5 dark:hover:bg-white/10"
                  >
                    {option.avatar && <Avatar {...option.avatar} size="sm" />}
                    {option.color && (
                      <i
                        aria-hidden
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: option.color }}
                      />
                    )}
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">
                      {option.label}
                    </span>
                    <button
                      type="button"
                      aria-label={`${included.has(option.value) ? "Stop including" : "Include"} ${accessibleLabel}`}
                      aria-pressed={included.has(option.value)}
                      onClick={() => include(option.value)}
                      className="grid h-8 w-16 place-items-center rounded-md border border-transparent text-black/70 transition hover:bg-black/10 hover:text-black focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none aria-pressed:border-emerald-500/30 aria-pressed:bg-emerald-500/15 aria-pressed:text-emerald-700 dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-white dark:focus-visible:ring-white/30 dark:aria-pressed:text-emerald-300"
                    >
                      {included.has(option.value) ? <FiCheck /> : <FiPlus />}
                    </button>
                    <button
                      type="button"
                      aria-label={`${excluded.has(option.value) ? "Stop excluding" : "Exclude"} ${accessibleLabel}`}
                      aria-pressed={excluded.has(option.value)}
                      onClick={() => exclude(option.value)}
                      className="grid h-8 w-16 place-items-center rounded-md border border-transparent text-black/70 transition hover:bg-black/10 hover:text-black focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none aria-pressed:border-red-500/30 aria-pressed:bg-red-500/15 aria-pressed:text-red-700 dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-white dark:focus-visible:ring-white/30 dark:aria-pressed:text-red-300"
                    >
                      <FiMinus />
                    </button>
                  </div>
                );
              })}
            </InclusionFilterGroup>
          ))}
        </div>
      </PopoverPanel>
    </Popover>
  );
}

function InclusionFilterGroup({
  group,
  children,
}: {
  group: InclusionFilterOption["group"];
  children: ReactNode;
}) {
  const panelId = useId();
  const [expanded, setExpanded] = useState(!group?.defaultCollapsed);
  if (!group) return <>{children}</>;

  const heading = (
    <>
      {group.icon}
      {group.color && (
        <i
          aria-hidden
          className="h-2 w-2 shrink-0 rounded-full"
          style={{ backgroundColor: group.color }}
        />
      )}
      <MetaLabel
        as="span"
        size="2xs"
        className="min-w-0 flex-1 truncate group-hover:text-black dark:group-hover:text-white"
      >
        {group.label}
      </MetaLabel>
    </>
  );
  const headingClasses =
    "mt-2 mb-1 flex items-center gap-2 border-b border-black/10 px-2 pb-2 first:mt-0 dark:border-white/10";

  return (
    <Fragment>
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={() => setExpanded((current) => !current)}
        className={`${headingClasses} group w-full rounded-none bg-transparent pt-2 text-left text-xs text-black/70 transition-colors hover:text-black focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black/70 dark:text-white/70 dark:hover:text-white dark:focus-visible:outline-white/70`}
      >
        {heading}
        <FiChevronDown
          aria-hidden
          className={`shrink-0 transition-transform duration-200 motion-reduce:transition-none ${expanded ? "" : "-rotate-90"}`}
        />
      </button>
      <AnimatedCollapse id={panelId} open={expanded}>
        {children}
      </AnimatedCollapse>
    </Fragment>
  );
}
