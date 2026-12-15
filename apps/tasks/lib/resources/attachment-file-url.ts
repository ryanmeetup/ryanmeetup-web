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

/** A project or category attachment, whose owning column names its kind. */
export function resourceAttachmentFileUrl(
  attachment: { id: string; file_path: string | null; url: string } & (
    { project_id: string } | { category_id: string }
  ),
) {
  return attachmentFileUrl(
    "category_id" in attachment ? "category" : "project",
    attachment,
  );
}
