"use client";

import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type FormEvent,
  type ReactNode,
  type SetStateAction,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useUnsavedChanges } from "@ryansle/shared-utils/hooks";
import {
  AnimatedCollapse,
  Button,
  Checkbox,
  DateInput,
  DropdownMenu,
  DropdownMenuButton,
  DropdownMenuItem,
  DropdownMenuItems,
  DropdownMenuSeparator,
  DropdownSelect,
  ErrorCallout,
  getFieldLabelClasses,
  getIconButtonClasses,
  Input,
  ModalActions,
  MultiSelect,
  Pill,
  RichTextarea,
  ScrollRegion,
  toast,
  Tooltip,
  UnsavedChangesDialog,
} from "@ryanmeetup/ui";
import {
  FiChevronDown,
  FiCopy,
  FiEdit3,
  FiExternalLink,
  FiLink,
  FiMoreVertical,
  FiPlus,
  FiTrash2,
} from "react-icons/fi";
import type { Priority, Status, Task } from "@/lib/tasks/task-types";
import type { Category, Project } from "@/lib/resources/resource-types";
import type { Profile } from "@/lib/workspace/workspace-types";
import type { SavedTask, TaskDraft } from "@/lib/tasks/task-mutations";
import { taskKey, taskPath } from "@/lib/tasks/task-key";
import { profileDisplayName } from "@/lib/presentation";
import { TaskKeyBadge } from "./TaskKeyBadge";
import type { NewTaskDetailsDraft } from "@/lib/tasks/task-types";
import { NewTaskDetails } from "./NewTaskDetails";
import { TaskFields } from "./TaskFields";
import type { TaskEditorController } from "@/hooks/useTaskEditorController";
import { EditorSurface, type EditorCrumb } from "@/components/global";
import { isClosedProjectStatus } from "@/lib/resources/project-status";
import { taskDraftFingerprint } from "@/lib/tasks/task-draft-changes";
import { taskDraftFromTask } from "@/lib/tasks/task-draft-factory";
import { mergeTaskDraft } from "@/lib/tasks/task-draft-merge";
import { useLatestTaskOnReturn } from "@/hooks/useLatestTaskOnReturn";
import {
  TaskEditorNotice,
  type TaskEditorNoticeState,
} from "./TaskEditorNotice";

const priorities: Priority[] = ["low", "medium", "high", "urgent"];

export type TaskEditorModalState = {
  open: boolean;
  setOpen: (open: boolean) => void;
  detailsOpen: boolean;
  setDetailsOpen: (open: boolean) => void;
};

export type TaskEditorFormState = {
  draft: TaskDraft;
  setDraft: Dispatch<SetStateAction<TaskDraft>>;
  saving: boolean;
  message: string;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void | Promise<void>;
  onSave?: (onSaved?: () => void) => Promise<boolean>;
};

export type TaskEditorViewModel = {
  statuses: Status[];
  categories: Category[];
  projects: Project[];
  profiles: Profile[];
  currentProfileId: string;
  favoriteProjectIds: string[];
  accessibleCategoryIds?: string[];
};

export type TaskEditorMode =
  | {
      kind: "create";
      /** The task this draft was copied from, when it started as a duplicate. */
      duplicatedFrom?: Task | null;
      createAnother: boolean;
      setCreateAnother: (value: boolean) => void;
      details: NewTaskDetailsDraft;
      setDetails: Dispatch<SetStateAction<NewTaskDetailsDraft>>;
      onSaveDraft?: () => void;
    }
  | {
      kind: "edit";
      task: Task;
      onDelete: (task: Task) => void;
      /** Reopen the same fields as a new task. Omit to hide the action. */
      onDuplicate?: () => void;
    };

type TaskEditorSurface =
  | { presentation?: "modal" }
  /**
   * The dedicated route. `parents` is the trail the page sits in — the board,
   * plus the task's own page when this is an edit — so the route reads as a
   * screen rather than as the dialog it replaces. Where a cancelled edit
   * *returns* to is a separate question the page client answers through
   * `setOpen`, since the author may have arrived from somewhere else.
   */
  | { presentation: "page"; parents: readonly EditorCrumb[] };

