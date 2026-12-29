import { IconButton, SuccessCallout } from "@ryanmeetup/ui";
import { FiAlertTriangle, FiX } from "react-icons/fi";

export type TaskEditorNoticeState =
  | { kind: "missing" }
  | { kind: "failed" }
  | { kind: "changed"; updated: string[]; kept: string[] };

const list = new Intl.ListFormat("en", { type: "conjunction" });

/** What the editor found when it checked the task after the reader returned. */
export function TaskEditorNotice({
  notice,
  onDismiss,
}: {
  notice: TaskEditorNoticeState;
  onDismiss: () => void;
}) {
  if (notice.kind === "changed" && !notice.kept.length)
    return (
      <SuccessCallout onDismiss={onDismiss}>
        This task changed while you were away. Now up to date:{" "}
        {list.format(notice.updated)}.
      </SuccessCallout>
    );

  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm leading-relaxed text-amber-950 dark:text-amber-50"
    >
      <FiAlertTriangle aria-hidden className="mt-0.5 shrink-0 text-lg" />
      <p className="min-w-0 flex-1 break-words">
        {notice.kind === "missing" ? (
          "This task was deleted, or you no longer have access to it. Your changes can’t be saved here."
        ) : notice.kind === "failed" ? (
          "We couldn’t check whether this task changed while you were away. Saving could overwrite newer changes."
        ) : (
          <>
            This task changed while you were away. You also edited{" "}
            {list.format(notice.kept)}, so saving will replace the newer version
            with yours.
            {notice.updated.length > 0 &&
              ` Now up to date: ${list.format(notice.updated)}.`}
          </>
        )}
      </p>
      <IconButton
        label="Dismiss message"
        size="sm"
        variant="plain"
        tooltip={false}
        className="-my-1 -mr-2 shrink-0"
        onClick={onDismiss}
      >
        <FiX aria-hidden className="text-lg" />
      </IconButton>
    </div>
  );
}
