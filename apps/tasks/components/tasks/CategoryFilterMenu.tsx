import type { Category } from "@/lib/resources/resource-types";
import { InclusionFilterMenu } from "@/components/global";

export function CategoryFilterMenu({
  categories,
  excludedIds,
  includedIds,
  onExcludedChange,
  onIncludedChange,
  stackLabelOnMobile = false,
}: {
  categories: Category[];
  excludedIds: string[];
  includedIds: string[];
  onExcludedChange: (ids: string[]) => void;
  onIncludedChange: (ids: string[]) => void;
  stackLabelOnMobile?: boolean;
}) {
  return (
    <InclusionFilterMenu
      label="Category"
      emptyLabel="Any category"
      options={categories.map((category) => ({
        label: `${category.name}${category.archived_at ? " (archived)" : ""}`,
        value: category.id,
        color: category.color,
      }))}
      includedValues={includedIds}
      excludedValues={excludedIds}
      onIncludedChange={onIncludedChange}
      onExcludedChange={onExcludedChange}
      stackLabelOnMobile={stackLabelOnMobile}
    />
  );
}
