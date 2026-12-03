import { expect, test } from "@playwright/test";
import {
  DEMO_PREVIEW_COOKIE,
  DEMO_PREVIEW_VALUE,
} from "../../lib/demo-preview";

test.beforeEach(async ({ page, baseURL }) => {
  await page.context().addCookies([
    {
      name: DEMO_PREVIEW_COOKIE,
      value: DEMO_PREVIEW_VALUE,
      url: baseURL ?? "http://127.0.0.1:3100",
    },
  ]);
});

test("task lists fit the available width with and without a sidebar", async ({
  page,
}, testInfo) => {
  await page.goto("/board?view=list");
  // The layout preference may use a different URL key; choose the visible switch.
  await page
    .getByRole("group", { name: "Task layout" })
    .getByRole("button", { name: "List", exact: true })
    .click();
  for (const width of [390, 768, 1024, 1280, 1536, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const cards = page.locator("[data-task-list-cards]");
    const table = page.locator("[data-task-list-table]");
    const results = (await cards.isVisible()) ? cards : table;
    await expect
      .poll(() =>
        results.evaluate(
          (element) => element.scrollWidth <= element.clientWidth,
        ),
      )
      .toBe(true);
    if (width <= 1280) await expect(cards).toBeVisible();
    if (width === 1920) await expect(table).toBeVisible();
    if (await table.isVisible()) {
      const assignees = table
        .getByRole("row")
        .filter({ hasText: "Confirm launch venue" })
        .getByRole("cell")
        .nth(4);
      await expect
        .poll(() =>
          assignees.evaluate(
            (element) => element.scrollWidth <= element.clientWidth,
          ),
        )
        .toBe(true);
    }
    for (const dark of [true, false]) {
      await page.evaluate(
        (enabled) => document.documentElement.classList.toggle("dark", enabled),
        dark,
      );
      await results.screenshot({
        animations: "disabled",
        path: testInfo.outputPath(
          `task-list-${width}-${dark ? "dark" : "light"}.png`,
        ),
      });
    }
  }
  await page.setViewportSize({ width: 1536, height: 900 });
  await expect(page.locator("[data-task-list-cards]")).toBeVisible();
  await page
    .getByRole("button", { name: "Hide navigation", exact: true })
    .click();
  await expect(page.locator("[data-task-list-table]")).toBeVisible();
});
