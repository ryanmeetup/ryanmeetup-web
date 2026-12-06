"use client";

import { useMemo } from "react";
import { useStoredState } from "@ryanmeetup/hooks";
import { parseStringList } from "@/lib/stored-lists";

const storageKey = "ryanmeetup.tasks.collapsed-statuses";
const noneCollapsed: string[] = [];

export function useCollapsedStatuses() {
  const [stored, setStored] = useStoredState(storageKey, noneCollapsed, {
    parse: parseStringList,
  });
  const collapsedStatusIds = useMemo(() => new Set(stored), [stored]);

  const toggleStatusSection = (statusId: string) => {
    setStored((current) =>
      current.includes(statusId)
        ? current.filter((id) => id !== statusId)
        : [...current, statusId],
    );
  };

  const expandStatusSection = (statusId: string) => {
    setStored((current) => current.filter((id) => id !== statusId));
  };

  return {
    collapsedStatusIds,
    expandStatusSection,
    toggleStatusSection,
  };
}
