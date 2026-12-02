"use client";

import { Checkbox, type CheckboxProps } from "./Checkbox";

export type SelectAllCheckboxProps = Omit<
  CheckboxProps,
  "checked" | "indeterminate" | "onChange"
> & {
  total: number;
  selectedCount: number;
  onToggleAll: () => void;
};

/** A stable select-all label and native mixed state for a filtered collection. */
export function SelectAllCheckbox({
  total,
  selectedCount,
  onToggleAll,
  disabled,
  ...props
}: SelectAllCheckboxProps) {
  return (
    <Checkbox
      aria-label={`Select all ${total}`}
      {...props}
      checked={total > 0 && selectedCount === total}
      indeterminate={selectedCount > 0 && selectedCount < total}
      disabled={disabled || total === 0}
      onChange={onToggleAll}
    />
  );
}
