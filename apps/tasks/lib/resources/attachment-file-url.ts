export const ATTACHMENT_FILE_KINDS = ["task", "project", "category"] as const;
export type AttachmentFileKind = (typeof ATTACHMENT_FILE_KINDS)[number];

/**
 * Where to open an attachment from.
 *
 * A stored file goes through `/api/attachment-files`, which signs a fresh URL
 * on every visit, so the link never expires while a page stays open. A web
 * link, an unsaved draft, or a demo stub has no stored file and keeps its own
 * URL.
 */
export function attachmentFileUrl(
  kind: AttachmentFileKind,
  attachment: { id: string; file_path: string | null; url: string },
) {
  if (!attachment.file_path) return attachment.url;
  const query = new URLSearchParams({ kind, id: attachment.id });
  return `/api/attachment-files?${query}`;
}

/** A small copy of a stored image, for lists that show it at thumbnail size. */
export function attachmentThumbnailUrl(
  kind: AttachmentFileKind,
  attachment: { id: string; file_path: string | null; url: string },
) {
  const url = attachmentFileUrl(kind, attachment);
  return attachment.file_path ? `${url}&size=thumb` : url;
}

type ResourceFile = { id: string; file_path: string | null; url: string } & (
  { project_id: string } | { category_id: string }
);

/** A resource attachment's owning column names its kind. */
const resourceKind = (attachment: ResourceFile) =>
  "category_id" in attachment ? "category" : "project";

export const resourceAttachmentFileUrl = (attachment: ResourceFile) =>
  attachmentFileUrl(resourceKind(attachment), attachment);

export const resourceAttachmentThumbnailUrl = (attachment: ResourceFile) =>
  attachmentThumbnailUrl(resourceKind(attachment), attachment);
