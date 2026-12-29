import { NextResponse } from "next/server";
import { isUuid } from "@/lib/api-schema/shared";
import { databaseFailure } from "@/lib/server/api-response";
import { attachmentThumbnail } from "@/lib/server/attachment-thumbnail";
import { authorize } from "@/lib/server/auth";
import {
  ATTACHMENT_FILE_KINDS,
  type AttachmentFileKind,
} from "@/lib/resources/attachment-file-url";

export const runtime = "nodejs";

const sources: Record<AttachmentFileKind, { table: string; bucket: string }> = {
  task: { table: "task_attachments", bucket: "task-attachments" },
  project: { table: "project_attachments", bucket: "project-attachments" },
  category: {
    table: "category_attachments",
    bucket: "category-attachments",
  },
};

/** Long enough to open a large file; the redirect itself is never reused. */
const SIGNED_URL_SECONDS = 120;

/** A stored file never changes, so its thumbnail can be kept for a day. */
const THUMBNAIL_CACHE = "private, max-age=86400";

/**
 * Opens a stored attachment through a link that never expires.
 *
 * Signed storage URLs last an hour, so a page left open longer than that
 * served thumbnails and links that answered 403. Pages link here instead, and
 * each visit signs a fresh, short-lived URL. The row is read with the
 * reader's own client, so RLS decides whether they may see the file at all.
 *
 * With `size=thumb` an image answers with a small copy instead, so a list of
 * photos does not download every original. Anything that cannot be resized
 * falls through to the original.
 */
export async function GET(request: Request) {
  const authorization = await authorize();
  if ("response" in authorization) return authorization.response;

  const params = new URL(request.url).searchParams;
  const kind = params.get("kind");
  const id = params.get("id");
  if (
    !ATTACHMENT_FILE_KINDS.includes(kind as AttachmentFileKind) ||
    !id ||
    !isUuid(id)
  )
    return NextResponse.json(
      { error: "An attachment kind and id are required." },
      { status: 400 },
    );

  const source = sources[kind as AttachmentFileKind];
  const { data, error } = await authorization.supabase
    .from(source.table)
    .select("file_path")
    .eq("id", id)
    .maybeSingle<{ file_path: string | null }>();
  if (error)
    return databaseFailure(request, "attachment-file.read", error, {
      error: "The attachment could not be opened.",
    });
  if (!data?.file_path)
    return NextResponse.json(
      { error: "That attachment could not be found." },
      { status: 404 },
    );

  if (params.get("size") === "thumb") {
    const original = await authorization.supabase.storage
      .from(source.bucket)
      .download(data.file_path);
    const thumbnail =
      original.data && (await attachmentThumbnail(original.data));
    if (thumbnail)
      return new NextResponse(thumbnail, {
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control": THUMBNAIL_CACHE,
          // Another account on this browser must not reuse it.
          Vary: "Cookie",
        },
      });
  }

  const signed = await authorization.supabase.storage
    .from(source.bucket)
    .createSignedUrl(data.file_path, SIGNED_URL_SECONDS);
  if (signed.error || !signed.data?.signedUrl)
    return databaseFailure(
      request,
      "attachment-file.sign",
      signed.error ?? { message: "No signed URL was returned." },
      { error: "The attachment could not be opened." },
    );

  const response = NextResponse.redirect(signed.data.signedUrl, 302);
  // Never cached: the target expires in minutes and access can be revoked.
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
