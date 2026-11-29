import { ConfirmationDialog } from "@ryanmeetup/ui";
import { FiEdit2, FiTrash2 } from "react-icons/fi";
import type { EditorTriggers } from "./editor-routes";
import type { ManagementCardAction } from "./ManagementCard";

/**
 * The Edit actions for a management card: a link to the full-page editor,
 * a dialog, or both, per the viewer's editor preference.
 */
export function resourceEditActions({
  name,
  editHref,
  onEdit,
  triggers,
}: {
  name: string;
  editHref: string;
  onEdit: () => void;
  triggers: EditorTriggers;
}): ManagementCardAction[] {
  const description = `Edit “${name}”`;
  const actions: ManagementCardAction[] = [];
  if (triggers.route)
    actions.push({
      key: "edit-route",
      label: "Edit",
      description,
      icon: <FiEdit2 />,
      href: editHref,
      iconVariant: "edit",
      triggerClassName: triggers.routeClassName,
    });
  if (triggers.dialog)
    actions.push({
      key: "edit-dialog",
      label: "Edit",
      description,
      icon: <FiEdit2 />,
      onClick: onEdit,
      iconVariant: "edit",
      triggerClassName: triggers.dialogClassName,
    });
  return actions;
}

/** The Delete action for a management card. */
export function resourceDeleteAction({
  name,
  onDelete,
}: {
  name: string;
  onDelete: () => void;
}): ManagementCardAction {
  return {
    key: "delete",
    label: "Delete",
    description: `Delete “${name}”`,
    icon: <FiTrash2 />,
    onClick: onDelete,
    iconVariant: "danger",
  };
}

/** Confirms permanently deleting one project, category or similar record. */
export function ResourceDeleteDialog({
  noun,
  name,
  open,
  pending,
  onClose,
  onConfirm,
}: {
  /** Lowercase singular, e.g. "category". */
  noun: string;
  name?: string;
  open: boolean;
  pending: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <ConfirmationDialog
      open={open}
      setOpen={(nextOpen) => !nextOpen && !pending && onClose()}
      title={`Delete this ${noun}?`}
      description={`This permanently removes “${name ?? `this ${noun}`}”. This cannot be undone.`}
      confirmLabel={`Delete ${noun}`}
      pendingLabel={`Deleting ${noun}...`}
      pending={pending}
      destructive
      onConfirm={onConfirm}
    />
  );
}
