"use client";

import { useEffect, useRef, useState, type SetStateAction } from "react";
import { toast } from "@ryanmeetup/ui";
import type { Task } from "@/lib/tasks/task-types";
import type { WorkspaceData } from "@/lib/workspace/workspace-types";
import type {
  createTaskMutationService,
  SavedTask,
  TaskDraft,
} from "@/lib/tasks/task-mutations";
import {
  editTaskDraft,
  emptyNewTaskDetails,
  emptyTaskDraft,
} from "@/lib/tasks/task-draft-factory";
import type { NewTaskDetailsDraft } from "@/lib/tasks/task-types";
import {
  deleteTaskDraft,
  draftSavedStatus,
  hasDraftAutosaveContent,
  hasDraftContent,
  saveTaskDraft,
  taskDraftAutosaveDelayMs,
} from "@/lib/tasks/task-drafts";
import { errorMessage } from "@/lib/presentation";
import { taskDraftValidationMessage } from "@/lib/tasks/task-draft-validation";
import { persistNewTaskDetails } from "@/lib/tasks/new-task-details";
import { taskKey, taskPath } from "@/lib/tasks/task-key";

type MutationService = ReturnType<typeof createTaskMutationService>;

export type TaskEditorController = ReturnType<typeof useTaskEditorController>;

