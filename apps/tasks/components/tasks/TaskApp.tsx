"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PendingResults, toast } from "@ryanmeetup/ui";

import {
  usePagination,
  useQueryParamState,
  useSearchFilter,
} from "@ryanmeetup/hooks";
import { useToday } from "@ryansle/shared-utils/hooks";
import type { Task } from "@/lib/tasks/task-types";
import type { WorkspaceData } from "@/lib/workspace/workspace-types";
import { editorTriggers, WorkspacePageShell } from "@/components/global";
import { TaskFilterBar } from "./TaskFilterBar";
import { TaskListView } from "./TaskListView";
import { TaskWorkspaceHeader } from "./TaskWorkspaceHeader";
import { TaskWorkspaceModals } from "./TaskWorkspaceModals";
import { useWorkspaceData } from "@/hooks/useWorkspaceData";
import { useProjectFavorites } from "@/hooks/useProjectFavorites";
import { useTaskFilters } from "@/hooks/useTaskFilters";
import { useCollapsedStatuses } from "@/hooks/useCollapsedStatuses";
import { useBackgroundRefresh } from "@/hooks/useBackgroundRefresh";
import { useBoardAutoScroll } from "@/hooks/useBoardAutoScroll";
import { createTaskMutationService } from "@/lib/tasks/task-mutations";
import { taskKey, parseTaskKey, taskPath } from "@/lib/tasks/task-key";
import { errorMessage } from "@/lib/presentation";
import {
  deriveVisibleTasks,
  indexTaskAssignees,
  indexTaskCategories,
} from "@/lib/tasks/task-view";
import {
  countResolvedTaskFilters,
  useResolvedTaskFilters,
} from "@/hooks/useResolvedTaskFilters";
import { useReadableFilterParams } from "@/hooks/useReadableFilterParams";
import { useTaskPageLoader } from "@/hooks/useTaskPageLoader";
import { useTaskScope } from "@/hooks/useTaskScope";
import { useTaskEditorController } from "@/hooks/useTaskEditorController";
import { useTaskBoardDrag } from "@/hooks/useTaskBoardDrag";
import { TaskBoardView } from "./TaskBoardView";
import { StatusReasonDialog } from "./StatusReasonDialog";
import { useTaskMoves } from "@/hooks/useTaskMoves";
import { useTaskQuickActions } from "@/hooks/useTaskQuickActions";
import { projectPath } from "@/lib/resources/project-route";
import { withAccessPreview } from "@/lib/access/access-preview";
import type { SavedTaskViewsState } from "@/lib/tasks/saved-task-views";
import { SavedTaskViews } from "./SavedTaskViews";
import { useSavedTaskViews } from "./useSavedTaskViews";

type View = "board" | "list";

