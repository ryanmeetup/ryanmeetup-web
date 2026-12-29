import { ConfirmationDialog } from "@ryanmeetup/ui";
import type { TaskCommentControls } from "./useTaskComments";

export function DeleteCommentDialog({
  controls,
}: {
  controls: TaskCommentControls;
}) {
  return (
    <ConfirmationDialog
      open={Boolean(controls.pendingDelete)}
      setOpen={(open) => {
        if (!open) controls.setPendingDelete(null);
      }}
      title="Delete Comment?"
      description="This comment will be permanently removed."
      confirmLabel="Delete comment"
      pendingLabel="Deleting..."
      pending={controls.saving}
      destructive
      onConfirm={() => void controls.confirmDelete()}
    />
  );
}
