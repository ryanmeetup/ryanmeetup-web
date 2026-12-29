export const ATTACHMENT_TITLE_MAX_LENGTH = 200;

export type NamedAttachmentFile = { file: File; title: string };

export type AttachmentUploadDraft = NamedAttachmentFile & { id: string };

/** Older upload clients may omit a title and keep the original filename. */
export function attachmentFileTitle(value: unknown, filename: string) {
  if (value === null || value === undefined) return filename;
  if (typeof value !== "string") return null;
  const title = value.trim();
  return title && title.length <= ATTACHMENT_TITLE_MAX_LENGTH ? title : null;
}
