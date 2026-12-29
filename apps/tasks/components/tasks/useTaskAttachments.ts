"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "@ryanmeetup/ui";
import { normalizeHttpUrl } from "@ryanmeetup/utils";
import { MAX_ATTACHMENT_SIZE } from "@/lib/tasks/task-attachments";
import type { NamedAttachmentFile } from "@/lib/resources/attachment-upload";
import { useAttachmentUploadNames } from "@/components/resources/useAttachmentUploadNames";
import { attachmentUrlName } from "@/lib/tasks/task-attachment-urls";
import {
  attachUrl,
  deleteAttachment,
  uploadAttachment,
} from "@/lib/tasks/task-detail-mutations";
import {
  mergeTaskAttachments,
  withTaskAttachment,
} from "@/lib/tasks/task-attachment-state";
import { useWorkspaceWrite } from "@/hooks/useWorkspaceWrite";
import { withRecordedRows } from "@/lib/activity/activity-state";
import { errorMessage } from "@/lib/presentation";
import type { TaskAttachment } from "@/lib/tasks/task-types";
import type { TaskDetailContext } from "./task-detail-context";

export function useTaskAttachments({
  task,
  data,
  demoMode,
  setData,
  recordActivity,
  pasteEnabled,
}: TaskDetailContext & { pasteEnabled: boolean }) {
  const write = useWorkspaceWrite(setData);
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [addingUrl, setAddingUrl] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreviewed] = useState<TaskAttachment | null>(null);
  const [previewComments, setPreviewComments] = useState(false);

  /** Moving between attachments keeps the comments open; closing resets them. */
  function setPreview(attachment: TaskAttachment | null) {
    setPreviewed(attachment);
    if (!attachment) setPreviewComments(false);
  }

  function openWithComments(attachment: TaskAttachment) {
    setPreviewed(attachment);
    setPreviewComments(true);
  }
  const queue = useRef<NamedAttachmentFile[]>([]);
  const draining = useRef(false);

  // A row with no file, type, size, or real URL is a stub the workspace keeps
  // for a task that has never had an attachment.
  const attachments = data.attachments.filter(
    (item) =>
      item.task_id === task.id &&
      (item.file_path ||
        item.mime_type ||
        item.size_bytes !== null ||
        item.url !== "#"),
  );

  async function addLocally(attachment: TaskAttachment) {
    setData((current) => ({
      ...current,
      attachments: mergeTaskAttachments(current.attachments, [attachment]),
    }));
    await recordActivity(`attached “${attachment.name}”`);
  }

  async function uploadOne({ file, title }: NamedAttachmentFile) {
    if (demoMode) {
      await addLocally({
        id: crypto.randomUUID(),
        task_id: task.id,
        name: title,
        url: "#",
        file_path: null,
        mime_type: file.type || null,
        size_bytes: file.size,
        created_by: data.currentProfile.id,
        created_at: new Date().toISOString(),
      });
      return;
    }
    setData(withTaskAttachment(await uploadAttachment(task.id, file, title)));
  }

  /**
   * Files that arrive while a batch is uploading join its queue rather than
   * being dropped, so a second drop or paste never disappears without a word.
   */
  async function upload(files: NamedAttachmentFile[]) {
    const valid = files.filter(({ file }) => {
      if (file.size > 0 && file.size <= MAX_ATTACHMENT_SIZE) return true;
      toast.error(`${file.name} must be between 1 byte and 10 MB.`);
      return false;
    });
    if (valid.length === 0) return;
    queue.current.push(...valid);
    if (draining.current) return;

    draining.current = true;
    setUploading(true);
    let uploaded = 0;
    for (
      let entry = queue.current.shift();
      entry;
      entry = queue.current.shift()
    ) {
      try {
        await uploadOne(entry);
        uploaded += 1;
      } catch (error) {
        // Named per file, since the rest of the batch still goes through.
        toast.error(
          error instanceof Error
            ? `${entry.file.name}: ${error.message}`
            : `${entry.file.name} could not be uploaded.`,
        );
      }
    }
    draining.current = false;
    setUploading(false);
    if (uploaded > 0)
      toast.success(
        `${uploaded} ${uploaded === 1 ? "file" : "files"} attached.`,
      );
  }

  async function addUrl() {
    if (addingUrl) return;
    const normalized = normalizeHttpUrl(url);
    if (!normalized) {
      toast.error("Enter a valid web address.");
      return;
    }
    if (attachments.some((item) => item.url === normalized)) {
      toast.error("That URL is already attached.");
      return;
    }

    setAddingUrl(true);
    try {
      if (demoMode) {
        await addLocally({
          id: crypto.randomUUID(),
          task_id: task.id,
          name: attachmentUrlName(normalized, title),
          url: normalized,
          file_path: null,
          mime_type: null,
          size_bytes: null,
          created_by: data.currentProfile.id,
          created_at: new Date().toISOString(),
        });
      } else {
        setData(
          withTaskAttachment(
            await attachUrl(task.id, normalized, title.trim() || undefined),
          ),
        );
      }
      setUrl("");
      setTitle("");
      toast.success("URL attached.");
    } catch (error) {
      toast.error(errorMessage(error, "The URL could not be attached."));
    } finally {
      setAddingUrl(false);
    }
  }

  async function remove(item: TaskAttachment) {
    if (preview?.id === item.id) setPreview(null);
    await write({
      apply: (current) => ({
        ...current,
        attachments: current.attachments.filter(
          (entry) => entry.id !== item.id,
        ),
      }),
      revert: (current) => ({
        ...current,
        attachments: mergeTaskAttachments(current.attachments, [item]),
      }),
      persist: demoMode ? undefined : () => deleteAttachment(item.id),
      reconcile:
        ({ activity }) =>
        (current) =>
          withRecordedRows({ activity }, current),
      whenFailed: "The attachment could not be removed.",
    });
  }

  const naming = useAttachmentUploadNames((files) => void upload(files));

  // Pasting a file anywhere on an open task attaches it.
  useEffect(() => {
    if (!pasteEnabled) return;
    const handlePaste = (event: ClipboardEvent) => {
      const files = Array.from(event.clipboardData?.items ?? []).flatMap(
        (item) => {
          if (item.kind !== "file") return [];
          const file = item.getAsFile();
          return file ? [file] : [];
        },
      );
      if (files.length === 0) return;
      event.preventDefault();
      naming.requestUpload(files);
    };
    document.addEventListener("paste", handlePaste);
    return () => document.removeEventListener("paste", handlePaste);
  });

  return {
    attachments,
    url,
    setUrl,
    title,
    setTitle,
    addingUrl,
    uploading,
    preview,
    setPreview,
    previewComments,
    setPreviewComments,
    openWithComments,
    upload: naming.requestUpload,
    naming,
    addUrl,
    remove,
  };
}
