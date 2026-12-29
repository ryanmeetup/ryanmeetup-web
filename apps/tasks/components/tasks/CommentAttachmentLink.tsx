import Image from "next/image";
import { FiChevronRight, FiFile, FiLink } from "react-icons/fi";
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
      title={attachment.name}
      onClick={onOpen}
      className="group mt-2 mb-2 flex max-w-full items-center gap-2.5 overflow-hidden rounded-lg border border-black/10 bg-black/[0.02] pr-2.5 text-left text-xs font-medium text-black/70 transition hover:bg-black/5 hover:text-black focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none sm:max-w-xs dark:border-white/10 dark:bg-white/[0.03] dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-white dark:focus-visible:ring-white/30"
    >
      <span className="relative grid h-10 w-10 shrink-0 place-items-center border-r border-black/10 bg-black/5 dark:border-white/10 dark:bg-white/5">
        {isImageAttachment(attachment) ? (
          <Image
            src={attachmentThumbnailUrl("task", attachment)}
            alt=""
            fill
            unoptimized
            sizes="40px"
            className="object-cover"
          />
        ) : isLinkAttachment(attachment) ? (
          <FiLink aria-hidden />
        ) : (
          <FiFile aria-hidden />
        )}
      </span>
      <span className="min-w-0 truncate">{attachment.name}</span>
      <FiChevronRight
        aria-hidden
        className="shrink-0 text-black/50 transition group-hover:text-black dark:text-white/50 dark:group-hover:text-white"
      />
    </button>
  );
}
