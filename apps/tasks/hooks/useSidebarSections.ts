"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useStoredState } from "@ryanmeetup/hooks";

const storageKey = "ryanmeetup.tasks.sidebar-sections";

type Sections = {
  favoritesExpanded: boolean;
  categoriesExpanded: boolean;
  projectsExpanded: boolean;
};
type Section = keyof Sections;

const defaults: Sections = {
  favoritesExpanded: true,
  categoriesExpanded: false,
  projectsExpanded: true,
};

/** Saved sections fill in the defaults, so a section added later starts at its default. */
function parseSections(stored: unknown): Sections | undefined {
  if (!stored || typeof stored !== "object") return undefined;
  const saved = stored as Partial<Record<Section, unknown>>;
  const pick = (section: Section) =>
    typeof saved[section] === "boolean"
      ? (saved[section] as boolean)
      : defaults[section];
  return {
    favoritesExpanded: pick("favoritesExpanded"),
    categoriesExpanded: pick("categoriesExpanded"),
    projectsExpanded: pick("projectsExpanded"),
  };
}

export function useSidebarSections() {
  const [sections, setSections] = useStoredState(storageKey, defaults, {
    parse: parseSections,
  });
  // The saved state arrives as the page hydrates; animating that change would
  // make sections visibly open or close on load.
  const [sectionsLoaded, setSectionsLoaded] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setSectionsLoaded(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const setter = useCallback(
    (section: Section) => (next: boolean | ((current: boolean) => boolean)) =>
      setSections((current) => ({
        ...current,
        [section]: typeof next === "function" ? next(current[section]) : next,
      })),
    [setSections],
  );
  // Stable setters: TasksSidebar lists them as effect dependencies.
  const [setFavoritesExpanded, setCategoriesExpanded, setProjectsExpanded] =
    useMemo(
      () =>
        [
          setter("favoritesExpanded"),
          setter("categoriesExpanded"),
          setter("projectsExpanded"),
        ] as const,
      [setter],
    );

  return {
    favoritesExpanded: sections.favoritesExpanded,
    setFavoritesExpanded,
    categoriesExpanded: sections.categoriesExpanded,
    setCategoriesExpanded,
    projectsExpanded: sections.projectsExpanded,
    setProjectsExpanded,
    sectionsLoaded,
  };
}
