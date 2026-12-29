import {
  Button,
  DisclosureCard,
  MetaLabel,
  SkeletonBar,
  Timestamp,
} from "@ryanmeetup/ui";
import { FiActivity, FiChevronDown } from "react-icons/fi";
import {
  ActivityActorAvatar,
  ActivityChangeList,
  ActivityStatusChange,
} from "@/components/activity";
import { CountBadge } from "@/components/global";
import { profileDisplayName } from "@/lib/presentation";
import {
  taskActivityChanges,
  type TaskChangeLookups,
} from "@/lib/activity/task-change-presentation";
import { TASK_MOVE_ACTION } from "@/lib/activity/activity-events";
import { taskStatusChange } from "@/lib/activity/task-activity";
import type { TaskActivity } from "@/lib/activity/activity-types";

/** Mirrors an entry's rail, avatar, action line and timestamp. */
function TaskActivitySkeletons() {
  return [0, 1, 2].map((index) => (
    <div
      key={index}
      aria-hidden="true"
      data-task-activity-skeleton=""
      className="flex items-start gap-2 border-l-2 border-black/10 pl-3 dark:border-white/10"
    >
      <span className="flex h-5 shrink-0 items-center">
        <SkeletonBar round className="h-6 w-6" />
      </span>
      <div className="min-w-0 flex-1 space-y-2 py-0.5">
        <SkeletonBar className="h-4 w-2/3" />
        <SkeletonBar className="h-3 w-1/3" />
      </div>
    </div>
  ));
}

export function TaskActivityPanel({
  activity,
  total,
  hasMore,
  loading,
  loadingFirstPage,
  lookups,
  onLoadMore,
  pageLayout,
}: {
  activity: TaskActivity[];
  /** The whole history, counting entries not loaded yet. */
  total: number;
  hasMore: boolean;
  loading: boolean;
  /** The history is being replaced, not extended by "Load older activity". */
  loadingFirstPage: boolean;
  lookups: TaskChangeLookups;
  onLoadMore: () => void;
  pageLayout: boolean;
}) {
  const settledActivity = loadingFirstPage ? [] : activity;
  // History and pagination meet the card's edges. Collapsed, the header
  // keeps the card's padding, with no empty footer beneath it.
  return (
    <DisclosureCard
      defaultOpen={pageLayout}
      className={pageLayout ? "-mx-5 data-open:-mb-5" : ""}
      buttonClassName={`flex w-full items-center justify-between gap-3 rounded-lg py-1 text-left ${pageLayout ? "px-5" : ""} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-black/25 dark:focus-visible:ring-white/30`}
      panelClassName={pageLayout ? "pt-3" : "space-y-3 pt-3"}
      iconClassName="h-3.5 w-3.5"
      summary={
        <MetaLabel as="span" className="flex items-center gap-2">
          <FiActivity aria-hidden /> Activity
          {!loadingFirstPage && <CountBadge>{total}</CountBadge>}
        </MetaLabel>
      }
    >
      {loadingFirstPage && (
        <span className="sr-only" role="status">
          Loading task history
        </span>
      )}
      <div
        aria-busy={loading}
        // A fixed cap rather than one measured against the viewport: the
        // history scrolls inside it however tall the cards above it grow.
        className={`${pageLayout ? "max-h-[min(32rem,60dvh)] border-t px-5" : "max-h-32 border-y pr-2"} space-y-3 overflow-y-auto overscroll-contain border-black/10 py-3 dark:border-white/10`}
      >
        {loadingFirstPage && <TaskActivitySkeletons />}
        {settledActivity.map((item) => {
          const profile = lookups.profiles.find(
            (entry) => entry.id === item.actor_id,
          );
          const name = profileDisplayName(profile, "System");
          const changes = taskActivityChanges(item, lookups);
          const statusChange =
            item.action === TASK_MOVE_ACTION
              ? taskStatusChange(item, lookups.statuses)
              : null;
          return (
            <div
              key={item.id}
              className="flex items-start gap-2 border-l-2 border-black/10 pl-3 text-sm dark:border-white/10"
            >
              {/* A 24px avatar in a 20px line box centers on the first line
                  instead of hanging below it. */}
              <span className="flex h-5 shrink-0 items-center">
                <ActivityActorAvatar profile={profile} />
              </span>
              <div className="min-w-0 flex-1">
                <p>
                  <strong>{name}</strong>{" "}
                  {item.action === TASK_MOVE_ACTION
                    ? "moved the task"
                    : item.action}
                </p>
                {statusChange && (
                  <div className="mt-1 text-xs text-black/70 dark:text-white/70">
                    <ActivityStatusChange
                      from={statusChange.from}
                      to={statusChange.to}
                    />
                  </div>
                )}
                <ActivityChangeList changes={changes} className="mt-1" />
                <p className="mt-1 text-xs text-black/70 dark:text-white/70">
                  <Timestamp icon value={item.created_at} />
                </p>
              </div>
            </div>
          );
        })}
      </div>
      {hasMore && (
        <div
          className={
            pageLayout ? "border-t border-black/10 dark:border-white/10" : ""
          }
        >
          <Button
            type="button"
            variant={pageLayout ? "ghost" : "secondary"}
            fullWidth={pageLayout}
            className={
              pageLayout
                ? "rounded-none py-3 focus:ring-inset"
                : "w-full sm:w-auto"
            }
            rightIcon={pageLayout ? <FiChevronDown aria-hidden /> : undefined}
            loading={loading}
            loadingText="Loading older activity..."
            onClick={onLoadMore}
          >
            Load older activity
          </Button>
        </div>
      )}
    </DisclosureCard>
  );
}
