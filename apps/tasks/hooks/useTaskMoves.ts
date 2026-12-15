"use client";

import { createElement, useEffect, useRef, useState } from "react";
import { FiRotateCcw } from "react-icons/fi";
import { toast } from "@ryanmeetup/ui";
import type { WorkspaceData } from "@/lib/workspace/workspace-types";
import type { createTaskMutationService } from "@/lib/tasks/task-mutations";
import type { Status } from "@/lib/tasks/task-types";
import {
  canUndoTaskMove,
  type TaskMoveSnapshot,
} from "@/lib/tasks/task-move-undo";
import { statusNeedingReason } from "@/lib/tasks/task-status-reason";
import { errorMessage } from "@/lib/presentation";
import { taskKey, taskPath } from "@/lib/tasks/task-key";

type Move = {
  id: string;
  statusId: string;
  targetId?: string;
  edge?: "before" | "after";
  position?: number;
  expected?: TaskMoveSnapshot;
  status?: Status;
};

export function useTaskMoves({
  getData,
  mutations,
  onMoved,
}: {
  getData: () => WorkspaceData;
  mutations: ReturnType<typeof createTaskMutationService>;
  onMoved?: () => Promise<void>;
}) {
  const [pendingMove, setPendingMove] = useState<Move | null>(null);
  const [reason, setReason] = useState("");
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(new Set());
  const inFlight = useRef(new Set<string>());
  const notifications = useRef(new Set<string>());
  useEffect(() => {
    const ids = notifications.current;
    return () => {
      for (const id of ids) toast.dismiss(id);
    };
  }, []);

  function cancel() {
    setPendingMove(null);
    setReason("");
  }

  async function commit(move: Move, explanation: string) {
    if (getData().accessPreview) return false;
    if (inFlight.current.has(move.id)) return false;
    const task = getData().tasks.find((item) => item.id === move.id);
    if (!task || (move.expected && !canUndoTaskMove(task, move.expected))) {
      toast.error(
        "This task has changed since that move. Open it to move it again.",
      );
      return true;
    }
    inFlight.current.add(move.id);
    setPendingIds(new Set(inFlight.current));
    try {
      const moved = await mutations.move(
        move.id,
        move.statusId,
        move.targetId,
        move.edge,
        explanation,
        move.position,
      );
      if (!moved) return false;
      if (onMoved) {
        try {
          await onMoved();
        } catch {
          toast.error("The task moved, but the list could not refresh.");
        }
      }
      if (move.expected) toast.success(`${taskKey(task)} move undone.`);
      else {
        const destination = getData().statuses.find(
          (item) => item.id === move.statusId,
        );
        const id = toast.successWithAction(
          task.status_id === moved.status_id
            ? "reordered."
            : `moved to ${destination?.name ?? "another status"}.`,
          {
            id: `task-move-${task.id}`,
            link: {
              href: taskPath(task),
              label: taskKey(task),
              leading: true,
            },
            actionLabel: "Undo",
            actionIcon: createElement(FiRotateCcw, { "aria-hidden": true }),
            duration: 8000,
            onAction: () =>
              void request({
                id: task.id,
                statusId: task.status_id,
                position: task.board_position,
                expected: moved,
              }),
          },
        );
        notifications.current.add(id);
      }
      return true;
    } catch (error) {
      toast.error(
        errorMessage(
          error,
          move.expected
            ? "The move could not be undone."
            : "The task could not be moved.",
        ),
      );
      return false;
    } finally {
      inFlight.current.delete(move.id);
      setPendingIds(new Set(inFlight.current));
    }
  }

  async function request(move: Move) {
    if (inFlight.current.has(move.id)) return;
    const current = getData();
    if (current.accessPreview) return;
    const task = current.tasks.find((item) => item.id === move.id);
    if (!task) return;
    if (move.expected && !canUndoTaskMove(task, move.expected)) {
      toast.error(
        "This task has changed since that move. Open it to move it again.",
      );
      return;
    }
    const status = statusNeedingReason(
      current.statuses,
      move.statusId,
      task.status_id,
    );
    if (status) {
      setReason("");
      setPendingMove({ ...move, status });
    } else await commit(move, "");
  }

  return {
    move: (
      id: string,
      statusId: string,
      targetId?: string,
      edge?: "before" | "after",
    ) => request({ id, statusId, targetId, edge }),
    pendingIds,
    dialog: {
      status: pendingMove?.status ?? null,
      reason,
      onReasonChange: setReason,
      pending: Boolean(pendingMove && pendingIds.has(pendingMove.id)),
      onCancel: cancel,
      onConfirm: async () => {
        if (pendingMove && (await commit(pendingMove, reason))) cancel();
      },
    },
  };
}
