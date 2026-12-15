import { useId, useState } from "react";
import { Card, DropdownSelect, MetaLabel, Pagination } from "@ryanmeetup/ui";
import { FiChevronDown } from "react-icons/fi";
import type { Category, Project } from "@/lib/resources/resource-types";
import type { Profile } from "@/lib/workspace/workspace-types";
import type { Status, Task } from "@/lib/tasks/task-types";
import {
  resolveTaskListItems,
  TaskListCards,
  TaskListRows,
} from "./TaskListItems";
import {
  TaskListCardSkeletons,
  TaskListRowSkeletons,
} from "./TaskListSkeleton";
import { tableHeadClassName } from "@/components/global";

export type TaskListData = {
  assigneesByTask: Map<string, Set<string>>;
  categories: Map<string, Category>;
  categoriesByTask: Map<string, Set<string>>;
  profiles: Map<string, Profile>;
  projects: Map<string, Project>;
  statuses: Status[];
  tasks: Task[];
};

export type TaskListPagination = {
  page: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
};

export type TaskListSorting = {
  value: string;
  onChange: (sort: string) => void;
  onToggle: () => void;
};

export function TaskListView({
  data,
  pagination,
  sorting,
  loading,
  archived = false,
  editorSurface,
  onOpenTask,
}: {
  data: TaskListData;
  pagination: TaskListPagination;
  sorting: TaskListSorting;
  loading: boolean;
  /** The archive reads as a record: grouped by month, dated by when it closed. */
  archived?: boolean;
  /** The profile's `editor_surface`: whether a task opens its page or the dialog. */
  editorSurface?: unknown;
  /** Opens a task from a table row or a card's dialog half. */
  onOpenTask: (task: Task) => void;
}) {
  const { page, pageSize, totalCount, onPageChange, onPageSizeChange } =
    pagination;
  const {
    value: sort,
    onChange: onSortChange,
    onToggle: onToggleSort,
  } = sorting;
  const items = resolveTaskListItems(data);
  const disclosureId = useId();
  const [collapsedMonths, setCollapsedMonths] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const monthDisclosure = {
    collapsedMonths,
    idPrefix: disclosureId,
    onToggleMonth: (key: string) =>
      setCollapsedMonths((current) => {
        const next = new Set(current);
        if (next.has(key)) next.delete(key);
        else next.add(key);
        return next;
      }),
  };
  return (
    <Card size="none" className="@container overflow-hidden">
      {loading && (
        <span className="sr-only" role="status">
          Loading tasks
        </span>
      )}
      <div
        data-task-list-cards=""
        className="@min-[1400px]:hidden"
        aria-busy={loading}
      >
        <div className="flex items-center justify-between gap-3 border-b border-black/10 bg-black/[0.025] px-4 py-3 dark:border-white/10 dark:bg-white/[0.025]">
          <MetaLabel size="2xs">{archived ? "Archive" : "Tasks"}</MetaLabel>
          <DropdownSelect
            label="Sort"
            value={sort}
            onChange={onSortChange}
            options={[
              ...(archived
                ? [
                    { label: "Closed (newest first)", value: "closed" },
                    { label: "Closed (oldest first)", value: "closed-asc" },
                  ]
                : []),
              { label: "Updated", value: "updated" },
              { label: "Due", value: "due" },
              { label: "Priority", value: "priority" },
            ]}
          />
        </div>
        <div className="divide-y divide-black/5 dark:divide-white/5">
          {loading ? (
            <TaskListCardSkeletons />
          ) : (
            <TaskListCards
              items={items}
              archived={archived}
              monthDisclosure={monthDisclosure}
              editorSurface={editorSurface}
              onOpenTask={onOpenTask}
            />
          )}
        </div>
      </div>
      {/* Seven columns need 1400px of actual content space, including when the sidebar is open. */}
      <div
        data-task-list-table=""
        className="hidden overflow-x-auto @min-[1400px]:block"
        aria-busy={loading}
      >
        <table className="w-full min-w-[1400px] table-fixed text-left">
          <colgroup>
            <col className="w-[34%]" />
            <col className="w-[9%]" />
            <col className="w-[19%]" />
            <col className="w-[14%]" />
            <col className="w-[9%]" />
            <col className="w-[7%]" />
            <col className="w-[8%]" />
          </colgroup>
          <thead className={tableHeadClassName}>
            <tr>
              <th className="px-4 py-3">Task</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3">Categories</th>
              <th className="px-3 py-3">Project</th>
              <th className="px-3 py-3">Assignee</th>
              <th className="px-3 py-3">Priority</th>
              <th
                className="px-3 py-3"
                aria-sort={
                  archived
                    ? sort === "closed"
                      ? "descending"
                      : sort === "closed-asc"
                        ? "ascending"
                        : "none"
                    : sort === "due"
                      ? "ascending"
                      : "none"
                }
              >
                <button
                  type="button"
                  className="flex items-center gap-1 whitespace-nowrap uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
                  onClick={onToggleSort}
                  title={
                    archived
                      ? sort === "closed"
                        ? "Sort by closed date, oldest first"
                        : "Sort by closed date, newest first"
                      : sort === "due"
                        ? "Sort by last updated"
                        : "Sort by due date, earliest first"
                  }
                >
                  {archived ? "Closed" : "Due"}
                  <FiChevronDown
                    aria-hidden="true"
                    className={
                      archived && sort === "closed-asc" ? "rotate-180" : ""
                    }
                  />
                </button>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/5 dark:divide-white/5">
            {loading ? (
              <TaskListRowSkeletons />
            ) : (
              <TaskListRows
                items={items}
                archived={archived}
                monthDisclosure={monthDisclosure}
                onOpenTask={onOpenTask}
              />
            )}
          </tbody>
        </table>
      </div>
      <Pagination
        page={page}
        pageSize={pageSize}
        totalCount={totalCount}
        itemLabel="tasks"
        itemLabelSingular="task"
        disabled={loading}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    </Card>
  );
}
