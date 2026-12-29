import Image from "next/image";
import { FiFile, FiLink } from "react-icons/fi";
import { attachmentThumbnailUrl } from "@/lib/resources/attachment-file-url";
import {
  isImageAttachment,
  isLinkAttachment,
} from "@/lib/tasks/task-attachments";
import type { TaskAttachment } from "@/lib/tasks/task-types";

/** Names the attachment a comment is about, and opens it. */
export function CommentAttachmentLink({
  attachment,
  onOpen,
}: {
  attachment: TaskAttachment;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={`Open ${attachment.name} with its comments`}
      onClick={onOpen}
      className="mt-1.5 flex max-w-full items-center gap-2 rounded-lg border border-black/10 p-1 pr-2.5 text-left text-xs font-semibold transition hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none dark:border-white/10 dark:hover:bg-white/10 dark:focus-visible:ring-white/30"
    >
      <span className="relative grid h-7 w-7 shrink-0 place-items-center overflow-hidden rounded bg-black/5 text-black/70 dark:bg-white/5 dark:text-white/70">
        {isImageAttachment(attachment) ? (
          <Image
            src={attachmentThumbnailUrl("task", attachment)}
            alt=""
            fill
            unoptimized
            sizes="28px"
            className="object-cover"
          />
        ) : isLinkAttachment(attachment) ? (
          <FiLink aria-hidden />
        ) : (
          <FiFile aria-hidden />
        )}
      </span>
      <span className="truncate">{attachment.name}</span>
    </button>
  );
}
