"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { FiChevronDown } from "react-icons/fi";
import { AnimatedCollapse } from "./AnimatedCollapse";
import { Button } from "./Button";
import { IconButton } from "./IconButton";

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
  // Unknown until mounted; the collapse only applies below `sm`.
  const [phone, setPhone] = useState<boolean | null>(null);
  const actionsId = useId();

  useEffect(() => {
    const query = window.matchMedia("(max-width: 639px)");
    const update = () => setPhone(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return (
    <div
      role="region"
      aria-label="Selection actions"
      className={`flex flex-col rounded-xl border border-black/10 p-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 dark:border-white/10 ${className ?? ""}`}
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
          <IconButton
            label={open ? "Hide actions" : "Show actions"}
            tooltip={false}
            aria-expanded={open}
            aria-controls={actionsId}
            onClick={() => setOpen((value) => !value)}
          >
            <FiChevronDown
              aria-hidden
              className={`transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
            />
          </IconButton>
        </div>
      </div>
      <AnimatedCollapse
        id={actionsId}
        // Open until measured, so wider screens load with the actions in place
        // instead of sliding the list down under a click. A phone hides them
        // until then, so they never flash open on load.
        open={phone !== true || open}
        animate={phone !== null}
        className={`min-w-0 ${phone === null ? "max-sm:hidden" : ""}`}
      >
        {/* The gap lives inside, so a collapsed panel adds no space. */}
        <div className="flex flex-col gap-2 pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:pt-0">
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
      </AnimatedCollapse>
    </div>
  );
}
