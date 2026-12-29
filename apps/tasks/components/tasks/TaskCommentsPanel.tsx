import { MetaLabel, SkeletonBar } from "@ryanmeetup/ui";
import { FiMessageSquare } from "react-icons/fi";
import { CommentComposer } from "@/components/comments";
import { CountBadge } from "@/components/global";
import type { TaskAttachment } from "@/lib/tasks/task-types";
import type { WorkspaceData } from "@/lib/workspace/workspace-types";
import { CommentAttachmentLink } from "./CommentAttachmentLink";
import { TaskCommentThreads } from "./TaskCommentThreads";
import type { TaskCommentControls } from "./useTaskComments";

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
  data,
  controls,
  attachments,
  loading,
  onOpenAttachment,
  heading = "h3",
}: {
  data: WorkspaceData;
  controls: TaskCommentControls;
  /** The task's attachments, which comments may be about. */
  attachments: TaskAttachment[];
  /** The task's comments are being fetched, so any held here may be stale. */
  loading: boolean;
  onOpenAttachment: (attachment: TaskAttachment) => void;
  /** h2 where the comments are a card of their own on the task page. */
  heading?: "h2" | "h3";
}) {
  const comments = loading ? [] : controls.comments;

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
        onSubmit={(body) => controls.add(body)}
      />
      {loading && (
        <div className="space-y-3">
          <span className="sr-only" role="status">
            Loading comments
          </span>
          <TaskCommentSkeletons />
        </div>
      )}
      <TaskCommentThreads
        data={data}
        controls={controls}
        comments={comments}
        renderAbout={(comment) => {
          const about = attachments.find(
            (item) => item.id === comment.attachment_id,
          );
          // A reply is about whatever its thread is about.
          const parent = comments.find((item) => item.id === comment.parent_id);
          return about && parent?.attachment_id !== about.id ? (
            <CommentAttachmentLink
              attachment={about}
              onOpen={() => onOpenAttachment(about)}
            />
          ) : null;
        }}
      />
    </section>
  );
}
