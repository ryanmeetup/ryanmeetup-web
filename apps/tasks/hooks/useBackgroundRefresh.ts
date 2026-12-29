"use client";

import { useEffect, useEffectEvent } from "react";

const REFRESH_INTERVAL_MS = 60_000;
const RETRY_DELAY_MS = 1_000;

/**
 * Keeps an open view current without a reload: refreshes when the reader comes
 * back to the tab or the network returns, and once a minute while it is
 * visible.
 *
 * Realtime covers most changes as they happen, but browsers suspend a
 * background tab's socket and Supabase does not replay what it missed.
 *
 * `refresh` resolves false when its result was out of date on arrival, which
 * asks for another try. `paused` holds refreshes while a write is in flight.
 */
export function useBackgroundRefresh({
  enabled,
  paused,
  refresh,
}: {
  enabled: boolean;
  paused: boolean;
  refresh: () => Promise<boolean>;
}) {
  const run = useEffectEvent(async () => {
    if (paused || document.visibilityState !== "visible") return true;
    return refresh();
  });

  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    let retry: number | undefined;
    const update = async () => {
      window.clearTimeout(retry);
      const settled = await run();
      if (stopped || settled) return;
      window.clearTimeout(retry);
      retry = window.setTimeout(() => void update(), RETRY_DELAY_MS);
    };
    const onWake = () => void update();
    const interval = window.setInterval(onWake, REFRESH_INTERVAL_MS);
    document.addEventListener("visibilitychange", onWake);
    // Separate windows can both be visible, so switching only moves focus.
    window.addEventListener("focus", onWake);
    window.addEventListener("online", onWake);
    return () => {
      stopped = true;
      window.clearTimeout(retry);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onWake);
      window.removeEventListener("focus", onWake);
      window.removeEventListener("online", onWake);
    };
  }, [enabled]);
}
