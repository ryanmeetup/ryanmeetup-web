"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type TraverseEvent = Event & {
  navigationType: string;
  destination: { url: string; index: number };
};
type BrowserNavigation = EventTarget & {
  currentEntry: { index: number } | null;
};

/** Protect editor dismissal, links, and browser departures without adding history entries. */
export function useUnsavedChanges(dirty: boolean) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const pendingAction = useRef<(() => void) | null>(null);
  const permitted = useRef(false);
  const request = useCallback(
    (action: () => void) => {
      if (!dirty || permitted.current) {
        action();
        return;
      }
      pendingAction.current = action;
      setConfirmOpen(true);
    },
    [dirty],
  );

  const keepEditing = () => {
    pendingAction.current = null;
    setConfirmOpen(false);
  };
  const leave = () => {
    permitted.current = true;
    const action = pendingAction.current;
    pendingAction.current = null;
    setConfirmOpen(false);
    action?.();
  };

  useEffect(() => {
    if (!dirty) {
      permitted.current = false;
      return;
    }
    function beforeUnload(event: BeforeUnloadEvent) {
      if (permitted.current) return;
      event.preventDefault();
      event.returnValue = "";
    }
    function onClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        permitted.current
      )
        return;
      const anchor =
        event.target instanceof Element
          ? event.target.closest<HTMLAnchorElement>("a[href]")
          : null;
      if (
        !anchor ||
        anchor.hasAttribute("download") ||
        (anchor.target && anchor.target !== "_self")
      )
        return;
      const destination = new URL(anchor.href, window.location.href);
      if (!["http:", "https:"].includes(destination.protocol)) return;
      if (
        destination.pathname === window.location.pathname &&
        destination.search === window.location.search &&
        destination.origin === window.location.origin
      )
        return;
      event.preventDefault();
      event.stopImmediatePropagation();
      request(() => {
        if (destination.origin === window.location.origin)
          router.push(
            `${destination.pathname}${destination.search}${destination.hash}`,
          );
        else window.location.assign(destination.href);
      });
    }
    // Supported browsers expose cancelable same-origin history traversals.
    // Full-document departures (including cross-origin back) use beforeunload.
    const navigation = (window as Window & { navigation?: BrowserNavigation })
      .navigation;
    function onNavigate(rawEvent: Event) {
      const event = rawEvent as TraverseEvent;
      if (
        permitted.current ||
        event.navigationType !== "traverse" ||
        !event.cancelable ||
        !navigation?.currentEntry
      )
        return;
      const delta = event.destination.index - navigation.currentEntry.index;
      if (!delta) return;
      event.preventDefault();
      request(() => window.history.go(delta));
    }
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", onClick, true);
    navigation?.addEventListener("navigate", onNavigate);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", onClick, true);
      navigation?.removeEventListener("navigate", onNavigate);
    };
  }, [dirty, request, router]);

  return { confirmOpen, request, keepEditing, leave };
}
