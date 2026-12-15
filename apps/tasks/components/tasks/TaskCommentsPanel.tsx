import { MetaLabel, SkeletonBar } from "@ryanmeetup/ui";
import Link from "next/link";
import { FiMessageSquare } from "react-icons/fi";
import { CommentComposer, CommentThreads } from "@/components/comments";
import { CountBadge } from "@/components/global";
import { withAccessPreview } from "@/lib/access/access-preview";
import { taskCommentSegments } from "@/lib/tasks/task-comment-references";
import { taskPath } from "@/lib/tasks/task-key";
import type { TaskComment, TaskReference } from "@/lib/tasks/task-types";
import type { AccessPreview, Profile } from "@/lib/workspace/workspace-types";

/** Mirrors a comment's avatar, author line, and body while they load. */
function TaskCommentSkeletons() {
  return ["w-3/4", "w-1/2"].map((width) => (
    <div
      key={width}
      aria-hidden="true"
      data-task-comment-skeleton=""
      className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 py-1"
    >
      <SkeletonBar round className="mt-0.5 h-8 w-8" />
      <div className="min-w-0 space-y-2 py-0.5">
        <SkeletonBar className="h-3.5 w-32" />
        <SkeletonBar className={`h-4 ${width}`} />
      </div>
    </div>
  ));
}

export function TaskCommentsPanel({
  taskId,
  demoMode,
  comments: loadedComments,
  loading,
  currentProfileId,
  onAdd,
  onDelete,
  onEdit,
  profiles,
  tasks,
  accessPreview,
  heading = "h3",
}: {
  taskId: string;
  demoMode: boolean;
  comments: TaskComment[];
  /** The task's comments are being fetched, so any held here may be stale. */
  loading: boolean;
  currentProfileId: string;
  onAdd: (body: string, parent?: TaskComment) => Promise<boolean>;
  onDelete: (comment: TaskComment) => void;
  onEdit: (comment: TaskComment, body: string) => Promise<boolean>;
  profiles: Profile[];
  tasks: TaskReference[];
  accessPreview?: AccessPreview;
  /** h2 where the comments are a card of their own on the task page. */
  heading?: "h2" | "h3";
}) {
  const comments = loading ? [] : loadedComments;

  return (
    <section className="space-y-4">
      <MetaLabel as={heading} className="flex items-center gap-2">
        <FiMessageSquare aria-hidden /> Comments
        {!loading && <CountBadge>{comments.length}</CountBadge>}
      </MetaLabel>
      <CommentComposer
        id="task-comment"
        label="Comment"
        placeholder="Add a comment…"
        submitLabel="Comment"
        onSubmit={(body) => onAdd(body)}
      />
      {loading && (
        <div className="space-y-3">
          <span className="sr-only" role="status">
            Loading comments
          </span>
          <TaskCommentSkeletons />
        </div>
      )}
      {comments.length > 0 && (
        <CommentThreads
          subject={{ kind: "task", id: taskId }}
          demoMode={demoMode}
          comments={comments}
          currentProfileId={currentProfileId}
          profiles={profiles}
          renderText={(text) =>
            taskCommentSegments(text, tasks).map((segment, index) =>
              segment.kind === "task" ? (
                <Link
                  key={`${segment.task.id}-${index}`}
                  className="font-semibold underline decoration-black/30 underline-offset-2 hover:decoration-black focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 dark:decoration-white/30 dark:hover:decoration-white"
                  href={withAccessPreview(
                    taskPath(segment.task),
                    accessPreview,
                  )}
                >
                  {segment.value}
                </Link>
              ) : (
                segment.value
              ),
            )
          }
          onReply={(parent, body) => onAdd(body, parent)}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      )}
    </section>
  );
}
