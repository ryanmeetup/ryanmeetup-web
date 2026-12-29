"use client";

import { Card, ConfirmationDialog, MetaLabel } from "@ryanmeetup/ui";
import { AttachmentUploadDialog } from "@/components/resources/AttachmentUploadDialog";
import type { Task } from "@/lib/tasks/task-types";
import type { WorkspaceData } from "@/lib/workspace/workspace-types";
import { TaskActivityPanel } from "./TaskActivityPanel";
import { TaskAttachmentsPanel } from "./TaskAttachmentsPanel";
import { TaskChecklistPanel } from "./TaskChecklistPanel";
import { TaskCommentsPanel } from "./TaskCommentsPanel";
import type { TaskDetailSections } from "./useTaskDetailSections";

/** The checklist and attachments: the work the task carries. */
export function TaskWorkCard({
  task,
  sections: { details, checklist, attachments },
  className = "",
}: {
  task: Task;
  sections: TaskDetailSections;
  className?: string;
}) {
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
  task,
  data,
  demoMode,
  sections: { details, comments },
  className = "",
}: {
  task: Task;
  data: WorkspaceData;
  demoMode: boolean;
  sections: TaskDetailSections;
  className?: string;
}) {
  return (
    <Card className={`min-w-0 space-y-6 !pt-5 ${className}`}>
      <TaskCommentsPanel
        taskId={task.id}
        demoMode={demoMode}
        comments={comments.comments}
        loading={details.loadingFirstPage}
        currentProfileId={data.currentProfile.id}
        onAdd={comments.add}
        onDelete={comments.setPendingDelete}
        onEdit={comments.edit}
        profiles={data.profiles}
        tasks={data.taskReferences ?? data.tasks}
        accessPreview={data.accessPreview}
        heading="h2"
      />
      <ConfirmationDialog
        open={Boolean(comments.pendingDelete)}
        setOpen={(open) => {
          if (!open) comments.setPendingDelete(null);
        }}
        title="Delete Comment?"
        description="This comment will be permanently removed."
        confirmLabel="Delete comment"
        pendingLabel="Deleting..."
        pending={comments.saving}
        destructive
        onConfirm={() => void comments.confirmDelete()}
      />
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
