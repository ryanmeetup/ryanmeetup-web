"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createClient } from "@/lib/supabase/client";
import { subscribeToWorkspace } from "@/lib/workspace/workspace-realtime";
import {
  readDemoWorkspace,
  writeDemoWorkspace,
} from "@/lib/workspace/demo-storage";
import type { WorkspaceData } from "@/lib/workspace/workspace-types";

export function useWorkspaceData(
  initialData: WorkspaceData,
  demoMode: boolean,
) {
  const [data, setData] = useState(initialData);
  const dataRef = useRef(data);
  useLayoutEffect(() => {
    dataRef.current = data;
  }, [data]);
  const getData = useCallback(() => dataRef.current, []);

  useEffect(() => {
    if (!demoMode) return;
    const saved = readDemoWorkspace(initialData);
    if (saved) queueMicrotask(() => setData(saved));
  }, [demoMode, initialData]);

  useEffect(() => {
    if (demoMode) writeDemoWorkspace(data);
  }, [data, demoMode]);

  useEffect(() => {
    if (demoMode || initialData.accessPreview) return;
    return subscribeToWorkspace({ supabase: createClient(), dataRef, setData });
  }, [demoMode, initialData.accessPreview]);

  return { data, setData, getData };
}
