import { expect } from "@playwright/test";
import type { Locator } from "@playwright/test";

/**
 * Clicks a control until the click takes effect. The dev server's pages can be
 * visible before React is ready for input, and a slow CI machine often clicks
 * in that gap, where the click is lost.
 *
 * A click that fails is ignored because the outcome decides: a menu that
 * opened late, for example, covers the button that opened it.
 */
export const clickUntil = async (
  control: Locator,
  outcome: () => Promise<void>,
) => {
  await expect(async () => {
    await control.click({ timeout: 2_000 }).catch(() => {});
    await outcome();
  }).toPass({ timeout: 25_000 });
};
