"use client";

import { useState } from "react";
import { Card, MetaLabel } from "@ryanmeetup/ui";
import { AttachmentUploadDialog } from "@/components/resources/AttachmentUploadDialog";
import type { Task } from "@/lib/tasks/task-types";
import type { WorkspaceData } from "@/lib/workspace/workspace-types";
import { AttachmentComments } from "./AttachmentComments";
import { DeleteCommentDialog } from "./DeleteCommentDialog";
import { TaskActivityPanel } from "./TaskActivityPanel";
import { TaskAttachmentsPanel } from "./TaskAttachmentsPanel";
import { TaskChecklistPanel } from "./TaskChecklistPanel";
import { TaskCommentsPanel } from "./TaskCommentsPanel";
import type { TaskDetailSections } from "./useTaskDetailSections";

/** The checklist and attachments: the work the task carries. */
export function TaskWorkCard({
  task,
  data,
  sections: { details, checklist, attachments, comments },
  className = "",
}: {
  task: Task;
  data: WorkspaceData;
  sections: TaskDetailSections;
  className?: string;
}) {
  // Kept here so text typed about an attachment survives closing the preview.
  const [commentDrafts] = useState(() => new Map<string, string>());
  return (
    <Card className={`min-w-0 space-y-6 ${className}`}>
      <MetaLabel as="h2">Task work</MetaLabel>
      <TaskChecklistPanel
        items={checklist.items}
        loading={details.loadingFirstPage}
        newItemTitle={checklist.newItemTitle}
        onAdd={() => void checklist.add()}
        onAddPasted={(pasted) => void checklist.addPasted(pasted)}
        onDelete={(item) => void checklist.remove(item)}
        onNewItemTitleChange={checklist.setNewItemTitle}
        onRename={checklist.rename}
        onReorder={(activeId, overId) =>
          void checklist.reorder(activeId, overId)
        }
        onToggle={(item) => void checklist.toggle(item)}
        saving={checklist.saving}
      />
      <TaskAttachmentsPanel
        addingUrl={attachments.addingUrl}
        attachmentUrl={attachments.url}
        attachmentTitle={attachments.title}
        attachments={attachments.attachments}
        comments={{
          open: attachments.previewComments,
          setOpen: attachments.setPreviewComments,
          countFor: (attachment) =>
            comments.comments.filter(
              (comment) => comment.attachment_id === attachment.id,
            ).length,
          render: (attachment, id) => (
            <AttachmentComments
              id={id}
              attachment={attachment}
              data={data}
              controls={comments}
              drafts={commentDrafts}
            />
          ),
        }}
        loading={details.loadingFirstPage}
        onAddUrl={() => void attachments.addUrl()}
        onAttachmentUrlChange={attachments.setUrl}
        onAttachmentTitleChange={attachments.setTitle}
        onRemove={(item) => void attachments.remove(item)}
        onUploadFiles={(files) => void attachments.upload(files)}
        previewAttachment={attachments.preview}
        setPreviewAttachment={attachments.setPreview}
        taskId={task.id}
        uploadingFiles={attachments.uploading}
      />
      <AttachmentUploadDialog {...attachments.naming} />
    </Card>
  );
}

export function TaskCommentsCard({
  data,
  sections: { details, comments, attachments },
  className = "",
}: {
  data: WorkspaceData;
  sections: TaskDetailSections;
  className?: string;
}) {
  return (
    <Card className={`min-w-0 space-y-6 !pt-5 ${className}`}>
      <TaskCommentsPanel
        data={data}
        controls={comments}
        attachments={attachments.attachments}
        loading={details.loadingFirstPage}
        onOpenAttachment={attachments.openWithComments}
        heading="h2"
      />
      {/* The preview shows its own while its comments are open. */}
      {!attachments.previewComments && (
        <DeleteCommentDialog controls={comments} />
      )}
    </Card>
  );
}

export function TaskActivityCard({
  data,
  sections: { details },
  className = "",
}: {
  data: WorkspaceData;
  sections: TaskDetailSections;
  className?: string;
}) {
  return (
    <Card className={`min-w-0 space-y-6 overflow-hidden ${className}`}>
      <TaskActivityPanel
        activity={details.activity}
        total={details.activityTotal}
        hasMore={details.hasMore}
        loading={details.loading}
        loadingFirstPage={details.loadingFirstPage}
        lookups={data}
        onLoadMore={details.loadMore}
        pageLayout
      />
    </Card>
  );
}
