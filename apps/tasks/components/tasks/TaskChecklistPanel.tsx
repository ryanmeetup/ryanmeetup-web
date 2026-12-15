"use client";

import {
  useEffect,
  useId,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Button,
  DisclosureCard,
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuItems,
  DropdownMenuSeparator,
  IconButton,
  Input,
  toast,
  Tooltip,
  SkeletonBar,
} from "@ryanmeetup/ui";
import {
  FiCheck,
  FiCopy,
  FiEdit2,
  FiMove,
  FiPlus,
  FiTrash2,
  FiX,
} from "react-icons/fi";
import {
  CountBadge,
  ResponsiveTableMenuButton,
  ShowMoreToggle,
} from "@/components/global";
import {
  isChecklistPaste,
  parseChecklistPaste,
  type ChecklistPasteItem,
} from "@/lib/tasks/checklist-paste";
import { partitionChecklist } from "@/lib/tasks/checklist-order";
import type { Subtask } from "@/lib/tasks/task-types";

/** Whether done items are shown is a per-viewer habit, not task state. */
const showDoneStorageKey = "ryanmeetup.tasks.checklist-show-done";

/** How many open items show before the rest fold behind "Show all". */
const VISIBLE_OPEN_ITEMS = 10;

/** Mirrors an item's checkbox and title while the checklist loads. */
function TaskChecklistSkeletons() {
  return (
    <div
      aria-hidden="true"
      data-task-checklist-skeleton=""
      className="space-y-3 py-1 pr-2 pl-1"
    >
      {["w-3/5", "w-2/5", "w-1/2"].map((width) => (
        <div key={width} className="flex h-9 items-center gap-2">
          <SkeletonBar className="h-5 w-5 shrink-0" />
          <SkeletonBar className={`h-4 ${width}`} />
        </div>
      ))}
    </div>
  );
}