type TaskEditorProps = TaskEditorSurface & {
  /**
   * Turns on the check for newer changes when the reader returns to the tab,
   * and receives the saved task it found. Omit where there is nothing to
   * reread, as in demo mode.
   */
  onTaskReloaded?: (saved: SavedTask) => void;
} & (
    | {
        controller: TaskEditorController;
        view: TaskEditorViewModel;
        onDelete: (task: Task) => void;
        showTaskPageLink?: boolean;
      }
    | {
        modal: TaskEditorModalState;
        form: TaskEditorFormState;
        view: TaskEditorViewModel;
        mode: TaskEditorMode;
        showTaskPageLink?: boolean;
      }
  );

/** In the dialog each column scrolls on its own; a page scrolls as a whole. */
function EditorColumn({
  scrolls,
  children,
}: {
  scrolls: boolean;
  children: ReactNode;
}) {
  if (!scrolls) return <>{children}</>;
  return (
    <ScrollRegion scrolls="from-lg" hasFooter>
      {children}
    </ScrollRegion>
  );
}

export function TaskEditor(props: TaskEditorProps) {
  const { modal, form, mode, view } =
    "controller" in props ? { ...props.controller, view: props.view } : props;
  const onDelete =
    "controller" in props
      ? props.onDelete
      : (task: Task) => props.mode.kind === "edit" && props.mode.onDelete(task);
  const onDuplicate =
    "controller" in props
      ? props.controller.openDuplicate
      : props.mode.kind === "edit"
        ? props.mode.onDuplicate
        : undefined;
  const { open, setOpen: changeOpen, detailsOpen, setDetailsOpen } = modal;
  const { draft, setDraft, saving, message, onSubmit } = form;
  const {
    statuses,
    categories,
    projects,
    profiles,
    currentProfileId,
    favoriteProjectIds,
    accessibleCategoryIds,
  } = view;
  const editing = mode.kind === "edit" ? mode.task : null;
  const duplicatedFrom =
    mode.kind === "create" ? (mode.duplicatedFrom ?? null) : null;
  const titledTask = editing ?? duplicatedFrom;
  /**
   * A new task can gather its checklist and files before it exists. An existing
   * task's checklist, files, comments, and activity save on their own, so they
   * live on its page rather than inside a form with Save and Cancel.
   */
  const showSupplementalDetails = mode.kind === "create";
  const showTaskPageLink = props.showTaskPageLink ?? true;
  const session = open && editing ? editing.id : null;
  /** The saved values this edit started from, and any news about them. */
  const [baseline, setBaseline] = useState<{
    session: string | null;
    draft: TaskDraft;
    notice: TaskEditorNoticeState | null;
  }>({ session, draft, notice: null });
  if (baseline.session !== session)
    setBaseline({ session, draft, notice: null });
  const { onTaskReloaded } = props;
  const checking = useLatestTaskOnReturn(
    onTaskReloaded && !saving ? session : null,
    (result) => {
      if (result.kind !== "loaded") {
        setBaseline({ ...baseline, notice: { kind: result.kind } });
        return;
      }
      const { task, categories, assignees } = result.saved;
      const saved = taskDraftFromTask(
        task,
        categories.map((row) => row.category_id),
        assignees.map((row) => row.profile_id),
      );
      const merged = mergeTaskDraft(baseline.draft, draft, saved);
      setDraft(merged.draft);
      setBaseline({
        session,
        draft: saved,
        notice:
          merged.updated.length || merged.kept.length
            ? { kind: "changed", updated: merged.updated, kept: merged.kept }
            : // An earlier warning about an edit of theirs still applies.
              baseline.notice?.kind === "changed"
              ? baseline.notice
              : null,
      });
      onTaskReloaded?.(result.saved);
    },
  );
  const fingerprint = taskDraftFingerprint({
    ...draft,
    status_reason:
      draft.status_id !== baseline.draft.status_id ? draft.status_reason : "",
  });
  const router = useRouter();
  const unsaved = useUnsavedChanges(
    Boolean(
      session &&
      baseline.session === session &&
      taskDraftFingerprint({ ...baseline.draft, status_reason: "" }) !==
        fingerprint,
    ),
    router.push,
  );
  const setOpen = (next: boolean) => {
    if (saving || checking) return;
    if (next) changeOpen(true);
    else unsaved.request(() => changeOpen(false));
  };
  async function saveBeforeLeaving() {
    if (checking) return;
    const element = document.getElementById("task-editor-form");
    if (element instanceof HTMLFormElement && !element.checkValidity()) {
      unsaved.keepEditing();
      requestAnimationFrame(() => element.reportValidity());
      return;
    }
    if (!form.onSave || !(await form.onSave(unsaved.leave)))
      unsaved.keepEditing();
  }
  const supplementalDetailsOpen = showSupplementalDetails && detailsOpen;
  /**
   * A failed save is reported here rather than in a toast, which would sit over
   * the Save button while the author fixes the field. In a dialog that scrolls
   * as one, the message can land below the fold, so bring it into view.
   */
  const messageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!message) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    messageRef.current?.scrollIntoView({
      block: "nearest",
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }, [message]);
  async function copyTaskLink() {
    if (!editing) return;
    try {
      await navigator.clipboard.writeText(
        new URL(taskPath(editing), window.location.origin).toString(),
      );
      toast.success(`${taskKey(editing)} link copied.`);
    } catch {
      toast.error("The task link could not be copied.");
    }
  }
  const tagOptions = categories
    .filter((category) => draft.category_ids.includes(category.id))
    .flatMap((category) =>
      (category.tags ?? []).map((tag) => ({
        group: { color: category.color, label: category.name },
        label: tag,
        value: JSON.stringify([category.id, tag]),
      })),
    );
  const selectedTagValues = Object.entries(draft.category_tags).flatMap(
    ([categoryId, tags]) =>
      tags.map((tag) => JSON.stringify([categoryId, tag])),
  );

  function updateTags(values: string[]) {
    const categoryTags: Record<string, string[]> = {};
    for (const value of values) {
      const [categoryId, tag] = JSON.parse(value) as [string, string];
      categoryTags[categoryId] = [...(categoryTags[categoryId] ?? []), tag];
    }
    setDraft({ ...draft, category_tags: categoryTags });
  }

  const title = titledTask ? (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span>{editing ? "Edit Task" : "New task from"}</span>
      <TaskKeyBadge task={titledTask} />
    </span>
  ) : (
    "A new thing to do"
  );

  const taskActions = editing && (
    <DropdownMenu>
      <DropdownMenuButton
        unstyled
        aria-label="More actions"
        disabled={saving}
        className={getIconButtonClasses("sm", "subtle", "rounded-lg!")}
      >
        <FiMoreVertical aria-hidden />
      </DropdownMenuButton>
      <DropdownMenuItems align="end">
        <DropdownMenuItem onClick={copyTaskLink}>
          <FiLink aria-hidden />
          Copy task link
        </DropdownMenuItem>
        {showTaskPageLink && (
          <DropdownMenuItem.Link
            href={taskPath(editing)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <FiExternalLink aria-hidden />
            View task page
            <span className="sr-only"> (opens in a new tab)</span>
          </DropdownMenuItem.Link>
        )}
        {onDuplicate && (
          <DropdownMenuItem onClick={onDuplicate}>
            <FiCopy aria-hidden />
            Duplicate task
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem destructive onClick={() => onDelete(editing)}>
          <FiTrash2 aria-hidden />
          Delete task
        </DropdownMenuItem>
      </DropdownMenuItems>
    </DropdownMenu>
  );

  const supportingActions = mode.kind === "create" && (
    <label className="flex w-fit cursor-pointer items-center gap-3 text-sm font-medium text-black/70 dark:text-white/70">
      <Checkbox
        checked={mode.createAnother}
        onChange={(event) => mode.setCreateAnother(event.target.checked)}
        disabled={saving}
      />
      Create another
    </label>
  );

  const commitActions = (
    <ModalActions
      confirmForm="task-editor-form"
      confirmLabel={editing ? "Save changes" : "Create task"}
      onCancel={editing ? undefined : () => setOpen(false)}
      pending={saving}
      pendingLabel="Saving..."
    />
  );

  const actions = (
    <>
      {mode.kind === "create" && mode.onSaveDraft && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={mode.onSaveDraft}
          disabled={saving}
        >
          Save draft
        </Button>
      )}
      {editing ? (
        <>
          <Button
            type="button"
            variant="secondary"
            disabled={saving}
            onClick={() => setOpen(false)}
          >
            Cancel
          </Button>
          <div className="flex items-center gap-2">
            {commitActions}
            {taskActions}
          </div>
        </>
      ) : (
        commitActions
      )}
    </>
  );

  const scrollColumns = props.presentation !== "page";
  const columnGap = scrollColumns ? "lg:gap-x-0" : "lg:gap-x-8";
  const body = (
    <form
      id="task-editor-form"
      className={`min-w-0 space-y-5 ${scrollColumns ? "lg:flex lg:min-h-0 lg:flex-1 lg:flex-col" : ""}`}
      onSubmit={onSubmit}
    >
      <div
        className={`grid items-start transition-[grid-template-columns,gap] duration-300 ease-out motion-reduce:transition-none ${
          scrollColumns
            ? "lg:min-h-0 lg:flex-1 lg:grid-rows-[minmax(0,1fr)] lg:items-stretch"
            : ""
        } ${
          supplementalDetailsOpen
            ? `gap-y-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-y-0 ${columnGap}`
            : "lg:grid-cols-[minmax(0,1fr)_0fr] lg:gap-0"
        }`}
      >
        <div
          className={`min-w-0 ${scrollColumns ? "flex min-h-0 flex-col" : ""}`}
        >
          <EditorColumn scrolls={scrollColumns}>
            <div className="space-y-5">
              <TaskFields
                draft={draft}
                setDraft={setDraft}
                options={{
                  statuses,
                  categories,
                  projects,
                  favoriteProjectIds,
                  profiles,
                  currentProfileId,
                  accessibleCategoryIds,
                  currentStatusId: editing?.status_id ?? null,
                }}
              />
              {false && (
                <>
                  <Input
                    label="Task title"
                    name="task-title"
                    required
                    value={draft.title}
                    onChange={(event) =>
                      setDraft({ ...draft, title: event.target.value })
                    }
                    placeholder="What needs doing?"
                  />
                  <div className="flex flex-col gap-2">
                    <label
                      htmlFor="task-description"
                      className={getFieldLabelClasses()}
                    >
                      Description
                    </label>
                    <RichTextarea
                      id="task-description"
                      name="description"
                      aria-label="Description"
                      value={draft.description ?? ""}
                      onChange={(event) =>
                        setDraft({ ...draft, description: event.target.value })
                      }
                      placeholder="Add useful context, links, or a tiny pep talk…"
                    />
                  </div>
                  <div className="grid min-w-0 gap-4 sm:grid-cols-2">
                    <DropdownSelect
                      variant="field"
                      label="Status"
                      required
                      value={draft.status_id}
                      onChange={(value) =>
                        setDraft({ ...draft, status_id: value })
                      }
                      options={statuses.map((item) => ({
                        label: item.name,
                        value: item.id,
                      }))}
                    />
                    <DropdownSelect
                      variant="field"
                      label="Priority"
                      required
                      value={draft.priority}
                      onChange={(value) =>
                        setDraft({ ...draft, priority: value as Priority })
                      }
                      options={priorities.map((item) => ({
                        label: item[0].toUpperCase() + item.slice(1),
                        value: item,
                      }))}
                    />
                    <fieldset className="sm:col-span-2" aria-required="true">
                      <legend className="mb-2 flex gap-1 text-sm font-semibold">
                        <span>Categories</span>
                        <span className="text-red-500">*</span>
                      </legend>
                      <div className="flex flex-wrap gap-2">
                        {categories
                          .filter(
                            (item) =>
                              !item.archived_at ||
                              draft.category_ids.includes(item.id),
                          )
                          .map((item) => {
                            const selected = draft.category_ids.includes(
                              item.id,
                            );
                            return (
                              <label
                                key={item.id}
                                className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold transition focus-within:ring-2 focus-within:ring-black/20 dark:focus-within:ring-white/30 ${
                                  selected
                                    ? "border-black/25 bg-black text-white dark:border-white/30 dark:bg-white dark:text-black"
                                    : "border-black/10 bg-white dark:border-white/10 dark:bg-white/5"
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  className="sr-only"
                                  checked={selected}
                                  onChange={() =>
                                    setDraft({
                                      ...draft,
                                      category_ids: selected
                                        ? draft.category_ids.filter(
                                            (id) => id !== item.id,
                                          )
                                        : [...draft.category_ids, item.id],
                                      category_tags: selected
                                        ? Object.fromEntries(
                                            Object.entries(
                                              draft.category_tags,
                                            ).filter(
                                              ([categoryId]) =>
                                                categoryId !== item.id,
                                            ),
                                          )
                                        : draft.category_tags,
                                    })
                                  }
                                />
                                <i
                                  className="h-2.5 w-2.5 rounded-full"
                                  style={{ backgroundColor: item.color }}
                                />
                                {item.name}
                              </label>
                            );
                          })}
                      </div>
                    </fieldset>
                    <DropdownSelect
                      variant="field"
                      label="Project"
                      value={draft.project_id ?? ""}
                      onChange={(value) =>
                        setDraft({ ...draft, project_id: value || null })
                      }
                      options={[
                        { label: "No project", value: "" },
                        ...projects
                          .filter(
                            (item) =>
                              !isClosedProjectStatus(item.status) ||
                              item.id === draft.project_id,
                          )
                          .map((item) => ({
                            label: `${item.name}${isClosedProjectStatus(item.status) ? " (closed)" : ""}`,
                            value: item.id,
                          })),
                      ]}
                    />
                    <MultiSelect
                      label="Assignees"
                      placeholder="Unassigned"
                      proximityValue={currentProfileId}
                      value={draft.assignee_ids}
                      onChange={(assignee_ids) =>
                        setDraft({ ...draft, assignee_ids })
                      }
                      labelAction={
                        !draft.assignee_ids.includes(currentProfileId) && (
                          <Button
                            variant="link"
                            size="xs"
                            className="whitespace-nowrap"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                assignee_ids: [
                                  ...draft.assignee_ids,
                                  currentProfileId,
                                ],
                              })
                            }
                          >
                            Assign to me
                          </Button>
                        )
                      }
                      options={profiles.map((item) => ({
                        avatar: {
                          name: profileDisplayName(item),
                          src: item.avatar_url,
                        },
                        label: profileDisplayName(item),
                        value: item.id,
                      }))}
                    />
                    <DropdownSelect
                      variant="field"
                      label="Reported by"
                      proximityValue={currentProfileId}
                      required
                      value={draft.reported_by}
                      onChange={(value) =>
                        setDraft({ ...draft, reported_by: value })
                      }
                      options={profiles.map((item) => ({
                        avatar: {
                          name: profileDisplayName(item),
                          src: item.avatar_url,
                        },
                        label: profileDisplayName(item),
                        value: item.id,
                      }))}
                    />
                    <DateInput
                      label="Due date"
                      value={draft.due_date ?? ""}
                      onChange={(date) =>
                        setDraft({ ...draft, due_date: date || null })
                      }
                    />
                    <MultiSelect
                      label="Tags"
                      options={tagOptions}
                      value={selectedTagValues}
                      onChange={updateTags}
                      searchable
                      searchPlaceholder="Search by tag name..."
                      disabled={tagOptions.length === 0}
                      placeholder={
                        draft.category_ids.length === 0
                          ? "Select a category first"
                          : "No tags for selected categories"
                      }
                    />
                    <label className="date-field opacity-60">
                      <span className="items-center">
                        Reminder
                        <Pill
                          size="sm"
                          className="!px-2 !py-0 text-2xs leading-3 !tracking-caps"
                        >
                          Coming soon
                        </Pill>
                      </span>
                      <Tooltip
                        content="Reminders are coming soon."
                        triggerClassName="w-full !block !text-sm !font-normal !normal-case !tracking-normal"
                      >
                        <span
                          className="block w-full cursor-help"
                          tabIndex={0}
                          aria-label="Reminder is coming soon"
                        >
                          <input
                            type="datetime-local"
                            value=""
                            disabled
                            aria-label="Reminder (coming soon)"
                            className="cursor-not-allowed"
                          />
                        </span>
                      </Tooltip>
                    </label>
                  </div>
                </>
              )}
              {showSupplementalDetails && !detailsOpen && (
                <button
                  type="button"
                  aria-expanded="false"
                  aria-controls="task-secondary-details"
                  className="group flex w-full items-center gap-4 rounded-xl border border-black/15 bg-black/[0.025] p-4 text-left transition hover:border-black/30 hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none dark:border-white/15 dark:bg-white/[0.035] dark:hover:border-white/30 dark:hover:bg-white/[0.07] dark:focus-visible:ring-white/30"
                  onClick={() => setDetailsOpen(true)}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">
                      Task details
                    </span>
                    <span className="mt-1 block text-xs text-black/70 dark:text-white/70">
                      Checklist and attachments
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2 text-xs font-semibold text-black/70 dark:text-white/70">
                    Show
                    <FiChevronDown className="transition-transform group-hover:translate-y-0.5 motion-reduce:transform-none" />
                  </span>
                </button>
              )}
              {editing && showTaskPageLink && (
                <Link
                  href={taskPath(editing)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex w-full items-center gap-4 rounded-xl border border-black/15 bg-black/[0.025] p-4 text-left transition hover:border-black/30 hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none dark:border-white/15 dark:bg-white/[0.035] dark:hover:border-white/30 dark:hover:bg-white/[0.07] dark:focus-visible:ring-white/30"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">
                      Open task page
                      <span className="sr-only"> (opens in a new tab)</span>
                    </span>
                    <span className="mt-1 block text-xs text-black/70 dark:text-white/70">
                      Checklist, attachments, comments, and activity
                    </span>
                  </span>
                  <FiExternalLink
                    aria-hidden
                    className="shrink-0 text-black/50 dark:text-white/50"
                  />
                </Link>
              )}
            </div>
          </EditorColumn>
        </div>
        {showSupplementalDetails && (
          <AnimatedCollapse
            id="task-secondary-details"
            open={detailsOpen}
            className={`min-w-0 ${scrollColumns ? "lg:min-h-0" : ""}`}
            contentClassName={`min-w-0 lg:border-l lg:border-black/10 lg:dark:border-white/10 ${
              // Visible overflow lets the column's scroll cue straddle the footer.
              scrollColumns
                ? "lg:flex lg:flex-col lg:overflow-visible"
                : "lg:pl-8"
            }`}
          >
            <EditorColumn scrolls={scrollColumns}>
              <div className="mb-5 flex flex-col items-stretch gap-3 border-b border-black/10 pb-3 sm:flex-row sm:items-center sm:justify-between dark:border-white/10">
                <div className="w-full min-w-0">
                  <p className="text-sm font-semibold">Task details</p>
                  <p className="text-xs text-black/70 dark:text-white/70">
                    Checklist and files
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="w-full whitespace-nowrap sm:w-auto sm:shrink-0"
                  rightIcon={<FiChevronDown className="rotate-180" />}
                  aria-expanded="true"
                  aria-controls="task-secondary-details"
                  onClick={() => setDetailsOpen(false)}
                >
                  Hide details
                </Button>
              </div>
              {mode.kind === "create" && (
                <NewTaskDetails
                  value={mode.details}
                  onChange={mode.setDetails}
                  disabled={saving}
                />
              )}
            </EditorColumn>
          </AnimatedCollapse>
        )}
      </div>
      {message && (
        <div ref={messageRef}>
          <ErrorCallout className={scrollColumns ? "lg:mx-6 lg:mb-6" : ""}>
            {message}
          </ErrorCallout>
        </div>
      )}
    </form>
  );

  const surface =
    props.presentation === "page"
      ? ({
          presentation: "page",
          parents: props.parents,
          /**
           * The edit route's trail already names the task, so the leaf says
           * what is being done to it. A duplicate started from that route
           * keeps the trail and becomes a new task under it.
           */
          crumb: {
            title: editing ? "Edit" : "New task",
            icon: editing ? (
              <FiEdit3 aria-hidden className="size-4 shrink-0" />
            ) : (
              <FiPlus aria-hidden className="size-4 shrink-0" />
            ),
          },
          description: editing
            ? undefined
            : "Fill in what needs doing and who is on it. Everything else can be added later.",
        } as const)
      : ({ presentation: "modal" } as const);

  return (
    <>
      <EditorSurface
        {...surface}
        open={open}
        setOpen={setOpen}
        closable={!saving}
        busyLabel={
          checking
            ? "Checking for changes made while you were away..."
            : undefined
        }
        footerContent={
          session && baseline.notice ? (
            <div
              className={
                props.presentation === "page"
                  ? // Pinned until the reader reaches Save, which can be
                    // screens away on a phone.
                    "sticky bottom-4 z-20 mt-6 rounded-xl bg-white shadow-drop dark:bg-[#181818]"
                  : undefined
              }
            >
              <TaskEditorNotice
                notice={baseline.notice}
                onDismiss={() => setBaseline({ ...baseline, notice: null })}
              />
            </div>
          ) : undefined
        }
        title={title}
        scrollColumns={scrollColumns}
        size={supplementalDetailsOpen ? "2xl" : "lg"}
        panelClassName="transition-[max-width] duration-300 ease-out motion-reduce:transition-none"
        supportingActions={supportingActions}
        actions={actions}
      >
        {body}
      </EditorSurface>
      <UnsavedChangesDialog
        open={unsaved.confirmOpen}
        pending={saving}
        onKeepEditing={unsaved.keepEditing}
        onDiscard={unsaved.leave}
        onSave={() => void saveBeforeLeaving()}
      />
    </>
  );
}
