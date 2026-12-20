"use client";

import { DropdownSelect } from "@ryanmeetup/ui";
import type { Category } from "@/lib/resources/resource-types";

/**
 * A note's category, blank for uncategorized. Archived categories are offered
 * only when the note already sits in one, so editing never drops it silently.
 */
export function NoteCategorySelect({
  categories,
  value,
  onChange,
  disabled,
}: {
  categories: Category[];
  value: string;
  onChange: (categoryId: string) => void;
  disabled?: boolean;
}) {
  return (
    <DropdownSelect
      variant="field"
      label="Category"
      value={value}
      onChange={onChange}
      options={[
        { label: "Uncategorized", value: "" },
        ...categories
          .filter((category) => !category.archived_at || category.id === value)
          .map((category) => ({
            label: category.name,
            value: category.id,
            color: category.color,
          })),
      ]}
      disabled={disabled}
    />
  );
}
