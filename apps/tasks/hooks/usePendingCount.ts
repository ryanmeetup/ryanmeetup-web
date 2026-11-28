"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * A sidebar badge's count from an endpoint answering `{ pending: number }`.
 * `null` until the first answer, and again whenever the count cannot be read,
 * so a failed request shows no badge rather than a stale or invented number.
 *
 * Re-counts on navigation, when the tab regains focus, and whenever
 * `changedEvent` is dispatched on `window`.
 */
export function usePendingCount(
  url: string,
  changedEvent: string,
  enabled: boolean,
) {
  const pathname = usePathname();
  const [pending, setPending] = useState<number | null>(null);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    const bump = () => setRevision((current) => current + 1);
    const onVisible = () => {
      if (document.visibilityState === "visible") bump();
    };
    window.addEventListener(changedEvent, bump);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener(changedEvent, bump);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [changedEvent, enabled]);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    fetch(url, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const body: unknown = response.ok ? await response.json() : null;
        const count =
          body && typeof body === "object" && "pending" in body
            ? body.pending
            : null;
        setPending(
          typeof count === "number" && Number.isSafeInteger(count) && count >= 0
            ? count
            : null,
        );
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setPending(null);
        if (!(error instanceof DOMException && error.name === "AbortError"))
          console.warn(`Pending count failed: ${url}`);
      });
    return () => controller.abort();
  }, [enabled, pathname, revision, url]);

  return enabled ? pending : null;
}
