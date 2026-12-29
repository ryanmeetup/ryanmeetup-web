"use client";

import { useState } from "react";
import { toast } from "@ryanmeetup/ui";
import { MAX_ATTACHMENT_SIZE } from "@/lib/tasks/task-attachments";
import {
  ATTACHMENT_TITLE_MAX_LENGTH,
  type AttachmentUploadDraft,
} from "@/lib/resources/attachment-upload";

export function useAttachmentUploadNames(
  onUpload: (files: AttachmentUploadDraft[]) => void,
) {
  const [drafts, setDrafts] = useState<AttachmentUploadDraft[]>([]);

  function requestUpload(files: File[]) {
    const valid = files.filter((file) => {
      if (file.size > 0 && file.size <= MAX_ATTACHMENT_SIZE) return true;
      toast.error(`${file.name} must be between 1 byte and 10 MB.`);
      return false;
    });
    setDrafts((current) => [
      ...current,
      ...valid.map((file) => ({
        id: crypto.randomUUID(),
        file,
        title: file.name.slice(0, ATTACHMENT_TITLE_MAX_LENGTH),
      })),
    ]);
  }

  return {
    drafts,
    requestUpload,
    onTitleChange: (id: string, title: string) =>
      setDrafts((current) =>
        current.map((draft) => (draft.id === id ? { ...draft, title } : draft)),
      ),
    onCancel: () => setDrafts([]),
    onConfirm: () => {
      if (!drafts.length || drafts.some((draft) => !draft.title.trim())) return;
      setDrafts([]);
      onUpload(
        drafts.map((draft) => ({ ...draft, title: draft.title.trim() })),
      );
    },
  };
}
