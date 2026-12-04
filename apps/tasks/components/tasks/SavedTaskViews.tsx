"use client";

import {
  Fragment,
  useId,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  Avatar,
  Button,
  DropdownSelect,
  DropdownMenu,
  DropdownMenuButton,
  DropdownMenuItem,
  DropdownMenuItems,
  getIconButtonClasses,
  IconButton,
  Input,
  MetaLabel,
  Modal,
  ModalActions,
  Text,
  Tooltip,
} from "@ryanmeetup/ui";
import type { IconType } from "react-icons";
import {
  FiActivity,
  FiArchive,
  FiBookmark,
  FiCalendar,
  FiCheck,
  FiEdit2,
  FiFlag,
  FiFolder,
  FiGrid,
  FiLayers,
  FiList,
  FiMinus,
  FiMoreHorizontal,
  FiRefreshCw,
  FiRotateCcw,
  FiSettings,
  FiTag,
  FiTrash2,
  FiX,
} from "react-icons/fi";
import {
  ResponsiveTable,
  ResponsiveTableCell,
  ResponsiveTableRow,
} from "@/components/global";
import type { WorkspaceData } from "@/lib/workspace/workspace-types";
import {
  savedViewNameMaxLength,
  savedViewSortLabels,
  savedViewSummary,
  savedViewUnavailable,
  type SavedTaskView,
  type SavedTaskViewSettings,
  type SavedViewSummaryRow,
} from "@/lib/tasks/saved-task-views";
import type { SavedTaskViewsController } from "./useSavedTaskViews";

type Dialog =
  { kind: "save"; settings: SavedTaskViewSettings } | { kind: "manage" };
const formId = "saved-task-view-form";

