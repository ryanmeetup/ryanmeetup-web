"use client";

import {
  Listbox,
  ListboxButton,
  ListboxOption,
  ListboxOptions,
  Transition,
} from "@headlessui/react";
import { Fragment, useCallback, useId, useState } from "react";
import type { ReactNode } from "react";
import { FiCheck, FiChevronDown, FiSearch } from "react-icons/fi";
import { AnimatedCollapse } from "./AnimatedCollapse";
import { Avatar, type AvatarProps } from "./Avatar";
import { fieldSelectButtonClasses, getFieldLabelClasses } from "./fieldStyles";
import { useDropdownSearch } from "./useDropdownSearch";
import { useProximityOptions } from "./useProximityOptions";

export type MultiSelectOption = {
  avatar?: AvatarProps;
  group?: {
    color?: string;
    label: string;
  };
  label: string;
  value: string;
};

export type MultiSelectProps = {
  label: string;
  options: MultiSelectOption[];
  value: string[];
  onChange: (value: string[]) => void;
  className?: string;
  disabled?: boolean;
  placeholder?: string;
  proximityValue?: string;
  required?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  summaryLimit?: number;
  /** A small action, such as "Assign to me", beside the field's label. */
  labelAction?: ReactNode;
};

const MultiSelect = ({
  label,
  options,
  value,
  onChange,
  className,
  disabled = false,
  placeholder = "Select options",
  proximityValue,
  required = false,
  searchable = true,
  searchPlaceholder = "Search by name...",
  summaryLimit = 2,
  labelAction,
}: MultiSelectProps) => {
  const buttonId = useId();
  const searchId = useId();
  const {
    handleInputKeyDown,
    handleOptionsKeyDown,
    inputRef,
    query,
    setQuery,
  } = useDropdownSearch();
  const { orderedOptions, setAnchorElement, setScrollElement } =
    useProximityOptions(options, proximityValue);
  const setScrollableAnchorElement = useCallback(
    (element: HTMLElement | null) => {
      setAnchorElement(element);
      setScrollElement(element);
    },
    [setAnchorElement, setScrollElement],
  );
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(
    () => new Set(),
  );
  const toggleGroup = (group: string) =>
    setCollapsedGroups((current) => {
      const next = new Set(current);
      if (!next.delete(group)) next.add(group);
      return next;
    });
  const selectedOptions = options.filter((option) =>
    value.includes(option.value),
  );
  const normalizedQuery = query.trim().toLocaleLowerCase();
  // A search looks through every group, collapsed or not.
  const isCollapsed = (group?: string) =>
    !normalizedQuery && !!group && collapsedGroups.has(group);
  const visibleOptions = normalizedQuery
    ? orderedOptions.filter((option) =>
        [option.label, option.group?.label].some((text) =>
          text?.toLocaleLowerCase().includes(normalizedQuery),
        ),
      )
    : orderedOptions;
  // Consecutive options sharing a group label render as one collapsible run.
  const optionRuns = visibleOptions.reduce<
    { group?: MultiSelectOption["group"]; options: MultiSelectOption[] }[]
  >((runs, option) => {
    const last = runs[runs.length - 1];
    if (last && last.group?.label === option.group?.label)
      last.options.push(option);
    else runs.push({ group: option.group, options: [option] });
    return runs;
  }, []);
  const renderOption = (option: MultiSelectOption, hidden = false) => (
    <ListboxOption
      key={option.value}
      value={option.value}
      // A collapsed group's options stay mounted so they can animate, but
      // disabled so arrow keys skip them.
      disabled={hidden}
      className="group flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm transition focus:outline-none data-focus:bg-black/5 data-selected:bg-black/5 data-selected:font-semibold dark:data-focus:bg-white/10 dark:data-selected:bg-white/10"
    >
      {option.avatar && (
        <Avatar
          {...option.avatar}
          size="md"
          className={`-my-1 ${option.avatar.className ?? ""}`}
        />
      )}
      <span className="min-w-0 flex-1 truncate">{option.label}</span>
      <FiCheck
        aria-hidden
        className="shrink-0 opacity-0 group-data-selected:opacity-100"
      />
    </ListboxOption>
  );
  const selectedLabels = selectedOptions.map((option) => option.label);
  const summary =
    selectedLabels.length === 0
      ? placeholder
      : selectedLabels.length <= summaryLimit
        ? selectedLabels.join(", ")
        : `${selectedLabels.slice(0, summaryLimit).join(", ")} +${selectedLabels.length - summaryLimit}`;

  return (
    <Listbox
      as="div"
      multiple
      value={value}
      onChange={onChange}
      disabled={disabled}
      className={`flex min-w-0 flex-col gap-2 ${className ?? ""}`}
    >
      <div className="flex items-center justify-between gap-3">
        <label className={getFieldLabelClasses()} htmlFor={buttonId}>
          <span>{label}</span>
          {required && <span className="shrink-0 text-red-500">*</span>}
        </label>
        {labelAction && (
          // The action is taller than the label; keep it from pushing the field down.
          <span className="-my-2 flex shrink-0">{labelAction}</span>
        )}
      </div>
      <ListboxButton
        id={buttonId}
        aria-required={required || undefined}
        onClick={() => setQuery("")}
        className={fieldSelectButtonClasses}
      >
        <span className="inline-flex min-w-0 items-center gap-2">
          {selectedOptions.some((option) => option.avatar) && (
            <span className="flex shrink-0 -space-x-1" aria-hidden>
              {selectedOptions
                .filter((option) => option.avatar)
                .slice(0, 3)
                .map((option) => (
                  <Avatar
                    key={option.value}
                    {...option.avatar}
                    size="sm"
                    className={`-my-1 ring-1 ring-white dark:ring-[#303030] ${option.avatar?.className ?? ""}`}
                  />
                ))}
            </span>
          )}
          <span
            className={`truncate ${selectedLabels.length === 0 ? "font-normal text-black/70 dark:text-white/70" : ""}`}
          >
            {summary}
          </span>
        </span>
        <FiChevronDown
          aria-hidden
          className="shrink-0 text-black/50 dark:text-white/50"
        />
      </ListboxButton>
      <Transition
        enter="transition duration-150 ease-out"
        enterFrom="translate-y-1 scale-95 opacity-0"
        enterTo="translate-y-0 scale-100 opacity-100"
        leave="transition duration-100 ease-in"
        leaveFrom="translate-y-0 scale-100 opacity-100"
        leaveTo="translate-y-1 scale-95 opacity-0"
      >
        <ListboxOptions
          ref={setScrollableAnchorElement}
          anchor="bottom start"
          onKeyDown={searchable ? handleOptionsKeyDown : undefined}
          className="z-[60] mt-2 flex max-h-80 w-[var(--button-width)] origin-top flex-col gap-1 overflow-y-auto rounded-xl border border-black/10 bg-white/95 p-1.5 text-black shadow-xl backdrop-blur focus:outline-none dark:border-white/10 dark:bg-[#181818]/95 dark:text-white"
        >
          {searchable && (
            <div className="sticky top-0 z-10 bg-white/95 p-1 backdrop-blur dark:bg-[#181818]/95">
              <label className="sr-only" htmlFor={searchId}>
                {searchPlaceholder}
              </label>
              <div className="flex h-8 items-center gap-2 rounded-lg border border-black/15 bg-white px-3 focus-within:ring-2 focus-within:ring-black/20 dark:border-white/15 dark:bg-white/10 dark:focus-within:ring-white/20">
                <FiSearch
                  aria-hidden
                  className="shrink-0 text-black/50 dark:text-white/50"
                />
                <input
                  id={searchId}
                  ref={inputRef}
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={handleInputKeyDown}
                  placeholder={searchPlaceholder}
                  className="min-w-0 flex-1 bg-transparent text-sm text-ellipsis outline-none placeholder:text-black/70 dark:placeholder:text-white/70"
                />
              </div>
            </div>
          )}
          {optionRuns.map(({ group, options: runOptions }) => {
            if (!group) return runOptions.map((option) => renderOption(option));
            const collapsed = isCollapsed(group.label);
            const selectedInGroup = collapsed
              ? selectedOptions.filter(
                  (selectedOption) =>
                    selectedOption.group?.label === group.label,
                ).length
              : 0;

            return (
              <Fragment key={`${group.label}:${runOptions[0].value}`}>
                <button
                  type="button"
                  aria-expanded={!collapsed}
                  disabled={!!normalizedQuery}
                  onClick={() => toggleGroup(group.label)}
                  onKeyDown={(event) => {
                    // Keep Enter and Space on the header instead of letting
                    // the listbox select its active option.
                    if (event.key === "Enter" || event.key === " ")
                      event.stopPropagation();
                  }}
                  className="flex w-full shrink-0 cursor-pointer items-center gap-2 rounded-t-lg border-b border-black/10 px-3 pt-2 pb-2 text-left text-2xs font-semibold tracking-caps text-black/70 uppercase transition first:pt-1 hover:text-black/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-black/20 disabled:cursor-default disabled:hover:text-black/70 dark:border-white/10 dark:text-white/70 dark:hover:text-white/80 dark:focus-visible:ring-white/20 dark:disabled:hover:text-white/70"
                >
                  {group.color && (
                    <i
                      aria-hidden
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: group.color }}
                    />
                  )}
                  <span className="min-w-0 flex-1 truncate">{group.label}</span>
                  {selectedInGroup > 0 && (
                    <span className="shrink-0 tracking-normal normal-case">
                      {selectedInGroup} selected
                    </span>
                  )}
                  {!normalizedQuery && (
                    <FiChevronDown
                      aria-hidden
                      className={`shrink-0 transition-transform duration-200 motion-reduce:transition-none ${collapsed ? "-rotate-90" : ""}`}
                    />
                  )}
                </button>
                <AnimatedCollapse open={!collapsed} className="shrink-0">
                  {/* Padding lives on an inner wrapper so the collapsed
                      height still reaches zero. */}
                  <div className="flex flex-col gap-1 pt-1">
                    {runOptions.map((option) =>
                      renderOption(option, collapsed),
                    )}
                  </div>
                </AnimatedCollapse>
              </Fragment>
            );
          })}
          {visibleOptions.length === 0 && (
            <p className="px-3 py-4 text-center text-sm text-black/70 dark:text-white/70">
              No matching options
            </p>
          )}
        </ListboxOptions>
      </Transition>
    </Listbox>
  );
};

export { MultiSelect };