export function useTaskEditorController({
  initialEditing,
  initialData,
  data,
  setData,
  demoMode,
  mutations,
  assigneesByTask,
  categoriesByTask,
  defaults,
  afterSave,
}: {
  initialEditing: Task | null;
  initialData: WorkspaceData;
  data: WorkspaceData;
  setData: React.Dispatch<React.SetStateAction<WorkspaceData>>;
  demoMode: boolean;
  mutations: MutationService;
  assigneesByTask: Map<string, Set<string>>;
  categoriesByTask: Map<string, Set<string>>;
  defaults: {
    statusId: string;
    categoryIds: string[];
    projectId: string | null;
    assigneeIds: string[];
    priority: TaskDraft["priority"];
  };
  afterSave: (
    saved: SavedTask,
    outcome: { editing: boolean; createAnother: boolean; leaving: boolean },
  ) => void | Promise<void>;
}) {
  const [open, setOpen] = useState(Boolean(initialEditing));
  const [detailsOpen, setDetailsOpen] = useState(
    Boolean(initialEditing) &&
      initialData.currentProfile.task_details_open_by_default,
  );
  const [editing, setEditing] = useState<Task | null>(initialEditing);
  const [draft, setDraftState] = useState<TaskDraft>(() =>
    initialEditing
      ? editTaskDraft(
          initialEditing,
          initialData.taskCategories
            .filter((row) => row.task_id === initialEditing.id)
            .map((row) => row.category_id),
          initialData.taskAssignees
            .filter((row) => row.task_id === initialEditing.id)
            .map((row) => row.profile_id),
        )
      : emptyTaskDraft(defaults.statusId, initialData.currentProfile),
  );
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [details, setDetails] =
    useState<NewTaskDetailsDraft>(emptyNewTaskDetails);
  const [createAnother, setCreateAnother] = useState(false);
  const [duplicatedFrom, setDuplicatedFrom] = useState<Task | null>(null);
  const draftId = useRef<string | null>(null);
  const touched = useRef(false);
  const saveInFlight = useRef(false);

  function setDraft(next: SetStateAction<TaskDraft>) {
    touched.current = true;
    setDraftState(next);
  }

  function setTaskDetails(next: SetStateAction<NewTaskDetailsDraft>) {
    touched.current = true;
    setDetails(next);
  }

  useEffect(() => {
    if (
      !open ||
      saving ||
      editing ||
      !touched.current ||
      !hasDraftAutosaveContent(draft, details)
    )
      return;
    const timer = window.setTimeout(() => {
      const saved = saveTaskDraft(
        data.currentProfile.id,
        draft,
        draftId.current ?? undefined,
        details,
      );
      draftId.current = saved.id;
      toast.success(draftSavedStatus("auto"), {
        id: `task-draft-autosave-${data.currentProfile.id}`,
        duration: 2500,
      });
    }, taskDraftAutosaveDelayMs);
    return () => window.clearTimeout(timer);
  }, [data.currentProfile.id, details, draft, editing, open, saving]);

  function openCreate(statusId = defaults.statusId) {
    setMessage("");
    setEditing(null);
    setDuplicatedFrom(null);
    setDetailsOpen(data.currentProfile.task_details_open_by_default);
    setCreateAnother(false);
    draftId.current = null;
    setDetails(emptyNewTaskDetails());
    touched.current = false;
    const blank = emptyTaskDraft(statusId, data.currentProfile);
    setDraftState({
      ...blank,
      category_ids:
        defaults.categoryIds.length === 1 ? [...defaults.categoryIds] : [],
      project_id: defaults.projectId,
      // A filtered assignee is an explicit choice; the profile preference is
      // only the fallback when the view is not narrowed to one person.
      assignee_ids: defaults.assigneeIds.length
        ? [...defaults.assigneeIds]
        : blank.assignee_ids,
      priority: defaults.priority,
    });
    setOpen(true);
  }

  function openEdit(task: Task) {
    setMessage("");
    setEditing(task);
    setDuplicatedFrom(null);
    setDetailsOpen(data.currentProfile.task_details_open_by_default);
    setCreateAnother(false);
    draftId.current = null;
    setDraftState(
      editTaskDraft(
        task,
        categoriesByTask.get(task.id) ?? [],
        assigneesByTask.get(task.id) ?? [],
      ),
    );
    setOpen(true);
  }

  /** The open task was reread from the server, and the form already merged it. */
  function acceptReloadedTask(saved: SavedTask) {
    setEditing((current) =>
      current?.id === saved.task.id ? saved.task : current,
    );
    mutations.applySaved(saved, true);
  }

  /**
   * Turn the open edit dialog into a new task carrying the same fields, edits
   * included. Nothing is written until the copy is created, so the original is
   * untouched if the dialog is closed.
   */
  function openDuplicate() {
    if (!editing) return;
    setMessage("");
    setDuplicatedFrom(editing);
    setEditing(null);
    setCreateAnother(false);
    draftId.current = null;
    setDetails(emptyNewTaskDetails());
    touched.current = false;
    setDraftState((current) => ({
      ...current,
      assignee_ids: [...current.assignee_ids],
      category_ids: [...current.category_ids],
      category_tags: { ...current.category_tags },
    }));
    setOpen(true);
  }

  function saveAsDraft() {
    if (!hasDraftContent(draft, details)) {
      toast.error("Add a title or a few details before saving a draft.");
      return;
    }
    const saved = saveTaskDraft(
      data.currentProfile.id,
      draft,
      draftId.current ?? undefined,
      details,
    );
    draftId.current = saved.id;
    toast.success(draftSavedStatus("manual"));
    setOpen(false);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    await save();
  }

  async function save(onSaved?: () => void) {
    if (saveInFlight.current) return false;
    const validationMessage = taskDraftValidationMessage(draft, {
      statuses: data.statuses,
      currentStatusId: editing?.status_id ?? null,
    });
    if (validationMessage) {
      setMessage(validationMessage);
      queueMicrotask(() => setOpen(true));
      return false;
    }
    setMessage("");
    saveInFlight.current = true;
    setSaving(true);
    try {
      const saved = await mutations.save(draft, editing);
      mutations.applySaved(saved, Boolean(editing));
      let detailFailures = 0;
      if (!editing) {
        detailFailures = await persistNewTaskDetails({
          taskId: saved.task.id,
          draft: details,
          demoMode,
          setData,
        });
        setDetails(emptyNewTaskDetails());
      }
      if (!editing && draftId.current) {
        deleteTaskDraft(data.currentProfile.id, draftId.current);
        draftId.current = null;
      }
      await afterSave(saved, {
        editing: Boolean(editing),
        createAnother: !editing && createAnother,
        leaving: Boolean(onSaved),
      });
      if (!editing && createAnother) {
        touched.current = false;
        setDuplicatedFrom(null);
        setDraftState({
          ...emptyTaskDraft(draft.status_id, data.currentProfile),
          priority: draft.priority,
          category_ids: [...draft.category_ids],
          project_id: draft.project_id,
          assignee_ids: [...draft.assignee_ids],
        });
        toast.successWithLink("Task created. Add the next one:", {
          href: taskPath(saved.task),
          linkLabel: taskKey(saved.task),
        });
      } else {
        setOpen(false);
        const movedTo =
          editing &&
          data.statuses.find(
            (status) =>
              status.id === draft.status_id && status.id !== editing.status_id,
          );
        toast.successWithLink(
          movedTo
            ? `Task moved to ${movedTo.name}:`
            : editing
              ? "Task updated:"
              : "Task created:",
          {
            href: taskPath(saved.task),
            linkLabel: taskKey(saved.task),
          },
        );
      }
      if (detailFailures > 0)
        toast.error(
          `${detailFailures} ${detailFailures === 1 ? "task detail" : "task details"} could not be added${createAnother ? "." : ". Open the task to retry."}`,
        );
      onSaved?.();
      return true;
    } catch (error) {
      const nextMessage = errorMessage(error, "The task could not be saved.");
      setMessage(nextMessage);
      return false;
    } finally {
      saveInFlight.current = false;
      setSaving(false);
    }
  }

  return {
    modal: { open, setOpen, detailsOpen, setDetailsOpen },
    form: { draft, setDraft, saving, message, onSubmit: submit, onSave: save },
    mode: editing
      ? ({ kind: "edit", task: editing } as const)
      : ({
          kind: "create",
          duplicatedFrom,
          createAnother,
          setCreateAnother,
          details,
          setDetails: setTaskDetails,
          onSaveDraft: saveAsDraft,
        } as const),
    editing,
    openCreate,
    openEdit,
    openDuplicate,
    acceptReloadedTask,
  };
}
