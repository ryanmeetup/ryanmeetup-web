"use client";

import { useId, useState, type ReactNode } from "react";
import { FiChevronDown } from "react-icons/fi";
import { Button } from "./Button";

export type SelectionActionsProps = {
  total: number;
  selectedCount: number;
  scope: string;
  disabled?: boolean;
  onClear: () => void;
  children: ReactNode;
  className?: string;
};

/**
 * Keep collection actions visible, with their availability driven by
 * selection. On phones the stacked actions start collapsed behind a toggle so
 * they do not push the list off screen; from `sm` they are always shown.
 */
export function SelectionActions({
  total,
  selectedCount,
  scope,
  disabled,
  onClear,
  children,
  className,
}: SelectionActionsProps) {
  const [open, setOpen] = useState(false);
  const actionsId = useId();
  return (
    <div
      role="region"
      aria-label="Selection actions"
      className={`flex flex-col gap-3 rounded-xl border border-black/10 p-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between dark:border-white/10 ${className ?? ""}`}
    >
      <div className="flex min-w-0 items-start justify-between gap-3">
        <div className="min-w-0">
          <p role="status" className="text-sm font-semibold">
            {selectedCount} of {total} selected
          </p>
          <p className="mt-1 text-xs text-black/70 dark:text-white/70">
            {scope}
          </p>
        </div>
        <div className="shrink-0 sm:hidden">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            aria-expanded={open}
            aria-controls={actionsId}
            rightIcon={
              <FiChevronDown
                aria-hidden
                className={`transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
              />
            }
            onClick={() => setOpen((value) => !value)}
          >
            {open ? "Hide actions" : "Actions"}
          </Button>
        </div>
      </div>
      <div
        id={actionsId}
        className={`${open ? "flex" : "hidden"} min-w-0 flex-col gap-2 sm:flex sm:flex-row sm:flex-wrap sm:items-center`}
      >
        {children}
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={disabled || selectedCount === 0}
          className="w-full sm:w-auto"
          onClick={onClear}
        >
          Clear selection
        </Button>
      </div>
    </div>
  );
}
