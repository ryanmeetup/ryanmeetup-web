"use client";

import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuButton,
  DropdownMenuItem,
  DropdownMenuItems,
  getIconButtonClasses,
  DropdownSelect,
  Modal,
  ModalActions,
  toast,
} from "@ryanmeetup/ui";
import {
  FiColumns,
  FiEdit2,
  FiFlag,
  FiLink,
  FiMoreHorizontal,
  FiUserCheck,
} from "react-icons/fi";
import type { Priority, Status, Task } from "@/lib/tasks/task-types";
import { taskEditPath, taskKey, taskPath } from "@/lib/tasks/task-key";
import { editorTriggers } from "@/components/global";
import type { Profile } from "@/lib/workspace/workspace-types";

export type TaskCardActionController = {
  pendingIds: ReadonlySet<string>;
  readOnly: boolean;
  currentProfileId: string;
  editorSurface: Profile["editor_surface"];
  statuses: Status[];
  move: (id: string, statusId: string) => Promise<void>;
  update: (
    id: string,
    change: { priority?: Priority; assignToMe?: boolean },
  ) => Promise<boolean>;
};

export function TaskCardActions({
  task,
  assignedToMe,
  controller,
  onEdit,
}: {
  task: Task;
  assignedToMe: boolean;
  controller: TaskCardActionController;
  onEdit: () => void;
}) {
  const [edit, setEdit] = useState<"status" | "priority" | null>(null);
  const [value, setValue] = useState("");
  const pending = controller.pendingIds.has(task.id);
  const disabled = pending || controller.readOnly;
  const triggers = editorTriggers(controller.editorSurface);
  async function save() {
    if (disabled) return;
    if (edit === "status") {
      setEdit(null);
      await controller.move(task.id, value);
    } else if (
      await controller.update(task.id, { priority: value as Priority })
    )
      setEdit(null);
  }
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(
        new URL(taskPath(task), window.location.origin).href,
      );
      toast.success(`${taskKey(task)} link copied.`);
    } catch {
      toast.error("The task link could not be copied.");
    }
  }
  return (
    <>
      <DropdownMenu>
        <DropdownMenuButton
          unstyled
          aria-label={`Actions for ${task.title}`}
          disabled={pending}
          className={`${getIconButtonClasses("sm", "subtle")} relative z-10`}
          onDragStart={(event) => {
            event.preventDefault();
            event.stopPropagation();
          }}
        >
          <FiMoreHorizontal aria-hidden />
        </DropdownMenuButton>
        <DropdownMenuItems>
          {!disabled && triggers.route && (
            <DropdownMenuItem.Link
              href={taskEditPath(task)}
              className={triggers.routeClassName}
            >
              <FiEdit2 aria-hidden />
              Edit task
            </DropdownMenuItem.Link>
          )}
          {triggers.dialog && (
            <DropdownMenuItem
              disabled={disabled}
              onClick={onEdit}
              className={triggers.dialogClassName}
            >
              <FiEdit2 aria-hidden />
              Edit task
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            disabled={disabled}
            onClick={() => {
              setValue(task.status_id);
              setEdit("status");
            }}
          >
            <FiColumns aria-hidden />
            Change status
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={disabled || assignedToMe}
            onClick={() =>
              void controller.update(task.id, { assignToMe: true })
            }
          >
            <FiUserCheck aria-hidden />
            {assignedToMe ? "Assigned to you" : "Assign to me"}
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={disabled}
            onClick={() => {
              setValue(task.priority);
              setEdit("priority");
            }}
          >
            <FiFlag aria-hidden />
            Set priority
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => void copyLink()}>
            <FiLink aria-hidden />
            Copy link
          </DropdownMenuItem>
        </DropdownMenuItems>
      </DropdownMenu>
      <Modal
        open={edit !== null}
        setIsOpen={(open) => {
          if (!open && !pending) setEdit(null);
        }}
        closable={!pending}
        size="sm"
        title={`${edit === "status" ? "Change status" : "Set priority"} · ${taskKey(task)}`}
        description={task.title}
        actions={
          <ModalActions
            confirmForm={`task-quick-${task.id}`}
            confirmLabel="Save changes"
            onCancel={() => setEdit(null)}
            pending={pending}
            confirmDisabled={
              disabled ||
              !value ||
              (edit === "status"
                ? value === task.status_id
                : value === task.priority)
            }
          />
        }
      >
        <form
          id={`task-quick-${task.id}`}
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <DropdownSelect
            variant="field"
            label={edit === "status" ? "Status" : "Priority"}
            required
            disabled={disabled}
            value={value}
            onChange={setValue}
            options={
              edit === "status"
                ? controller.statuses.map((status) => ({
                    label: status.name,
                    value: status.id,
                    color: status.color,
                  }))
                : (["low", "medium", "high", "urgent"] as Priority[]).map(
                    (priority) => ({
                      label: priority[0].toUpperCase() + priority.slice(1),
                      value: priority,
                    }),
                  )
            }
          />
        </form>
      </Modal>
    </>
  );
}
