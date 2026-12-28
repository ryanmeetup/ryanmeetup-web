"use client";

import { useState } from "react";
import { Modal, ModalActions } from "@ryanmeetup/ui";
import type { ProjectContentsChoice } from "@/lib/resources/project-deletion";
import type { Project } from "@/lib/resources/resource-types";

const choiceClasses =
  "mt-0.5 h-4 w-4 shrink-0 border-black/30 accent-black dark:border-white/30 dark:accent-white";

/**
 * Confirms deleting a project and asks what happens to the work inside it.
 * Mount it per project so each one starts on the choice that loses nothing.
 */
export function ProjectDeleteDialog({
  project,
  taskCount,
  pending,
  onClose,
  onConfirm,
}: {
  project: Project;
  taskCount: number;
  pending: boolean;
  onClose: () => void;
  onConfirm: (contents: ProjectContentsChoice) => void;
}) {
  const [contents, setContents] = useState<ProjectContentsChoice>("keep");
  const tasks = `${taskCount} ${taskCount === 1 ? "task" : "tasks"}`;
  const choices: {
    value: ProjectContentsChoice;
    label: string;
    description: string;
  }[] = [
    {
      value: "keep",
      label: "Delete only the project",
      description: `Its ${tasks} and any calendar events stay, with no project.${
        project.access_mode === "open"
          ? ""
          : " Everyone on the team will be able to see them, except tasks in a restricted category."
      }`,
    },
    {
      value: "delete",
      label: "Delete the project and everything in it",
      description: `Its ${tasks} and any calendar events are deleted too, including checklists, comments, and attachments.`,
    },
  ];

  return (
    <Modal
      open
      setIsOpen={(open) => !open && !pending && onClose()}
      title="Delete this project?"
      size="md"
      actions={
        <ModalActions
          confirmLabel={
            taskCount > 0 && contents === "delete"
              ? `Delete project and ${tasks}`
              : "Delete project"
          }
          pendingLabel="Deleting project..."
          pending={pending}
          destructive
          onCancel={onClose}
          onConfirm={() => onConfirm(contents)}
        />
      }
    >
      <p className="text-sm leading-relaxed text-black/70 dark:text-white/70">
        This permanently removes “{project.name}” and its own notes and files.
        This cannot be undone.
      </p>
      {taskCount > 0 && (
        <fieldset className="mt-4 space-y-2" disabled={pending}>
          <legend className="sr-only">What happens to its tasks</legend>
          {choices.map((choice) => (
            <label
              key={choice.value}
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-black/10 p-4 transition has-checked:border-black/40 has-checked:bg-black/[0.025] dark:border-white/10 dark:has-checked:border-white/40 dark:has-checked:bg-white/[0.035]"
            >
              <input
                type="radio"
                name="project-contents"
                value={choice.value}
                className={choiceClasses}
                checked={contents === choice.value}
                aria-describedby={`project-contents-${choice.value}`}
                onChange={() => setContents(choice.value)}
              />
              <span className="min-w-0">
                <span className="block text-sm font-semibold">
                  {choice.label}
                </span>
                <span
                  id={`project-contents-${choice.value}`}
                  className="mt-1 block text-xs text-black/70 dark:text-white/70"
                >
                  {choice.description}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
      )}
    </Modal>
  );
}
