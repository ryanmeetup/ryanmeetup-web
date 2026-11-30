import Link from "next/link";
import { Avatar, MetaLabel, SkeletonBar } from "@ryanmeetup/ui";
import {
  FiArchive,
  FiArrowUpRight,
  FiCalendar,
  FiCheckSquare,
  FiFlag,
  FiFolder,
  FiLayers,
  FiTag,
  FiUsers,
} from "react-icons/fi";
import type { Status, Task, TaskAssignee } from "@/lib/tasks/task-types";
import type { Profile } from "@/lib/workspace/workspace-types";
import {
  ARCHIVED_SEARCH_GROUP_ORDER,
  type TaskSearchGroup,
  type TaskSearchRelatedResults,
} from "@/lib/tasks/task-search";
import { profileDisplayName } from "@/lib/presentation";
import { projectStatusDetails } from "@/lib/resources/project-status";
import { TaskKeyBadge, TaskPriorityBadge } from "@/components/tasks";
import { formatCalendarDay } from "@/lib/date-format";

type Props = {
  listboxId: string;
  isPending: boolean;
  isTooShort: boolean;
  results: Task[];
  /** Matches that have already left the board, shown beneath everything live. */
  archivedResults: Task[];
  related: TaskSearchRelatedResults;
  groupOrder: ReadonlyMap<TaskSearchGroup, number>;
  activeIndex: number;
  setActiveIndex: (index: number) => void;
  selectTask: (task: Task) => void;
  projectNames: ReadonlyMap<string, string>;
  statusesById: ReadonlyMap<string, Status>;
  profilesById: ReadonlyMap<string, Profile>;
  taskAssignees: TaskAssignee[];
  remoteTotalCount: number | null;
  allResultsHref: string;
  filterHref: (name: string, value: string) => string;
  projectHref: (
    project: TaskSearchRelatedResults["projects"][number],
  ) => string;
};

const headingClass =
  "border-y border-black/5 bg-black/[0.025] px-4 py-2 text-2xs font-semibold uppercase tracking-caps text-black/70 dark:border-white/5 dark:bg-white/[0.025] dark:text-white/70";
const linkClass =
  "block border-b border-black/5 px-4 py-3 text-sm hover:bg-black/[0.025] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-black/30 dark:border-white/5 dark:hover:bg-white/[0.04] dark:focus-visible:ring-white/40";

function GroupHeading({
  id,
  icon,
  children,
}: {
  id: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <p id={id} className={headingClass}>
      <span className="inline-flex items-center gap-1.5">
        {icon}
        {children}
      </span>
    </p>
  );
}

const skeletonRows = Array.from({ length: 5 }, (_, index) => index);

