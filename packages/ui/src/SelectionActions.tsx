"use client";

import type { ReactNode } from "react";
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

/** Keep collection actions visible, with their availability driven by selection. */
export function SelectionActions({
  total,
  selectedCount,
  scope,
  disabled,
  onClear,
  children,
  className,
}: SelectionActionsProps) {
  return (
    <div
      role="region"
      aria-label="Selection actions"
      className={`flex flex-col gap-3 rounded-xl border border-black/10 p-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between dark:border-white/10 ${className ?? ""}`}
    >
      <div className="min-w-0">
        <p role="status" className="text-sm font-semibold">
          {selectedCount} of {total} selected
        </p>
        <p className="mt-1 text-xs text-black/70 dark:text-white/70">{scope}</p>
      </div>
      <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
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
