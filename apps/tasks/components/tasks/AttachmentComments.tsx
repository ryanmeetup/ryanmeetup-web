"use client";

import { MetaLabel, ScrollRegion, Text } from "@ryanmeetup/ui";
import { CommentComposer } from "@/components/comments";
import type { TaskAttachment } from "@/lib/tasks/task-types";
import type { WorkspaceData } from "@/lib/workspace/workspace-types";
import { DeleteCommentDialog } from "./DeleteCommentDialog";
import { TaskCommentThreads } from "./TaskCommentThreads";
import type { TaskCommentControls } from "./useTaskComments";

/** The task's comments about one attachment, beside it in the preview. */
export function AttachmentComments({
  id,
  attachment,
  data,
  controls,
  drafts,
}: {
  id: string;
  attachment: TaskAttachment;
  data: WorkspaceData;
  controls: TaskCommentControls;
  /** Unposted text by attachment, so moving on never posts it to the wrong one. */
  drafts: Map<string, string>;
}) {
  const comments = controls.comments.filter(
    (comment) => comment.attachment_id === attachment.id,
  );

  return (
    <section
      id={id}
      aria-label={`Comments on ${attachment.name}`}
      className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-black/10 md:w-80 md:flex-none lg:w-96 dark:border-white/10"
    >
      <ScrollRegion contentClassName="!p-4 space-y-4">
        <MetaLabel as="h3">Comments on this attachment</MetaLabel>
        <CommentComposer
          key={attachment.id}
          id="attachment-comment"
          label={`Comment on ${attachment.name}`}
          placeholder="Add a comment…"
          submitLabel="Comment"
          draft={drafts.get(attachment.id)}
          onDraftChange={(body) => drafts.set(attachment.id, body)}
          onSubmit={(body) =>
            controls.add(body, { attachmentId: attachment.id })
          }
        />
        {comments.length === 0 && (
          <Text className="text-sm">No comments on this attachment yet.</Text>
        )}
        <TaskCommentThreads
          data={data}
          controls={controls}
          comments={comments}
        />
      </ScrollRegion>
      {/* Inside the preview's dialog, so confirming does not dismiss it. */}
      <DeleteCommentDialog controls={controls} />
    </section>
  );
}