/** Fixed-height placeholder so the dropdown never shows stale matches. */
function TaskSearchSkeleton() {
  return (
    <div
      role="status"
      aria-label="Searching across your tasks"
      className="h-80 max-h-[calc(50dvh-2px)] overflow-hidden"
    >
      <p aria-hidden className={headingClass}>
        <SkeletonBar className="h-3 w-16" />
      </p>
      {skeletonRows.map((index) => (
        <div
          key={index}
          aria-hidden
          className="space-y-2 border-b border-black/5 px-4 py-3 dark:border-white/5"
        >
          <SkeletonBar className="h-4 w-3/4" />
          <div className="flex gap-3">
            <SkeletonBar className="h-3 w-20" />
            <SkeletonBar className="h-3 w-16" />
            <SkeletonBar className="h-3 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

function TaskResultItem({
  task,
  id,
  active,
  onActivate,
  onSelect,
  projectName,
  status,
  assignees,
  archived = false,
}: {
  task: Task;
  id: string;
  active: boolean;
  onActivate: () => void;
  onSelect: () => void;
  projectName?: string;
  status?: Status;
  assignees: Profile[];
  archived?: boolean;
}) {
  return (
    <button
      id={id}
      type="button"
      role="option"
      aria-selected={active}
      onMouseEnter={onActivate}
      onClick={onSelect}
      className={`grid w-full grid-cols-[minmax(0,1fr)_auto] items-start gap-3 border-b border-black/5 px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-black/30 dark:border-white/5 dark:focus-visible:ring-white/40 ${active ? "bg-black/[0.045] dark:bg-white/[0.07]" : "hover:bg-black/[0.025] dark:hover:bg-white/[0.04]"}`}
    >
      <span className="min-w-0">
        <span className="text-sm font-semibold">
          <TaskKeyBadge task={task} className="mr-2 align-middle" />
          {task.title}
        </span>
        <span className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-black/70 dark:text-white/70">
          {projectName && (
            <span className="inline-flex min-w-0 items-center gap-1">
              <FiFolder aria-hidden className="shrink-0" />
              <span className="truncate">{projectName}</span>
            </span>
          )}
          {status && (
            <span className="inline-flex items-center gap-1.5">
              <i
                aria-hidden
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: status.color }}
              />
              {status.name}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <FiFlag aria-hidden />
            <TaskPriorityBadge priority={task.priority} size="compact" />
          </span>
          {assignees.length > 0 && (
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <Avatar
                name={profileDisplayName(assignees[0])}
                src={assignees[0].avatar_url}
                size="sm"
              />
              <span className="truncate">
                {profileDisplayName(assignees[0])}
                {assignees.length > 1 ? ` +${assignees.length - 1}` : ""}
              </span>
            </span>
          )}
          {archived
            ? task.completed_at && (
                <span className="inline-flex items-center gap-1">
                  <FiArchive aria-hidden />
                  <span className="sr-only">Closed </span>
                  {formatCalendarDay(task.completed_at.slice(0, 10))}
                </span>
              )
            : task.due_date && (
                <span className="inline-flex items-center gap-1">
                  <FiCalendar aria-hidden />
                  <span className="sr-only">Due </span>
                  {formatCalendarDay(task.due_date)}
                </span>
              )}
        </span>
      </span>
      <FiArrowUpRight
        aria-hidden
        className="mt-1 text-black/50 dark:text-white/50"
      />
    </button>
  );
}

export function TaskSearchResults(props: Props) {
  const {
    listboxId,
    isPending,
    isTooShort,
    results,
    archivedResults,
    related,
    groupOrder,
    activeIndex,
    setActiveIndex,
    selectTask,
    projectNames,
    statusesById,
    profilesById,
    taskAssignees,
    remoteTotalCount,
    allResultsHref,
    filterHref,
    projectHref,
  } = props;
  const relatedCount = Object.values(related).reduce(
    (count, items) => count + items.length,
    0,
  );
  const hasResults = Boolean(
    results.length || relatedCount || archivedResults.length,
  );
  const assigneesFor = (task: Task) =>
    taskAssignees
      .filter((row) => row.task_id === task.id)
      .flatMap((row) => {
        const profile = profilesById.get(row.profile_id);
        return profile ? [profile] : [];
      });

  return (
    <div
      id={listboxId}
      role="listbox"
      aria-label="Task suggestions"
      aria-busy={isPending}
      className="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-30 max-h-[50dvh] overflow-x-hidden overflow-y-auto overscroll-contain rounded-xl border border-black/10 bg-white shadow-xl shadow-black/10 dark:border-white/10 dark:bg-[#202020] dark:shadow-black/40"
    >
      {isTooShort ? (
        <p className="px-4 py-5 text-center text-sm text-black/70 dark:text-white/70">
          Type at least 3 characters to search.
        </p>
      ) : isPending ? (
        <TaskSearchSkeleton />
      ) : (
        <div className="relative">
          <div className="flex flex-col">
            {!hasResults && (
              <p className="px-4 py-5 text-center text-sm text-black/70 dark:text-white/70">
                No matching objects found.
              </p>
            )}
            {results.length > 0 && (
              <section
                aria-labelledby={`${listboxId}-issues`}
                style={{ order: groupOrder.get("issues") }}
              >
                <GroupHeading
                  id={`${listboxId}-issues`}
                  icon={<FiCheckSquare aria-hidden />}
                >
                  Issues
                </GroupHeading>
                {results.map((task, index) => (
                  <TaskResultItem
                    key={task.id}
                    task={task}
                    id={`${listboxId}-${task.id}`}
                    active={index === activeIndex}
                    onActivate={() => setActiveIndex(index)}
                    onSelect={() => selectTask(task)}
                    projectName={
                      task.project_id
                        ? projectNames.get(task.project_id)
                        : undefined
                    }
                    status={statusesById.get(task.status_id)}
                    assignees={assigneesFor(task)}
                  />
                ))}
              </section>
            )}
            {related.projects.length > 0 && (
              <section
                aria-labelledby={`${listboxId}-projects`}
                style={{ order: groupOrder.get("projects") }}
              >
                <GroupHeading
                  id={`${listboxId}-projects`}
                  icon={<FiFolder aria-hidden />}
                >
                  Projects
                </GroupHeading>
                {related.projects.map((item) => {
                  const status = projectStatusDetails(item.status);
                  return (
                    <Link
                      key={item.id}
                      href={projectHref(item)}
                      className={linkClass}
                    >
                      <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="min-w-0 truncate font-semibold">
                          {item.name}
                        </span>
                        <MetaLabel
                          as="span"
                          size="2xs"
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-black/10 px-2 py-0.5 dark:border-white/10"
                        >
                          <span
                            aria-hidden
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: status.color }}
                          />
                          {status.label}
                        </MetaLabel>
                      </span>
                      {item.description && (
                        <span className="mt-0.5 block truncate text-xs text-black/70 dark:text-white/70">
                          {item.description}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </section>
            )}
            {related.categories.length > 0 && (
              <section
                aria-labelledby={`${listboxId}-categories`}
                style={{ order: groupOrder.get("categories") }}
              >
                <GroupHeading
                  id={`${listboxId}-categories`}
                  icon={<FiLayers aria-hidden />}
                >
                  Work groups
                </GroupHeading>
                {related.categories.map((item) => (
                  <Link
                    key={item.id}
                    href={filterHref("category", item.name)}
                    className={`${linkClass} flex items-center gap-3`}
                  >
                    <span
                      aria-hidden
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate font-semibold">{item.name}</span>
                  </Link>
                ))}
              </section>
            )}
            {related.profiles.length > 0 && (
              <section
                aria-labelledby={`${listboxId}-people`}
                style={{ order: groupOrder.get("profiles") }}
              >
                <GroupHeading
                  id={`${listboxId}-people`}
                  icon={<FiUsers aria-hidden />}
                >
                  People
                </GroupHeading>
                {related.profiles.map((item) => (
                  <Link
                    key={item.id}
                    href={filterHref("assignee", profileDisplayName(item))}
                    className={`${linkClass} flex items-center gap-3`}
                  >
                    <Avatar
                      name={profileDisplayName(item)}
                      src={item.avatar_url}
                      size="sm"
                    />
                    <span className="truncate font-semibold">
                      {profileDisplayName(item)}
                    </span>
                  </Link>
                ))}
              </section>
            )}
            {related.statuses.length > 0 && (
              <section
                aria-labelledby={`${listboxId}-statuses`}
                style={{ order: groupOrder.get("statuses") }}
              >
                <GroupHeading
                  id={`${listboxId}-statuses`}
                  icon={<FiTag aria-hidden />}
                >
                  Statuses
                </GroupHeading>
                {related.statuses.map((item) => (
                  <Link
                    key={item.id}
                    href={filterHref("status", item.name)}
                    className={`${linkClass} flex items-center gap-3`}
                  >
                    <span
                      aria-hidden
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate font-semibold">{item.name}</span>
                  </Link>
                ))}
              </section>
            )}
            {archivedResults.length > 0 && (
              <section
                aria-labelledby={`${listboxId}-archived`}
                style={{ order: ARCHIVED_SEARCH_GROUP_ORDER }}
              >
                <GroupHeading
                  id={`${listboxId}-archived`}
                  icon={<FiArchive aria-hidden />}
                >
                  Archived tasks
                </GroupHeading>
                {archivedResults.map((task, index) => (
                  <TaskResultItem
                    key={task.id}
                    task={task}
                    id={`${listboxId}-${task.id}`}
                    archived
                    active={results.length + index === activeIndex}
                    onActivate={() => setActiveIndex(results.length + index)}
                    onSelect={() => selectTask(task)}
                    projectName={
                      task.project_id
                        ? projectNames.get(task.project_id)
                        : undefined
                    }
                    status={statusesById.get(task.status_id)}
                    assignees={assigneesFor(task)}
                  />
                ))}
              </section>
            )}
            {hasResults && (
              <div className="sticky bottom-0 order-[999] flex items-center justify-between gap-3 border-t border-black/10 bg-white/95 px-4 py-2.5 text-xs text-black/70 backdrop-blur dark:border-white/10 dark:bg-[#202020]/95 dark:text-white/70">
                <span>
                  Showing {results.length + relatedCount} of{" "}
                  {(remoteTotalCount ?? results.length) + relatedCount} matches
                </span>
                {results.length > 0 && (
                  <Link
                    href={allResultsHref}
                    className="shrink-0 font-semibold text-black underline-offset-4 hover:underline focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 dark:text-white dark:focus-visible:ring-white/40"
                  >
                    View all matching issues
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
