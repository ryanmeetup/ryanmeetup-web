"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { CommentThreads } from "@/components/comments";
import { withAccessPreview } from "@/lib/access/access-preview";
import { taskCommentSegments } from "@/lib/tasks/task-comment-references";
import { taskPath } from "@/lib/tasks/task-key";
import type { TaskComment } from "@/lib/tasks/task-types";
import type { WorkspaceData } from "@/lib/workspace/workspace-types";
import type { TaskCommentControls } from "./useTaskComments";

/** Task comments with their task keys linked, on the page or in the preview. */
export function TaskCommentThreads({
  data,
  controls,
  comments,
  renderAbout,
}: {
  data: WorkspaceData;
  controls: TaskCommentControls;
  /** The ones to show, which may be only those about one attachment. */
  comments: TaskComment[];
  renderAbout?: (comment: TaskComment) => ReactNode;
}) {
  if (comments.length === 0) return null;
  return (
    <CommentThreads
      reactions={controls.reactions}
      comments={comments}
      currentProfileId={data.currentProfile.id}
      profiles={data.profiles}
      renderAbout={renderAbout}
      renderText={(text) =>
        taskCommentSegments(text, data.taskReferences ?? data.tasks).map(
          (segment, index) =>
            segment.kind === "task" ? (
              <Link
                key={`${segment.task.id}-${index}`}
                className="font-semibold underline decoration-black/30 underline-offset-2 hover:decoration-black focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 dark:decoration-white/30 dark:hover:decoration-white"
                href={withAccessPreview(
                  taskPath(segment.task),
                  data.accessPreview,
                )}
              >
                {segment.value}
              </Link>
            ) : (
              segment.value
            ),
        )
      }
      onReply={(parent, body) => controls.add(body, { parent })}
      onEdit={controls.edit}
      onDelete={controls.setPendingDelete}
    />
  );
}
