"use client";

import { Button } from "./Button";
import { Modal } from "./Modal";

export type UnsavedChangesDialogProps = {
  open: boolean;
  pending?: boolean;
  onKeepEditing: () => void;
  onDiscard: () => void;
  onSave: () => void;
};

export function UnsavedChangesDialog({
  open,
  pending = false,
  onKeepEditing,
  onDiscard,
  onSave,
}: UnsavedChangesDialogProps) {
  return (
    <Modal
      open={open}
      setIsOpen={(next) => {
        if (!next && !pending) onKeepEditing();
      }}
      closable={!pending}
      title="Save your changes?"
      size="md"
      actions={
        <>
          <Button
            variant="secondary"
            disabled={pending}
            onClick={onKeepEditing}
          >
            Keep editing
          </Button>
          <Button variant="danger" disabled={pending} onClick={onDiscard}>
            Discard changes
          </Button>
          <Button loading={pending} loadingText="Saving..." onClick={onSave}>
            Save changes
          </Button>
        </>
      }
    >
      <p className="text-sm text-black/70 dark:text-white/70">
        You have unsaved edits. Save them before leaving, or discard them.
      </p>
    </Modal>
  );
}
