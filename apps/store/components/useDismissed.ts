"use client";

import { useCallback } from "react";
import { useStoredState } from "@ryanmeetup/hooks";

// Remembers dismissed banners in localStorage, keyed per banner. The server renders
// every banner (most visitors are new), so a returning visitor who dismissed one gets a
// brief flash rather than everyone getting a late pop-in.

/** Older versions saved a dismissal as "1"; it is now saved as `true`. */
const parseDismissed = (stored: unknown) =>
  stored === true || stored === 1 ? true : undefined;

/** Whether the banner under `key` was dismissed, and a function that dismisses it. */
export function useDismissed(key: string) {
  const [dismissed, setDismissed] = useStoredState(key, false, {
    parse: parseDismissed,
  });
  const dismiss = useCallback(() => setDismissed(true), [setDismissed]);
  return [dismissed, dismiss] as const;
}
