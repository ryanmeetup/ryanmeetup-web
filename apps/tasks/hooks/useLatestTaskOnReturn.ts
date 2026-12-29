"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { loadLatestTask } from "@/lib/tasks/latest-task";
import type { SavedTask } from "@/lib/tasks/task-mutations";

/** Long enough to read why the editor is covered, rather than a flicker. */
const MIN_VISIBLE_MS = 500;
const TIMEOUT_MS = 5_000;

export type LatestTaskResult =
  { kind: "loaded"; saved: SavedTask } | { kind: "missing" | "failed" };

/**
 * Rereads a task when the reader comes back to the tab. True while it is
 * checking, when the editor must not accept input. Always settles: a check
 * that fails or takes too long reports `failed` instead of holding the editor.
 */
export function useLatestTaskOnReturn(
  taskId: string | null,
  onResult: (result: LatestTaskResult) => void,
) {
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const report = useEffectEvent(onResult);

  useEffect(() => {
    if (!taskId) return;
    let active: AbortController | null = null;

    const check = async () => {
      if (active || document.visibilityState !== "visible") return;
      const controller = new AbortController();
      active = controller;
      setCheckingId(taskId);
      let timer: number | undefined;
      const timedOut = new Promise<never>((_, reject) => {
        timer = window.setTimeout(() => {
          controller.abort();
          reject(new Error("The latest task took too long to load."));
        }, TIMEOUT_MS);
      });
      const [result] = await Promise.all([
        Promise.race([
          loadLatestTask(createClient(), taskId, controller.signal),
          timedOut,
        ]).then(
          (saved): LatestTaskResult =>
            saved ? { kind: "loaded", saved } : { kind: "missing" },
          (): LatestTaskResult => ({ kind: "failed" }),
        ),
        new Promise((resolve) => window.setTimeout(resolve, MIN_VISIBLE_MS)),
      ]);
      window.clearTimeout(timer);
      if (active !== controller) return;
      active = null;
      report(result);
      setCheckingId(null);
    };

    const onReturn = () => void check();
    document.addEventListener("visibilitychange", onReturn);
    window.addEventListener("focus", onReturn);
    return () => {
      active?.abort();
      active = null;
      setCheckingId(null);
      document.removeEventListener("visibilitychange", onReturn);
      window.removeEventListener("focus", onReturn);
    };
  }, [taskId]);

  return taskId !== null && checkingId === taskId;
}