export function SavedTaskViews({
  controller,
  data,
}: {
  controller: SavedTaskViewsController;
  data: WorkspaceData;
}) {
  const {
    views,
    selected,
    modified,
    hasChanges,
    canSave,
    defaultViewName,
    pending,
    available,
    unavailableReason,
    error,
    setError,
  } = controller;
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [name, setName] = useState("");
  function open(next: Dialog) {
    setError(null);
    setName("");
    setDialog(next);
  }
  function close() {
    if (pending) return;
    setError(null);
    setDialog(null);
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (dialog?.kind !== "save") return;
    if (await controller.save(name, dialog.settings)) setDialog(null);
  }
  const summarySettings = dialog?.kind === "save" ? dialog.settings : null;
  const availability = unavailableReason
    ? {
        "access-preview": {
          label: "Preview only",
          description: "Exit access preview to use your personal saved views.",
        },
        "workspace-setup": {
          label: "Setup needed",
          description:
            "Saved views haven't been set up for this workspace yet. Ask an app owner to finish setup, then retry.",
        },
        "browser-storage": {
          label: "Storage blocked",
          description:
            "This browser couldn't load your demo saved views. Allow browser storage, then retry.",
        },
        loading: {
          label: "Loading…",
          description: "Loading your saved views.",
        },
      }[unavailableReason]
    : null;
  return (
    <section aria-label="Saved task views" className="min-w-0 space-y-2">
      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
        <DropdownSelect
          label="View"
          variant="compact"
          className="h-8 w-full min-w-0 disabled:!opacity-60 sm:w-auto sm:max-w-xs"
          value={
            selected?.id ?? (hasChanges || defaultViewName ? "__current" : "")
          }
          options={[
            // Only a state to show, never one to pick.
            ...(!selected && (hasChanges || defaultViewName)
              ? [
                  {
                    value: "__current",
                    label: hasChanges
                      ? "Unsaved view"
                      : (defaultViewName ?? "All tasks"),
                  },
                ]
              : []),
            { value: "", label: "All tasks" },
            ...views.map((view) => ({ value: view.id, label: view.name })),
          ]}
          onChange={(id) => {
            if (id !== "__current")
              controller.select(views.find((view) => view.id === id) ?? null);
          }}
          disabled={!available || pending}
          active={Boolean(selected)}
        />
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          {modified && selected && (
            <Tooltip
              content={`Undo your changes and go back to “${selected.name}” as you last saved it.`}
              disabled={!available}
              triggerClassName="flex-1 sm:flex-none"
            >
              <Button
                variant="filter"
                className="w-full"
                leftIcon={<FiRotateCcw aria-hidden />}
                disabled={!available || pending}
                onClick={() => controller.select(selected)}
              >
                Reset
              </Button>
            </Tooltip>
          )}
          <Tooltip
            content={
              !canSave
                ? "Add filters, change the layout, or change the sort order to save a view."
                : selected
                  ? hasChanges
                    ? `Replace “${selected.name}” with your current filters, layout, and sort order.`
                    : "No changes to save yet."
                  : hasChanges
                    ? "Save your current filters, layout, and sort order to reuse later."
                    : "Change a filter, the layout, or the sort order to save a view."
            }
            disabled={!available}
            triggerClassName="flex-1 sm:flex-none"
          >
            <Button
              variant="filter"
              // A disabled button swallows hover, so let the tooltip have it.
              className={`w-full disabled:pointer-events-none ${available && hasChanges ? "!border-blue-600 !bg-blue-600 !text-white hover:!bg-blue-700 focus-visible:!ring-white/70" : ""}`}
              leftIcon={<FiBookmark aria-hidden />}
              disabled={!available || pending || !hasChanges}
              loading={pending}
              loadingText="Saving…"
              onClick={() => {
                if (selected) {
                  void controller.save(
                    selected.name,
                    controller.snapshot(),
                    selected,
                  );
                } else {
                  open({ kind: "save", settings: controller.snapshot() });
                }
              }}
            >
              {selected ? "Save changes" : "Save view"}
            </Button>
          </Tooltip>
          <DropdownMenu>
            <Tooltip
              content="Rename, delete, or copy your saved views."
              disabled={!available}
            >
              <DropdownMenuButton
                unstyled
                aria-label="Saved view actions"
                className={getIconButtonClasses("sm", "filter")}
                disabled={!available || pending || views.length === 0}
              >
                <FiMoreHorizontal aria-hidden />
              </DropdownMenuButton>
            </Tooltip>
            <DropdownMenuItems>
              {selected && (
                <DropdownMenuItem
                  disabled={!canSave}
                  onClick={() =>
                    open({ kind: "save", settings: controller.snapshot() })
                  }
                >
                  <FiBookmark aria-hidden /> Save as new
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => open({ kind: "manage" })}>
                <FiSettings aria-hidden /> Manage saved views
              </DropdownMenuItem>
            </DropdownMenuItems>
          </DropdownMenu>
          {availability && (
            <Tooltip content={availability.description}>
              <span
                tabIndex={0}
                className="rounded text-xs text-black/70 focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none dark:text-white/70 dark:focus-visible:ring-white/30"
              >
                {availability.label}
              </span>
            </Tooltip>
          )}
          {(unavailableReason === "workspace-setup" ||
            unavailableReason === "browser-storage") && (
            <IconButton
              label="Retry saved views"
              variant="filter"
              onClick={() => window.location.reload()}
            >
              <FiRefreshCw aria-hidden />
            </IconButton>
          )}
        </div>
      </div>
      {error && !dialog && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
      <Modal
        open={Boolean(dialog)}
        setIsOpen={(next) => {
          if (!next) close();
        }}
        closable={!pending}
        maxWidth={dialog?.kind === "manage" ? "72rem" : undefined}
        title={dialog?.kind === "manage" ? "Saved views" : "Save view"}
        actions={
          dialog?.kind === "manage" ? (
            <Button size="sm" disabled={pending} onClick={close}>
              Done
            </Button>
          ) : (
            <ModalActions
              onCancel={close}
              confirmLabel="Save view"
              confirmForm={formId}
              pending={pending}
              confirmDisabled={!name.trim()}
            />
          )
        }
      >
        <div className="space-y-4">
          {error && (
            <p role="alert" className="text-sm text-red-700 dark:text-red-300">
              {error}
            </p>
          )}
          {dialog?.kind === "save" && (
            <form id={formId} onSubmit={submit}>
              <Input
                label="View name"
                name="saved-view-name"
                required
                autoFocus
                maxLength={savedViewNameMaxLength}
                value={name}
                disabled={pending}
                onChange={(event) => setName(event.target.value)}
                placeholder="Life improvements"
              />
            </form>
          )}
          {summarySettings && (
            <SavedViewDetails settings={summarySettings} data={data} />
          )}
          {dialog?.kind === "manage" &&
            (views.length ? (
              <SavedViewsTable controller={controller} data={data} />
            ) : (
              <Text className="text-sm">
                No saved views yet. Set your filters and choose Save view.
              </Text>
            ))}
        </div>
      </Modal>
    </section>
  );
}

const maxCellBadges = 4;
/** The filters that share one column, each told apart by its icon. */
const otherFilterIcons: Partial<Record<SavedViewSummaryRow["kind"], IconType>> =
  {
    categories: FiLayers,
    tags: FiTag,
    statuses: FiActivity,
    priorities: FiFlag,
    dueWithin: FiCalendar,
  };
const neutralBadgeClasses =
  "border-black/10 bg-black/5 dark:border-white/10 dark:bg-white/5";

function SavedViewsTable({
  controller,
  data,
}: {
  controller: SavedTaskViewsController;
  data: WorkspaceData;
}) {
  const { views, pending, setError } = controller;
  // Rename and delete happen in the row, so the list never leaves the screen.
  const [action, setAction] = useState<{
    kind: "rename" | "delete";
    id: string;
  } | null>(null);
  const [name, setName] = useState("");
  const renameFormId = useId();
  const renameButtonId = (id: string) => `${renameFormId}-${id}`;

  function begin(kind: "rename" | "delete", view: SavedTaskView) {
    setError(null);
    setName(view.name);
    setAction({ kind, id: view.id });
  }
  /** The control that had focus is gone, so hand focus back to a row. */
  function finish(focusId: string | undefined) {
    setAction(null);
    if (focusId)
      requestAnimationFrame(() =>
        document.getElementById(renameButtonId(focusId))?.focus(),
      );
  }
  function cancel(view: SavedTaskView) {
    if (pending) return;
    setError(null);
    finish(view.id);
  }
  function cancelOnEscape(event: KeyboardEvent, view: SavedTaskView) {
    if (event.key !== "Escape") return;
    // Prevented so Escape backs out of the row instead of closing the dialog.
    event.preventDefault();
    cancel(view);
  }
  async function rename(event: FormEvent, view: SavedTaskView) {
    event.preventDefault();
    if (!name.trim()) return;
    if (name.trim() === view.name) return cancel(view);
    if (await controller.save(name, view.settings, view, true)) finish(view.id);
  }
  async function remove(view: SavedTaskView) {
    if (await controller.remove(view))
      finish(views.find((item) => item.id !== view.id)?.id);
  }

  return (
    <div className="@container -mx-6 -mb-6 first:-mt-6">
      <ResponsiveTable
        flush
        caption="Saved views"
        columns={[
          { label: "View", width: "w-52" },
          { label: "People", width: "w-56" },
          { label: "Projects" },
          { label: "Other filters" },
          { label: "Actions", width: "w-28" },
        ]}
      >
        {views.map((view) => {
          const activeKind = action?.id === view.id ? action.kind : null;
          if (activeKind === "delete")
            return (
              <ResponsiveTableRow
                key={view.id}
                className="bg-red-500/5"
                onKeyDown={(event) => cancelOnEscape(event, view)}
              >
                <ResponsiveTableCell colSpan={5}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="min-w-0 break-words text-black dark:text-white">
                      <span className="font-semibold">
                        Delete “{view.name}”?
                      </span>{" "}
                      Your tasks will stay as they are.
                    </p>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        autoFocus
                        disabled={pending}
                        onClick={() => cancel(view)}
                      >
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        loading={pending}
                        loadingText="Deleting…"
                        onClick={() => void remove(view)}
                      >
                        Delete view
                      </Button>
                    </div>
                  </div>
                </ResponsiveTableCell>
              </ResponsiveTableRow>
            );
          const renaming = activeKind === "rename";
          const rows = savedViewSummary(view.settings, data);
          return (
            <ResponsiveTableRow
              key={view.id}
              className="relative"
              onKeyDown={
                renaming ? (event) => cancelOnEscape(event, view) : undefined
              }
            >
              <ResponsiveTableCell className="flex min-h-8 flex-col justify-center pr-20 @min-[54rem]:table-cell">
                {renaming ? (
                  <form
                    id={renameFormId}
                    onSubmit={(event) => void rename(event, view)}
                  >
                    <Input
                      label={`New name for ${view.name}`}
                      hideLabel
                      name={`saved-view-name-${view.id}`}
                      required
                      autoFocus
                      maxLength={savedViewNameMaxLength}
                      value={name}
                      disabled={pending}
                      onChange={(event) => setName(event.target.value)}
                      inputClassName="!px-3 sm:!h-8"
                    />
                  </form>
                ) : (
                  <SavedViewName view={view} />
                )}
                {savedViewUnavailable(view.settings, data) && (
                  <p className="mt-1 text-xs text-black/70 dark:text-white/70">
                    Some saved selections are unavailable.
                  </p>
                )}
              </ResponsiveTableCell>
              <FilterCell
                label="People"
                emptyLabel="Anyone"
                rows={rows.filter(
                  (row) => row.kind === "assignees" || row.kind === "reporters",
                )}
                data={data}
              />
              <FilterCell
                label="Projects"
                emptyLabel="All projects"
                rows={rows.filter((row) => row.kind === "projects")}
                data={data}
              />
              <FilterCell
                label="Other"
                emptyLabel="None"
                hideEmptyWhenStacked
                rows={rows.filter((row) => row.kind in otherFilterIcons)}
                data={data}
              />
              {/* Stacked rows keep the actions beside the view's name. */}
              <ResponsiveTableCell className="absolute top-4 right-6 @min-[54rem]:static">
                <div className="flex gap-2">
                  {renaming ? (
                    // Keyed so the clicked pencil never turns into the submit
                    // button mid-click, which would submit the form at once.
                    <Fragment key="renaming">
                      <IconButton
                        type="submit"
                        form={renameFormId}
                        variant="archive"
                        label="Save name"
                        loading={pending}
                        disabled={!name.trim()}
                      >
                        <FiCheck aria-hidden />
                      </IconButton>
                      <IconButton
                        label="Cancel renaming"
                        disabled={pending}
                        onClick={() => cancel(view)}
                      >
                        <FiX aria-hidden />
                      </IconButton>
                    </Fragment>
                  ) : (
                    <Fragment key="actions">
                      <IconButton
                        id={renameButtonId(view.id)}
                        variant="edit"
                        label={`Rename ${view.name}`}
                        disabled={pending}
                        onClick={() => begin("rename", view)}
                      >
                        <FiEdit2 aria-hidden />
                      </IconButton>
                      <IconButton
                        variant="danger"
                        label={`Delete ${view.name}`}
                        disabled={pending}
                        onClick={() => begin("delete", view)}
                      >
                        <FiTrash2 aria-hidden />
                      </IconButton>
                    </Fragment>
                  )}
                </div>
              </ResponsiveTableCell>
            </ResponsiveTableRow>
          );
        })}
      </ResponsiveTable>
    </div>
  );
}

function SavedViewName({ view }: { view: SavedTaskView }) {
  const board = view.settings.view === "board";
  const LayoutIcon = board ? FiGrid : FiList;
  const layout = `Opens as a ${board ? "board" : "list"}`;
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2 text-black dark:text-white">
      <Tooltip content={layout}>
        <span className="inline-flex shrink-0 text-black/70 dark:text-white/70">
          <LayoutIcon aria-hidden />
          <span className="sr-only">{layout}</span>
        </span>
      </Tooltip>
      <span className="min-w-0 font-semibold break-words">{view.name}</span>
      {view.settings.visibility === "archived" && (
        <FilterBadge
          description="Shows archived tasks"
          className={neutralBadgeClasses}
        >
          <FiArchive className="shrink-0" />
          Archived
        </FilterBadge>
      )}
    </div>
  );
}

function FilterCell({
  label,
  emptyLabel,
  hideEmptyWhenStacked = false,
  rows,
  data,
}: {
  label: string;
  emptyLabel: string;
  hideEmptyWhenStacked?: boolean;
  rows: SavedViewSummaryRow[];
  data: WorkspaceData;
}) {
  const filters = rows.flatMap((row) =>
    row.values.map((value) => ({
      ...value,
      key: `${row.label}:${value.id}`,
      kind: row.kind,
      excluded: row.excluded,
      description: `${row.label}: ${value.label}${value.status ? ` (${value.status})` : ""}`,
    })),
  );
  // A "+1" badge takes the room of the one filter it would hide.
  const visible =
    filters.length > maxCellBadges + 1
      ? filters.slice(0, maxCellBadges)
      : filters;
  const hidden = filters.slice(visible.length);
  return (
    <ResponsiveTableCell
      className={`${hideEmptyWhenStacked && filters.length === 0 ? "hidden" : "flex"} items-start gap-3 @min-[54rem]:table-cell`}
    >
      {/* Stacked rows have no visible column headers. */}
      <MetaLabel
        as="div"
        size="2xs"
        aria-hidden
        className="w-16 shrink-0 pt-1 @min-[54rem]:hidden"
      >
        {label}
      </MetaLabel>
      <div className="flex min-w-0 flex-wrap gap-1.5">
        {filters.length === 0 && (
          <span className="text-black/70 dark:text-white/70">{emptyLabel}</span>
        )}
        {visible.map((filter) => {
          const StateIcon = filter.excluded ? FiMinus : FiCheck;
          const KindIcon =
            filter.kind === "projects"
              ? FiFolder
              : otherFilterIcons[filter.kind];
          return (
            <FilterBadge
              key={filter.key}
              description={filter.description}
              className={
                filter.excluded
                  ? "border-red-500/30 bg-red-500/10"
                  : "border-emerald-500/30 bg-emerald-500/10"
              }
            >
              <StateIcon
                className={`shrink-0 ${filter.excluded ? "text-red-700 dark:text-red-300" : "text-emerald-700 dark:text-emerald-300"}`}
              />
              {KindIcon ? (
                <KindIcon
                  className="shrink-0"
                  style={filter.color ? { color: filter.color } : undefined}
                />
              ) : (
                <Avatar
                  name={filter.label}
                  src={
                    data.profiles.find((item) => item.id === filter.id)
                      ?.avatar_url
                  }
                  size="xs"
                />
              )}
              <span className="truncate">{filter.label}</span>
              {filter.kind === "reporters" && (
                <span className="shrink-0 text-black/70 dark:text-white/70">
                  Reporter
                </span>
              )}
            </FilterBadge>
          );
        })}
        {hidden.length > 0 && (
          <FilterBadge
            description={hidden.map((filter) => (
              <span key={filter.key} className="block">
                {filter.description}
              </span>
            ))}
            className={neutralBadgeClasses}
          >
            +{hidden.length}
          </FilterBadge>
        )}
      </div>
    </ResponsiveTableCell>
  );
}

function FilterBadge({
  children,
  className,
  description,
}: {
  children: ReactNode;
  className: string;
  description: ReactNode;
}) {
  return (
    <Tooltip content={description} triggerClassName="max-w-full">
      <span
        className={`inline-flex h-6 max-w-56 min-w-0 items-center gap-1.5 rounded-full border px-2 text-xs font-medium text-black dark:text-white ${className}`}
      >
        <span aria-hidden className="contents">
          {children}
        </span>
        <span className="sr-only">{description}</span>
      </span>
    </Tooltip>
  );
}

function SavedViewDetails({
  settings,
  data,
}: {
  settings: SavedTaskViewSettings;
  data: WorkspaceData;
}) {
  const board = settings.view === "board";
  const LayoutIcon = board ? FiGrid : FiList;
  return (
    <dl className="space-y-4">
      <SummaryRow label="Showing">
        <SummaryChip>
          <LayoutIcon aria-hidden className="shrink-0" />
          {board ? "Board layout" : "List layout"}
        </SummaryChip>
        <SummaryChip>
          {settings.visibility === "active" ? "Active tasks" : "Archived tasks"}
        </SummaryChip>
        {!board && (
          <SummaryChip>Sort: {savedViewSortLabels[settings.sort]}</SummaryChip>
        )}
      </SummaryRow>
      {savedViewSummary(settings, data).map((row) => (
        <SummaryRow key={row.label} label={row.label}>
          {row.values.map((value) => (
            <SummaryChip key={value.id}>
              {value.color && (
                <SummaryColor color={value.color} status={value.status} />
              )}
              <span className="min-w-0 break-words">{value.label}</span>
            </SummaryChip>
          ))}
        </SummaryRow>
      ))}
    </dl>
  );
}

function SummaryColor({ color, status }: { color: string; status?: string }) {
  const dot = (
    <span
      aria-hidden
      className="block h-2 w-2 shrink-0 rounded-full"
      style={{ backgroundColor: color }}
    />
  );
  if (!status) return dot;
  return (
    <Tooltip content={status}>
      {/* The padding gives the small dot a comfortable hover target. */}
      <span className="-m-1.5 inline-flex p-1.5">
        {dot}
        <span className="sr-only">{status} project</span>
      </span>
    </Tooltip>
  );
}

function SummaryRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div>
      <MetaLabel as="dt" size="2xs">
        {label}
      </MetaLabel>
      <dd className="mt-2 flex flex-wrap gap-2">{children}</dd>
    </div>
  );
}

function SummaryChip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-black/10 bg-black/5 px-3 py-1 text-xs font-semibold text-black dark:border-white/10 dark:bg-white/5 dark:text-white">
      {children}
    </span>
  );
}
