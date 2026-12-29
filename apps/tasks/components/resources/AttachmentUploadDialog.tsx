"use client";

import { useId } from "react";
import { Button, Input, Modal } from "@ryanmeetup/ui";
import {
  ATTACHMENT_TITLE_MAX_LENGTH,
  type AttachmentUploadDraft,
} from "@/lib/resources/attachment-upload";

export function AttachmentUploadDialog({
  drafts,
  onTitleChange,
  onCancel,
  onConfirm,
}: {
  drafts: AttachmentUploadDraft[];
  onTitleChange: (id: string, title: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const formId = useId();
  return (
    <Modal
      open={drafts.length > 0}
      setIsOpen={(open) => {
        if (!open) onCancel();
      }}
      title={drafts.length === 1 ? "Name attachment" : "Name attachments"}
      actions={
        <>
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            type="submit"
            form={formId}
            disabled={drafts.some((draft) => !draft.title.trim())}
          >
            {drafts.length === 1 ? "Attach file" : "Attach files"}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onConfirm();
        }}
      >
        {drafts.map((draft, index) => (
          <div key={draft.id} className="min-w-0 space-y-1">
            <Input
              autoFocus={index === 0}
              label={
                drafts.length === 1
                  ? "Attachment title"
                  : `Attachment ${index + 1} title`
              }
              name={`attachment-title-${draft.id}`}
              required
              maxLength={ATTACHMENT_TITLE_MAX_LENGTH}
              value={draft.title}
              onChange={(event) => onTitleChange(draft.id, event.target.value)}
              aria-describedby={`attachment-file-${draft.id}`}
            />
            <p
              id={`attachment-file-${draft.id}`}
              className="text-xs break-all text-black/70 dark:text-white/70"
            >
              {draft.file.name}
            </p>
          </div>
        ))}
      </form>
    </Modal>
  );
}
