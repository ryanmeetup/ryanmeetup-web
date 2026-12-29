"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "@ryanmeetup/ui";
import type { Task } from "@/lib/tasks/task-types";
import type { WorkspaceData } from "@/lib/workspace/workspace-types";
import {
  buildTaskQueryParams,
  taskQuerySignature as buildTaskQuerySignature,
  type TaskQueryFilters,
} from "@/lib/tasks/task-query";
import { LatestRequestTracker } from "@/lib/latest-request";
import { errorMessage } from "@/lib/presentation";

type TaskPageResponse = {
  error?: string;
  tasks?: Task[];
  taskAssignees?: WorkspaceData["taskAssignees"];
  taskCategories?: WorkspaceData["taskCategories"];
  taskLabels?: WorkspaceData["taskLabels"];
  page?: NonNullable<WorkspaceData["taskPage"]>;
};

/**
 * Owns the authoritative task fetch: it refetches whenever the query the URL
 * describes changes, and hands back a loader the mutation handlers call so a
 * paginated list reflects a write immediately.
 */
export function useTaskPageLoader({
  demoMode,
  preview,
  getData,
  setData,
  filters,
  page,
  pageSize,
  setPage,
  syncPage,
  syncPageSize,
  search,
  sort,
  view,
  visibility,
}: {
  demoMode: boolean;
  preview: WorkspaceData["accessPreview"];
  getData: () => WorkspaceData;
  setData: React.Dispatch<React.SetStateAction<WorkspaceData>>;
  filters: TaskQueryFilters;
  page: number;
  pageSize: number;
  setPage: (page: number) => void;
  syncPage: (page: number) => void;
  syncPageSize: (pageSize: number) => void;
  search: string;
  sort: string;
  view: "board" | "list";
  visibility: "active" | "archived";
}) {
  const [loading, setLoading] = useState(false);
  const taskQuerySignature = buildTaskQuerySignature({
    filters,
    pageSize,
    search,
    sort,
    view,
    visibility,
  });
  const queryKey = `${taskQuerySignature}|${page}`;
  // The page arrives with every active task, which covers the board and the
  // first list page. Any other query, at load or later, must hide those rows
  // on its very first render, before the effect starts the request.
  const [settledQueryKey, setSettledQueryKey] = useState(
    visibility === "active" && (view === "board" || page === 1)
      ? queryKey
      : null,
  );
  const loadedTaskQuery = useRef("");
  const requests = useRef(new LatestRequestTracker());

  async function fetchTaskPage(signal: AbortSignal) {
    const params = buildTaskQueryParams({
      filters,
      page,
      pageSize,
      preview,
      search,
      sort,
      view,
      visibility,
    });
    const response = await fetch(`/api/tasks?${params}`, { signal });
    return { response, result: (await response.json()) as TaskPageResponse };
  }

  function applyTaskPage(
    result: TaskPageResponse & Required<Pick<TaskPageResponse, "tasks">>,
    replace: boolean,
  ) {
    setData((current) => {
      const ids = new Set(result.tasks.map((task) => task.id));
      const mergeRows = <T extends { task_id: string }>(
        oldRows: T[],
        rows: T[],
      ) =>
        replace
          ? rows
          : [...oldRows.filter((row) => !ids.has(row.task_id)), ...rows];
      return {
        ...current,
        tasks:
          replace || view === "list"
            ? result.tasks
            : [
                ...current.tasks,
                ...result.tasks.filter(
                  (task) => !current.tasks.some((item) => item.id === task.id),
                ),
              ],
        taskAssignees: mergeRows(
          current.taskAssignees,
          result.taskAssignees ?? [],
        ),
        taskCategories: mergeRows(
          current.taskCategories,
          result.taskCategories ?? [],
        ),
        taskLabels: mergeRows(current.taskLabels, result.taskLabels ?? []),
        taskPage: view === "list" ? result.page : undefined,
      };
    });
    if (view === "list" && result.page) {
      syncPage(result.page.page);
      syncPageSize(result.page.pageSize);
    }
  }

  async function loadTaskPage(replace = false) {
    if (demoMode) return;
    const request = requests.current.start();
    setLoading(true);
    try {
      const { response, result } = await fetchTaskPage(
        request.controller.signal,
      );
      if (!requests.current.isLatest(request)) return;
      if (!response.ok || !result.tasks || !result.page)
        throw new Error(result.error ?? "Tasks could not be loaded.");
      applyTaskPage({ ...result, tasks: result.tasks }, replace);
      setSettledQueryKey(queryKey);
    } catch (error) {
      if (!requests.current.isLatest(request)) return;
      setSettledQueryKey(queryKey);
      toast.error(errorMessage(error, "Tasks could not be loaded."));
    } finally {
      if (requests.current.finish(request)) setLoading(false);
    }
  }

  /**
   * Refetch the current query with no loading state or error message, since
   * nobody asked for it. It gives way to any requested load. Resolves false
   * when the workspace changed while the request ran: that response may
   * predate a move or save, so it is dropped rather than undoing one on screen.
   */
  async function refreshTaskPage() {
    if (demoMode || requests.current.getActive()) return true;
    const before = getData();
    const request = requests.current.start();
    try {
      const { response, result } = await fetchTaskPage(
        request.controller.signal,
      );
      if (!requests.current.isLatest(request)) return true;
      if (!response.ok || !result.tasks || !result.page) return true;
      if (getData() !== before) return false;
      applyTaskPage({ ...result, tasks: result.tasks }, true);
      return true;
    } catch {
      return true;
    } finally {
      requests.current.finish(request);
    }
  }

  useEffect(() => {
    if (demoMode) return;
    if (
      view === "list" &&
      loadedTaskQuery.current &&
      loadedTaskQuery.current !== taskQuerySignature &&
      page !== 1
    ) {
      loadedTaskQuery.current = taskQuerySignature;
      setPage(1);
      return;
    }
    loadedTaskQuery.current = taskQuerySignature;
    const requestTracker = requests.current;
    void loadTaskPage(true);
    const request = requestTracker.getActive();
    return () => {
      if (request) requestTracker.abort(request);
    };
    // Query values are normalized above; fetching from this signature keeps
    // URL pagination and the authoritative server result in sync.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoMode, page, taskQuerySignature, view]);

  return {
    loading: loading || (!demoMode && settledQueryKey !== queryKey),
    loadTaskPage,
    refreshTaskPage,
  };
}
