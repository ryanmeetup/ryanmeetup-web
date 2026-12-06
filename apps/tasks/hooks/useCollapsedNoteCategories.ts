"use client";

import { useMemo } from "react";
import { useStoredState } from "@ryanmeetup/hooks";
import { parseStringList } from "@/lib/stored-lists";

const storageKey = "ryanmeetup.tasks.collapsed-note-categories";
const noneCollapsed: string[] = [];

export function useCollapsedNoteCategories() {
  const [stored, setStored] = useStoredState(storageKey, noneCollapsed, {
    parse: parseStringList,
  });
  const collapsedCategoryIds = useMemo(() => new Set(stored), [stored]);

  const toggleCategorySection = (categoryId: string) => {
    setStored((current) =>
      current.includes(categoryId)
        ? current.filter((id) => id !== categoryId)
        : [...current, categoryId],
    );
  };

  return { collapsedCategoryIds, toggleCategorySection };
}
