import { test as base, type Page } from "@playwright/test";

/** A click before React takes over the page is lost, so tests wait as a reader would. */
async function hydrated(page: Page) {
  await page.waitForFunction(
    () =>
      !document.querySelector('script[src*="/_next/"]') ||
      Object.keys(document.body).some((key) => key.startsWith("__react")),
  );
}

/** Page loads finish once the page responds. Pass `waitUntil` to act sooner. */
export const test = base.extend({
  page: async ({ page }, provide) => {
    const goto = page.goto.bind(page);
    const reload = page.reload.bind(page);
    page.goto = async (url, options) => {
      const response = await goto(url, options);
      if (!options?.waitUntil) await hydrated(page);
      return response;
    };
    page.reload = async (options) => {
      const response = await reload(options);
      if (!options?.waitUntil) await hydrated(page);
      return response;
    };
    await provide(page);
  },
});
