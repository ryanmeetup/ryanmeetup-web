"use client";

import { useEffect, useState } from "react";
import { NotFoundCard } from "@ryanmeetup/ui";
import { useInstance } from "@/components/global";
import { readDemoWorkspace } from "@/lib/workspace/demo-storage";
import type { WorkspaceData } from "@/lib/workspace/workspace-types";
import { EditTaskPageClient } from "./EditTaskPageClient";
import { TaskPageClient } from "./TaskPageClient";

type Found = { data: WorkspaceData; taskId: string } | null;

/**
 * `/task/[key]` and its edit route for a task the demo fixture does not hold.
 *
 * A task created in the demo lives only in this browser's storage, so the
 * server cannot find it and would answer not found. This looks the key up in
 * the saved workspace instead, and only then says the task is missing.
 */
export function DemoTaskRoute({
  initialData,
  taskNumber,
  view,
}: {
  initialData: WorkspaceData;
  taskNumber: number;
  view: "detail" | "edit";
}) {
  // undefined while storage has not been read; null once it has, and missed.
  const [found, setFound] = useState<Found | undefined>(undefined);
  const instance = useInstance();

  useEffect(() => {
    const data = readDemoWorkspace(initialData);
    const task = data?.tasks.find((item) => item.task_number === taskNumber);
    queueMicrotask(() =>
      setFound(data && task ? { data, taskId: task.id } : null),
    );
  }, [initialData, taskNumber]);

  if (found === undefined) return null;
  if (found === null)
    return (
      <main className="grid min-h-[85svh] items-center px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <NotFoundCard
          title={
            <>
              Wrong turn.
              <br />
              Work awaits.
            </>
          }
          description={`We couldn’t find this task in ${instance.name}. Head back to your workspace to keep things moving.`}
          primaryAction={{ href: "/board", label: "Open task board" }}
          secondaryAction={{ href: "/", label: "Workspace home" }}
          helpText="Tasks you add in the demo are saved in this browser only."
        />
      </main>
    );

  const Page = view === "edit" ? EditTaskPageClient : TaskPageClient;
  return <Page initialData={found.data} taskId={found.taskId} demoMode />;
}
