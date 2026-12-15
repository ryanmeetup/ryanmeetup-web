import { restoreWorkspace } from "./workspace-state";
import type { WorkspaceData } from "./workspace-types";

/**
 * Where a demo workspace keeps its changes between visits. The server only
 * knows the fixture; anything a visitor adds lives here, in the browser.
 *
 * Versioned so fixture changes do not restore stale demo branding and content.
 */
const STORAGE_KEY = "ryanmeetup.tasks.workspace.v2";

/**
 * The visitor's saved demo workspace laid over `initial`, or null when nothing
 * usable is saved. A copy that no longer parses is cleared rather than kept.
 */
export function readDemoWorkspace(
  initial: WorkspaceData,
): WorkspaceData | null {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return null;
  try {
    return restoreWorkspace(initial, JSON.parse(saved) as WorkspaceData);
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function writeDemoWorkspace(data: WorkspaceData) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}
