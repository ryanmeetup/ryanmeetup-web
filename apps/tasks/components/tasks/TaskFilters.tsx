import { FilterPanel } from "@ryanmeetup/ui";
import type { ReactNode } from "react";
import type { Category, Project } from "@/lib/resources/resource-types";
import type { Priority, Status } from "@/lib/tasks/task-types";
import type { Profile } from "@/lib/workspace/workspace-types";
import { filterPanelsExpandedPreferenceKey } from "@/lib/user-preferences";
import {
  InclusionFilterMenu,
  type InclusionFilterOption,
} from "@/components/global";
import { profileDisplayName } from "@/lib/presentation";
import {
  currentFavoriteProjectIds,
  sortFavoriteProjectsFirst,
} from "@/lib/resources/project-sort";
import {
  favoriteProjectsGroupLabel,
  projectOptionGroup,
} from "@/components/projects";
import { categoryTagFilterValue } from "@/lib/tasks/task-filter-values";
import { isClosedProjectStatus } from "@/lib/resources/project-status";

const priorities: Priority[] = ["low", "medium", "high", "urgent"];

export type TaskFilterKey =
  | "assignee"
  | "reporter"
  | "project"
  | "status"
  | "priority"
  | "dueWithin"
  | "tag";

type InclusionSelection = { included: string[]; excluded: string[] };

export type TaskFilterOptions = {
  categories: Category[];
  currentProfileId: string;
  favoriteProjectIds: string[];
  profiles: Profile[];
  projects: Project[];
  statuses: Status[];
};

export type TaskFilterController = {
  count: number;
  categories: InclusionSelection;
  selections: Record<TaskFilterKey, InclusionSelection>;
  clear: () => void;
  setCategories: (kind: "included" | "excluded", values: string[]) => void;
  setSelection: (
    filter: TaskFilterKey,
    kind: "included" | "excluded",
    values: string[],
  ) => void;
};

export function TaskFilters({
  options,
  controller,
  headerActions,
}: {
  options: TaskFilterOptions;
  controller: TaskFilterController;
  headerActions?: ReactNode;
}) {
  const { categories, currentProfileId, profiles, projects, statuses } =
    options;
  const currentFavoriteIds = currentFavoriteProjectIds(
    projects,
    options.favoriteProjectIds,
  );
  const favoriteProjectIds = new Set(currentFavoriteIds);
  const sortedProjects = sortFavoriteProjectsFirst(
    projects,
    currentFavoriteIds,
  );
  const {
    count,
    categories: categorySelection,
    selections,
    clear,
    setCategories,
    setSelection,
  } = controller;

  const people = profiles.map((profile) => ({
    avatar: { name: profileDisplayName(profile), src: profile.avatar_url },
    label: profileDisplayName(profile),
    value: profile.id,
  }));
  const definitions: {
    key: TaskFilterKey | "category";
    label: string;
    emptyLabel: string;
    options: InclusionFilterOption[];
    proximityValue?: string;
    proximityGroup?: string;
    searchPlaceholder?: string;
  }[] = [
    {
      key: "assignee",
      label: "Assignee",
      emptyLabel: "Anyone",
      proximityValue: currentProfileId,
      options: [{ label: "Unassigned", value: "unassigned" }, ...people],
    },
    {
      key: "category",
      label: "Category",
      emptyLabel: "Any category",
      options: categories.map((category) => ({
        label: `${category.name}${category.archived_at ? " (archived)" : ""}`,
        value: category.id,
        color: category.color,
      })),
    },
    {
      key: "tag",
      label: "Tags",
      emptyLabel: "All tags",
      searchPlaceholder: "Search by tag or category...",
      options: categories.flatMap((category) =>
        category.tags.map((tag) => ({
          group: { color: category.color, label: category.name },
          label: tag,
          value: categoryTagFilterValue({ categoryId: category.id, tag }),
        })),
      ),
    },
    {
      key: "reporter",
      label: "Reported by",
      emptyLabel: "Anyone",
      proximityValue: currentProfileId,
      options: people,
    },
    {
      key: "project",
      label: "Project",
      emptyLabel: "All projects",
      proximityGroup: favoriteProjectsGroupLabel,
      options: [
        {
          group: projectOptionGroup(false),
          label: "No project",
          value: "none",
        },
        ...sortedProjects
          .filter((project) => !isClosedProjectStatus(project.status))
          .map((item) => ({
            group: projectOptionGroup(favoriteProjectIds.has(item.id)),
            label: item.name,
            value: item.id,
          })),
        ...sortedProjects
          .filter((project) => isClosedProjectStatus(project.status))
          .map((item) => ({
            group: { label: "Closed projects", defaultCollapsed: true },
            label: item.name,
            value: item.id,
          })),
      ],
    },
    {
      key: "status",
      label: "Status",
      emptyLabel: "All statuses",
      options: statuses.map((item) => ({
        label: item.name,
        color: item.color,
        value: item.id,
      })),
    },
    {
      key: "priority",
      label: "Priority",
      emptyLabel: "All priorities",
      options: priorities.map((item) => ({
        label: item[0].toUpperCase() + item.slice(1),
        value: item,
      })),
    },
    {
      key: "dueWithin",
      label: "Due date",
      emptyLabel: "Any time",
      options: [
        { label: "Overdue", value: "overdue" },
        { label: "Next 7 days", value: "7" },
        { label: "Next 14 days", value: "14" },
        { label: "Next 30 days", value: "30" },
      ],
    },
  ];
  const selectionFor = (key: TaskFilterKey | "category") =>
    key === "category" ? categorySelection : selections[key];
  const update = (
    key: TaskFilterKey | "category",
    kind: "included" | "excluded",
    values: string[],
  ) => {
    if (key === "category") setCategories(kind, values);
    else setSelection(key, kind, values);
  };
  const activeFilters = definitions.flatMap((definition) =>
    (["included", "excluded"] as const).flatMap((kind) =>
      selectionFor(definition.key)[kind].map((value) => {
        const option = definition.options.find((item) => item.value === value);
        const name = option
          ? `${definition.key === "tag" && option.group ? `${option.group.label}: ` : ""}${option.label}`
          : value;
        return {
          id: `${definition.key}:${kind}:${value}`,
          label: name,
          group: {
            id: `${definition.key}:${kind}`,
            label:
              kind === "excluded"
                ? `Exclude ${definition.label.toLowerCase()}`
                : definition.label,
          },
          onRemove: () =>
            update(
              definition.key,
              kind,
              selectionFor(definition.key)[kind].filter(
                (item) => item !== value,
              ),
            ),
        };
      }),
    ),
  );

  return (
    <FilterPanel
      collapseOnMobile
      count={count}
      headerActions={headerActions}
      className="mb-6"
      controlsClassName="grid grid-cols-1 gap-3 overflow-visible sm:grid-cols-2 lg:flex lg:gap-2 lg:overflow-x-auto"
      onClear={clear}
      activeFilters={activeFilters}
      preferenceStorageKey={filterPanelsExpandedPreferenceKey}
    >
      {definitions.map(({ key, ...definition }) => (
        <InclusionFilterMenu
          key={key}
          {...definition}
          includedValues={selectionFor(key).included}
          excludedValues={selectionFor(key).excluded}
          onIncludedChange={(values) => update(key, "included", values)}
          onExcludedChange={(values) => update(key, "excluded", values)}
          stackLabelOnMobile
        />
      ))}
    </FilterPanel>
  );
}