/** One row, draggable by its handle when the list can be reordered. */
function SortableRow({
  id,
  title,
  reorderable,
  children,
}: {
  id: string;
  title: string;
  reorderable: boolean;
  children: ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled: !reorderable });
  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };
  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-1.5 rounded-lg ${isDragging ? "relative z-10 bg-white shadow-lg dark:bg-neutral-900" : ""}`}
    >
      {reorderable && (
        <button
          type="button"
          aria-label={`Drag to reorder “${title}”`}
          className="grid h-8 w-6 shrink-0 cursor-grab touch-none place-items-center rounded text-black/50 transition hover:text-black/70 focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none active:cursor-grabbing dark:text-white/50 dark:hover:text-white/70 dark:focus-visible:ring-white/30"
          {...attributes}
          {...listeners}
        >
          <FiMove aria-hidden className="h-3.5 w-3.5" />
        </button>
      )}
      {children}
    </li>
  );
}

export function TaskChecklistPanel({
  items: loadedItems,
  loading,
  newItemTitle,
  onAdd,
  onAddPasted,
  onDelete,
  onNewItemTitleChange,
  onRename,
  onReorder,
  onToggle,
  saving,
}: {
  items: Subtask[];
  /** The task's items are being fetched, so any held here may be stale. */
  loading: boolean;
  newItemTitle: string;
  onAdd: () => void;
  onAddPasted: (pasted: ChecklistPasteItem[]) => void;
  onDelete: (item: Subtask) => void;
  onNewItemTitleChange: (value: string) => void;
  /** Resolves true once saved, so the row knows to close its editor. */
  onRename: (item: Subtask, title: string) => Promise<boolean>;
  /** Moves the first item into the second's place. */
  onReorder: (activeId: string, overId: string) => void;
  onToggle: (item: Subtask) => void;
  saving: boolean;
}) {
  const items = loading ? [] : loadedItems;
  const completed = items.filter((item) => item.is_completed).length;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [renaming, setRenaming] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const [showAllOpen, setShowAllOpen] = useState(false);
  // Ticked during this visit, so they stay put instead of jumping into the
  // folded done group from under the pointer.
  const [tickedHere, setTickedHere] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const listId = useId();
  // See ResourceLinksFields: an explicit id keeps dnd-kit's aria-describedby
  // stable across the server render and hydration.
  const dndId = useId();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  useEffect(() => {
    try {
      const saved = localStorage.getItem(showDoneStorageKey) === "true";
      queueMicrotask(() => setShowDone(saved));
    } catch {
      // Storage can be blocked; folding done items is a fine default.
    }
  }, []);

  function toggleShowDone() {
    const next = !showDone;
    setShowDone(next);
    try {
      localStorage.setItem(showDoneStorageKey, String(next));
    } catch {
      // Storage can be blocked; the toggle still works for this visit.
    }
  }

  const { open, done } = partitionChecklist(items, tickedHere);
  const visibleOpen = showAllOpen ? open : open.slice(0, VISIBLE_OPEN_ITEMS);
  const visible = showDone ? [...visibleOpen, ...done] : visibleOpen;
  const reorderable = items.length > 1 && editingId === null;

  function toggle(item: Subtask) {
    if (!item.is_completed)
      setTickedHere((current) => new Set(current).add(item.id));
    onToggle(item);
  }

  // dnd-kit announces items by id by default, which reads a UUID aloud.
  const titleOf = (id: string | number) =>
    `“${items.find((item) => item.id === String(id))?.title ?? "item"}”`;
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${titleOf(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over
        ? `${titleOf(active.id)} was moved over ${titleOf(over.id)}.`
        : `${titleOf(active.id)} is no longer over the list.`,
    onDragEnd: ({ active, over }) =>
      over
        ? `${titleOf(active.id)} was dropped over ${titleOf(over.id)}.`
        : `${titleOf(active.id)} was dropped.`,
    onDragCancel: ({ active }) => `Moving ${titleOf(active.id)} was cancelled.`,
  };

  function finishDrag(event: DragEndEvent) {
    if (event.over && event.active.id !== event.over.id)
      onReorder(String(event.active.id), String(event.over.id));
  }

  function beginEdit(item: Subtask) {
    setEditingId(item.id);
    setEditingTitle(item.title);
  }

  async function saveEdit(item: Subtask) {
    if (!editingTitle.trim()) return;
    setRenaming(true);
    if (await onRename(item, editingTitle)) setEditingId(null);
    setRenaming(false);
  }

  // The title doubles as the toggle, so selecting its text to copy it is
  // fiddly; this hands it over without changing the item.
  async function copy(item: Subtask) {
    try {
      await navigator.clipboard.writeText(item.title);
      toast.success("Checklist item copied.");
    } catch {
      toast.error("The checklist item could not be copied.");
    }
  }

  function renderRow(item: Subtask) {
    if (editingId === item.id)
      return (
        <li key={item.id}>
          <form
            className="flex items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void saveEdit(item);
            }}
          >
            <div className="min-w-0 flex-1">
              <Input
                label={`Rename “${item.title}”`}
                hideLabel
                name={`subtask-title-${item.id}`}
                value={editingTitle}
                onChange={(event) => setEditingTitle(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    event.preventDefault();
                    setEditingId(null);
                  }
                }}
                disabled={renaming}
                autoFocus
                required
                maxLength={1000}
              />
            </div>
            <IconButton
              type="submit"
              label="Save checklist item"
              variant="archive"
              disabled={renaming || !editingTitle.trim()}
            >
              <FiCheck />
            </IconButton>
            <IconButton
              label="Cancel editing"
              disabled={renaming}
              onClick={() => setEditingId(null)}
            >
              <FiX />
            </IconButton>
          </form>
        </li>
      );

    return (
      <SortableRow
        key={item.id}
        id={item.id}
        title={item.title}
        reorderable={reorderable}
      >
        {/* The title toggles too, so the whole row is a hit target. */}
        <Tooltip
          content={`${item.is_completed ? "Reopen" : "Complete"} ${item.title}`}
          triggerClassName="min-w-0 flex-1"
        >
          <button
            type="button"
            role="checkbox"
            aria-checked={item.is_completed}
            onClick={() => toggle(item)}
            className="group flex min-h-9 min-w-0 flex-1 items-center gap-2 rounded text-left focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none dark:focus-visible:ring-white/30"
          >
            <span
              aria-hidden
              className={`grid h-5 w-5 shrink-0 place-items-center rounded border transition ${item.is_completed ? "border-emerald-500 bg-emerald-500 text-white" : "border-black/20 group-hover:border-black/40 dark:border-white/25 dark:group-hover:border-white/50"}`}
            >
              {item.is_completed && <FiCheck aria-hidden />}
            </span>
            <span
              className={`min-w-0 flex-1 text-sm break-words ${item.is_completed ? "text-black/70 line-through dark:text-white/70" : ""}`}
            >
              {item.title}
            </span>
          </button>
        </Tooltip>
        <DropdownMenu>
          <ResponsiveTableMenuButton label={`Actions for “${item.title}”`} />
          <DropdownMenuItems align="end">
            <DropdownMenuItem onClick={() => beginEdit(item)}>
              <FiEdit2 aria-hidden /> Edit
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => void copy(item)}>
              <FiCopy aria-hidden /> Copy text
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem destructive onClick={() => onDelete(item)}>
              <FiTrash2 aria-hidden /> Delete
            </DropdownMenuItem>
          </DropdownMenuItems>
        </DropdownMenu>
      </SortableRow>
    );
  }

  return (
    <DisclosureCard
      defaultOpen
      className=""
      buttonClassName="flex w-full items-center justify-between gap-3 rounded-lg py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-black/25 dark:focus-visible:ring-white/30"
      panelClassName="space-y-3 pt-3"
      iconClassName="h-3.5 w-3.5"
      summary={
        <span className="flex items-center gap-2">
          <span className="text-xs font-semibold tracking-caps uppercase">
            Checklist
          </span>
          {!loading && <CountBadge>{items.length}</CountBadge>}
        </span>
      }
    >
      {loading && (
        <>
          <span className="sr-only" role="status">
            Loading checklist
          </span>
          <TaskChecklistSkeletons />
        </>
      )}
      {items.length > 0 && (
        <div
          role="progressbar"
          aria-label="Checklist progress"
          aria-valuemin={0}
          aria-valuemax={items.length}
          aria-valuenow={completed}
          aria-valuetext={`${completed} of ${items.length} done`}
          className="h-1.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/10"
        >
          <div
            className="h-full bg-emerald-500 transition-all motion-reduce:transition-none"
            style={{ width: `${(completed / items.length) * 100}%` }}
          />
        </div>
      )}
      {visible.length > 0 && (
        <DndContext
          id={dndId}
          sensors={sensors}
          collisionDetection={closestCenter}
          accessibility={{ announcements }}
          onDragEnd={finishDrag}
        >
          <SortableContext
            items={visible.map((item) => item.id)}
            strategy={verticalListSortingStrategy}
          >
            <ul id={listId} aria-label="Checklist items" className="space-y-1">
              {visible.map(renderRow)}
            </ul>
          </SortableContext>
        </DndContext>
      )}
      {items.length > 0 && open.length === 0 && !showDone && (
        <p className="text-sm text-black/70 dark:text-white/70">
          Everything on this list is done.
        </p>
      )}
      {(open.length > VISIBLE_OPEN_ITEMS || done.length > 0) && (
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {open.length > VISIBLE_OPEN_ITEMS && (
            <ShowMoreToggle
              expanded={showAllOpen}
              total={open.length}
              noun="open items"
              controls={listId}
              onToggle={() => setShowAllOpen(!showAllOpen)}
            />
          )}
          {done.length > 0 && (
            <ShowMoreToggle
              expanded={showDone}
              total={done.length}
              noun="done items"
              label={`Show ${done.length} done ${done.length === 1 ? "item" : "items"}`}
              controls={listId}
              onToggle={toggleShowDone}
            />
          )}
        </div>
      )}
      <div className="grid w-full gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0 flex-1">
          <Input
            label="New checklist item"
            hideLabel
            name="new-subtask"
            value={newItemTitle}
            onChange={(event) => onNewItemTitleChange(event.target.value)}
            placeholder="Add a checklist item, or paste a list…"
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                onAdd();
              }
            }}
            onPaste={(event) => {
              // A single-line input drops the newlines, so a pasted list has
              // to be claimed here or it collapses into one run-on item.
              const pasted = parseChecklistPaste(
                event.clipboardData.getData("text/plain"),
              );
              if (!isChecklistPaste(pasted)) return;
              event.preventDefault();
              onAddPasted(pasted);
            }}
          />
        </div>
        <Button
          type="button"
          variant="action"
          size="field"
          leftIcon={<FiPlus />}
          onClick={onAdd}
          loading={saving}
          disabled={saving || !newItemTitle.trim()}
          className="w-full sm:w-auto"
        >
          Add
        </Button>
      </div>
    </DisclosureCard>
  );
}
