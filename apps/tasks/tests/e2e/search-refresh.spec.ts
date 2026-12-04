import { expect } from "@playwright/test";
import { test } from "./test";
import {
  DEMO_PREVIEW_COOKIE,
  DEMO_PREVIEW_VALUE,
} from "../../lib/demo-preview";

test("refreshing a page's data keeps the search", async ({ page, baseURL }) => {
  await page.context().addCookies([
    {
      name: DEMO_PREVIEW_COOKIE,
      value: DEMO_PREVIEW_VALUE,
      url: baseURL ?? "http://127.0.0.1:3100",
    },
  ]);
  await page.goto("/notes");
  await page.waitForLoadState("networkidle");
  const search = page.getByLabel("Search notes");
  await search.fill("lantern");
  await expect(page).toHaveURL(/note-search=lantern/);

  const refreshed = page.waitForResponse((response) =>
    response.url().includes("_rsc="),
  );
  await page.evaluate(() =>
    (
      window as unknown as { next: { router: { refresh(): void } } }
    ).next.router.refresh(),
  );
  await (await refreshed).finished();
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(/note-search=lantern/);
  await expect(search).toHaveValue("lantern");
});
