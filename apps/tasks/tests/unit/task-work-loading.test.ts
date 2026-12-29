import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TaskAttachmentsPanel } from "@/components/tasks/TaskAttachmentsPanel";
import { TaskChecklistPanel } from "@/components/tasks/TaskChecklistPanel";
import { TaskCommentsPanel } from "@/components/tasks/TaskCommentsPanel";
import type {
  Subtask,
  TaskAttachment,
  TaskComment,
} from "@/lib/tasks/task-types";
import { demoData } from "@/lib/workspace/demo-data";

const staleItem = {
  id: "stale-item",
  task_id: "task",
  title: "A stale checklist item",
  is_completed: false,
  sort_order: 0,
  created_by: null,
  created_at: "2026-09-01T12:00:00.000Z",
} as unknown as Subtask;

const staleAttachment = {
  id: "stale-attachment",
  task_id: "task",
  name: "stale-notes.pdf",
  url: "https://example.com/stale-notes.pdf",
  file_path: "task/stale-notes.pdf",
  mime_type: "application/pdf",
  size_bytes: 1024,
  created_by: null,
  created_at: "2026-09-01T12:00:00.000Z",
} as unknown as TaskAttachment;

const staleComment = {
  id: "stale-comment",
  task_id: "task",
  parent_id: null,
  body: "A stale comment",
  created_by: "someone",
  created_at: "2026-09-01T12:00:00.000Z",
  edited_at: null,
} as unknown as TaskComment;

describe("checklist loading", () => {
  function renderPanel(loading: boolean) {
    return renderToStaticMarkup(
      createElement(TaskChecklistPanel, {
        items: [staleItem],
        loading,
        newItemTitle: "",
        onAdd: () => {},
        onAddPasted: () => {},
        onDelete: () => {},
        onNewItemTitleChange: () => {},
        onRename: async () => true,
        onReorder: () => {},
        onToggle: () => {},
        saving: false,
      }),
    );
  }

  it("replaces cached items with placeholders while the task loads", () => {
    const markup = renderPanel(true);

    expect(markup).not.toContain(staleItem.title);
    expect(markup).toContain('data-task-checklist-skeleton=""');
    expect(markup).toContain('role="status">Loading checklist</span>');
  });

  it("shows the items once loaded", () => {
    const markup = renderPanel(false);

    expect(markup).toContain(staleItem.title);
    expect(markup).not.toContain("data-task-checklist-skeleton");
  });
});

describe("attachment loading", () => {
  function renderPanel(loading: boolean) {
    return renderToStaticMarkup(
      createElement(TaskAttachmentsPanel, {
        addingUrl: false,
        attachmentUrl: "",
        attachmentTitle: "",
        attachments: [staleAttachment],
        comments: {
          open: false,
          setOpen: () => {},
          countFor: () => 0,
          render: () => null,
        },
        loading,
        onAddUrl: () => {},
        onAttachmentUrlChange: () => {},
        onAttachmentTitleChange: () => {},
        onRemove: () => {},
        onUploadFiles: () => {},
        previewAttachment: null,
        setPreviewAttachment: () => {},
        taskId: "task",
        uploadingFiles: false,
      }),
    );
  }

  it("replaces cached attachments with placeholders while the task loads", () => {
    const markup = renderPanel(true);

    expect(markup).not.toContain(staleAttachment.name);
    expect(markup).toContain("data-task-attachment-skeleton");
    expect(markup).toContain('role="status">Loading attachments</span>');
  });

  it("shows the attachments once loaded", () => {
    const markup = renderPanel(false);

    expect(markup).toContain(staleAttachment.name);
    expect(markup).not.toContain("data-task-attachment-skeleton");
  });
});

describe("comment loading", () => {
  function renderPanel(loading: boolean) {
    return renderToStaticMarkup(
      createElement(TaskCommentsPanel, {
        data: demoData,
        controls: {
          comments: [staleComment],
          reactions: { reactions: [], toggle: async () => {} },
          pendingDelete: null,
          setPendingDelete: () => {},
          saving: false,
          add: async () => true,
          edit: async () => true,
          confirmDelete: async () => {},
        },
        attachments: [],
        loading,
        onOpenAttachment: () => {},
      }),
    );
  }

  it("replaces cached comments with placeholders while the task loads", () => {
    const markup = renderPanel(true);

    expect(markup).not.toContain(staleComment.body);
    expect(markup).toContain("data-task-comment-skeleton");
    expect(markup).toContain('role="status">Loading comments</span>');
  });

  it("shows the comments once loaded", () => {
    const markup = renderPanel(false);

    expect(markup).toContain(staleComment.body);
    expect(markup).not.toContain("data-task-comment-skeleton");
  });
});