export function TaskApp({
  initialData,
  demoMode,
  initialTaskId,
  initialSavedViews = { views: [], available: true },
}: {
  initialData: WorkspaceData;
  demoMode: boolean;
  initialTaskId?: string;
  initialSavedViews?: SavedTaskViewsState;
}) {
  const initialTaskNumber = initialTaskId ? parseTaskKey(initialTaskId) : null;
  const initialEditing = initialTaskId
    ? (initialData.tasks.find(
        (task) =>
          task.id === initialTaskId || task.task_number === initialTaskNumber,
      ) ?? null)
    : null;
  const { data, setData, getData } = useWorkspaceData(initialData, demoMode);
  const router = useRouter();
  const mutations = useMemo(
    () => createTaskMutationService({ demoMode, getData, setData }),
    [demoMode, getData, setData],
  );
  const [viewParam, setView] = useQueryParamState("view", "board");
  const [committedSearch] = useQueryParamState("q", "");
  const { page, pageSize, setPage, setPageSize, syncPage, syncPageSize } =
    usePagination();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [categoryEditId, setCategoryEditId] = useState<string | null>(null);
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [projectEditId, setProjectEditId] = useState<string | null>(null);
  const [taskPendingDelete, setTaskPendingDelete] = useState<Task | null>(null);
  const [taskDeleting, setTaskDeleting] = useState(false);
  const boardScrollRef = useRef<HTMLDivElement>(null);
  const {
    setQuery: setSearch,
    filtered: searchedTasks,
    isPending: searchPending,
  } = useSearchFilter({
    data: data.tasks,
    buildHaystack: (task) =>
      `${taskKey(task)} ${task.title} ${task.description ?? ""}`.toLowerCase(),
  });
  const filters = useTaskFilters(setSearch);
  const { sort, visibility } = filters;
  // Archived work is a record rather than a workflow. A board of it is mostly
  // empty lanes, because only a status that closes work can hold an archived
  // task, so the archive always reads as a list.
  const view: View =
    visibility === "archived"
      ? "list"
      : viewParam === "list"
        ? "list"
        : "board";
  const resolved = useResolvedTaskFilters(data, filters);
  const savedViews = useSavedTaskViews({
    initial: initialSavedViews,
    current: {
      version: 1,
      filters: resolved.queryFilters,
      view,
      sort,
      visibility,
    },
    data,
    demoMode,
    clearSearch: () => setSearch(""),
  });
  useReadableFilterParams({ data, filters, resolved });
  const { collapsedStatusIds, expandStatusSection, toggleStatusSection } =
    useCollapsedStatuses();
  const {
    loading: taskPageLoading,
    loadTaskPage,
    refreshTaskPage,
  } = useTaskPageLoader({
    demoMode,
    preview: data.accessPreview,
    getData,
    setData,
    filters: resolved.queryFilters,
    page,
    pageSize,
    setPage,
    syncPage,
    syncPageSize,
    search: committedSearch,
    sort,
    view,
    visibility,
  });
  const scope = useTaskScope({ data, resolved, visibility });
  const favorites = useProjectFavorites({ data, setData, demoMode });
  const filterCount = countResolvedTaskFilters(resolved, {
    isMyTasks: scope.isMyTasks,
  });

  const categoriesByTask = useMemo(
    () => indexTaskCategories(data.taskCategories),
    [data.taskCategories],
  );
  const assigneesByTask = useMemo(
    () => indexTaskAssignees(data.taskAssignees),
    [data.taskAssignees],
  );
  const { queryFilters, selectedProject, selectedStatus, statuses } = resolved;
  const { clock } = filters;
  const today = useToday();
  const visibleTasks = useMemo(
    () =>
      deriveVisibleTasks({
        assigneesByTask,
        categoriesByTask,
        clock,
        filters: queryFilters,
        sort,
        tasks: searchedTasks,
        today,
        view,
        visibility,
      }),
    [
      assigneesByTask,
      categoriesByTask,
      clock,
      queryFilters,
      searchedTasks,
      sort,
      today,
      view,
      visibility,
    ],
  );
  const listTasks =
    view === "list" ? visibleTasks.slice(0, pageSize) : visibleTasks;
  const visibleTaskCount =
    view === "list"
      ? (data.taskPage?.totalCount ?? visibleTasks.length)
      : visibleTasks.length;

  const editor = useTaskEditorController({
    initialEditing,
    initialData,
    data,
    setData,
    demoMode,
    mutations,
    assigneesByTask,
    categoriesByTask,
    defaults: {
      statusId: selectedStatus?.id ?? statuses[1]?.id ?? statuses[0]?.id ?? "",
      categoryIds: resolved.includedCategoryIds,
      projectId: selectedProject?.id ?? null,
      assigneeIds: resolved.selectedAssignee
        ? [resolved.selectedAssignee.id]
        : [],
      priority: resolved.selectedPriority ?? "medium",
    },
    afterSave: async () => {
      if (!demoMode) await loadTaskPage(true);
    },
  });

  async function removeTask(id: string) {
    setTaskDeleting(true);
    try {
      await mutations.remove(id);
      if (!demoMode && view === "list") await loadTaskPage(true);
      setTaskPendingDelete(null);
      editor.modal.setOpen(false);
      toast.success("Task deleted.");
    } catch (error) {
      toast.error(errorMessage(error, "The task could not be deleted."));
    } finally {
      setTaskDeleting(false);
    }
  }

  const moves = useTaskMoves({
    getData,
    mutations,
    onMoved: async () => {
      if (!demoMode && view === "list") await loadTaskPage(true);
    },
  });
  const quick = useTaskQuickActions({ getData, mutations });
  const boardDrag = useTaskBoardDrag(moves.move);
  useBackgroundRefresh({
    enabled: !demoMode,
    paused:
      moves.pendingIds.size > 0 ||
      quick.pendingIds.size > 0 ||
      Boolean(boardDrag.state.draggedTaskId) ||
      editor.form.saving ||
      taskDeleting,
    refresh: refreshTaskPage,
  });
  useBoardAutoScroll(Boolean(boardDrag.state.draggedTaskId), boardScrollRef);

  return (
    <>
      <WorkspacePageShell
        data={data}
        demoMode={demoMode}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        onCreateCategory={() => {
          setCategoryEditId(null);
          setCategoriesOpen(true);
        }}
        onCreateProject={() => {
          setProjectEditId(null);
          setProjectsOpen(true);
        }}
        onNewTask={() => editor.openCreate()}
        setData={setData}
        contentClassName="flex min-h-0 flex-1 flex-col"
      >
        <div
          data-board-page=""
          className="flex min-h-0 flex-1 flex-col p-4 sm:p-6 lg:p-8"
        >
          <TaskWorkspaceHeader
            scope={{
              assignee: filters.assignee,
              currentUserId: data.currentProfile.id,
              demoMode,
              isMyTasks: scope.isMyTasks,
              myTasksName: scope.myTasksName,
              projectFavorite: selectedProject
                ? favorites.isFavorite(selectedProject.id)
                : false,
              projectFavoritePending: selectedProject
                ? favorites.isPending(selectedProject.id)
                : false,
              projectDetailsHref: selectedProject
                ? withAccessPreview(
                    projectPath(selectedProject, data.projects),
                    data.accessPreview,
                  )
                : null,
              scopeDescription: scope.scopeDescription,
              selectedCategory: resolved.selectedCategory,
              selectedProject,
              projectOwners: resolved.selectedProjectOwners,
              projectAttachmentCount: attachmentCount(
                data.resourceAttachmentCounts?.projects,
                selectedProject?.id,
              ),
              categoryAttachmentCount: attachmentCount(
                data.resourceAttachmentCounts?.categories,
                resolved.selectedCategory?.id,
              ),
              taskCount: visibleTaskCount,
              view,
              viewTitle: scope.viewTitle,
              viewingAsGroup: scope.viewingAsGroup,
              visibility,
            }}
            controls={{
              onEditProject: () => {
                if (!selectedProject) return;
                setProjectEditId(selectedProject.id);
                setProjectsOpen(true);
              },
              onProjectLinksSaved: (links) => {
                if (!selectedProject) return;
                setData((current) => ({
                  ...current,
                  projects: current.projects.map((project) =>
                    project.id === selectedProject.id
                      ? { ...project, links }
                      : project,
                  ),
                }));
              },
              onToggleProjectFavorite: () => {
                if (!selectedProject) return;
                void favorites.toggle(selectedProject);
              },
              onEditCategory: () => {
                if (!resolved.selectedCategory) return;
                setCategoryEditId(resolved.selectedCategory.id);
                setCategoriesOpen(true);
              },
              onSetAssignee: filters.setAssignee,
              onSetView: setView,
              onSetVisibility: filters.setVisibility,
            }}
          />
          <TaskFilterBar
            headerActions={
              <SavedTaskViews controller={savedViews} data={data} />
            }
            data={data}
            filters={filters}
            resolved={resolved}
            filterCount={filterCount}
          />

          <PendingResults
            pending={view === "board" && searchPending}
            label="Loading tasks"
            surface="page"
            size="lg"
            className="rounded-2xl"
            fill={view === "board"}
          >
            {view === "board" ? (
              <TaskBoardView
                data={data}
                tasks={visibleTasks}
                statuses={statuses}
                collapsedStatusIds={collapsedStatusIds}
                scrollRef={boardScrollRef}
                drag={boardDrag}
                onToggleStatus={toggleStatusSection}
                onExpandStatus={expandStatusSection}
                onCreate={editor.openCreate}
                onOpen={editor.openEdit}
                actions={{
                  currentProfileId: data.currentProfile.id,
                  editorSurface: data.currentProfile.editor_surface,
                  statuses,
                  readOnly: Boolean(data.accessPreview),
                  pendingIds: new Set([
                    ...quick.pendingIds,
                    ...moves.pendingIds,
                  ]),
                  move: moves.move,
                  update: quick.update,
                }}
              />
            ) : (
              <TaskListView
                data={{
                  assigneesByTask,
                  categories: resolved.categories,
                  categoriesByTask,
                  profiles: resolved.profiles,
                  projects: resolved.projects,
                  statuses,
                  tasks: listTasks,
                }}
                loading={taskPageLoading || searchPending}
                archived={visibility === "archived"}
                editorSurface={data.currentProfile.editor_surface}
                // Table rows have no trigger pair; a pinned "page" preference
                // sends them to the task's page instead of the dialog.
                onOpenTask={
                  editorTriggers(data.currentProfile.editor_surface).dialog
                    ? editor.openEdit
                    : (task) => router.push(taskPath(task))
                }
                pagination={{
                  page: data.taskPage?.page ?? page,
                  pageSize: data.taskPage?.pageSize ?? pageSize,
                  totalCount: data.taskPage?.totalCount ?? visibleTasks.length,
                  onPageChange: (nextPage) => {
                    setView("list");
                    setPage(nextPage);
                  },
                  onPageSizeChange: (nextPageSize) => {
                    setView("list");
                    setPageSize(nextPageSize);
                  },
                }}
                sorting={{
                  value: sort,
                  onChange: (nextSort) => {
                    setView("list");
                    filters.setSort(nextSort);
                  },
                  // The archive header reverses closing-date order.
                  onToggle: () =>
                    visibility === "archived"
                      ? filters.setSort(
                          sort === "closed" ? "closed-asc" : "closed",
                        )
                      : filters.setSort(sort === "due" ? "updated" : "due"),
                }}
              />
            )}
          </PendingResults>
        </div>
      </WorkspacePageShell>

      <TaskWorkspaceModals
        workspace={{ data, setData, demoMode, statuses }}
        editor={editor}
        deletion={{
          task: taskPendingDelete,
          setTask: setTaskPendingDelete,
          pending: taskDeleting,
          onConfirm: (id) => void removeTask(id),
        }}
        categories={{
          open: categoriesOpen,
          setOpen: setCategoriesOpen,
          editId: categoryEditId,
          setEditId: setCategoryEditId,
          selectedId: resolved.selectedCategory?.id,
          onRename: (name) => {
            filters.setGroup(name);
            filters.setIncludedCategories(name);
          },
        }}
        projects={{
          open: projectsOpen,
          setOpen: setProjectsOpen,
          editId: projectEditId,
          setEditId: setProjectEditId,
          selectedId: selectedProject?.id,
          onRename: filters.setProject,
        }}
      />
      <StatusReasonDialog {...moves.dialog} />
    </>
  );
}

/**
 * Resolves how many attachments a resource has from the counts loaded with the
 * page. A missing entry in a loaded map means none; a missing map means the
 * counts never loaded, which stays undefined so the header falls back to
 * assuming there may be some.
 */
function attachmentCount(
  counts: Record<string, number> | undefined,
  resourceId: string | undefined,
) {
  if (!counts || !resourceId) return undefined;
  return counts[resourceId] ?? 0;
}
