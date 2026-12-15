import { expect } from "@playwright/test";
import { test } from "./test";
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

test("task lists fit the available width", async ({ page }) => {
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
  }
});

test("a task in the phone list opens its page", async ({ page }) => {
  await page.goto("/board?view=list");
  await page
    .getByRole("group", { name: "Task layout" })
    .getByRole("button", { name: "List", exact: true })
    .click();
  await page.setViewportSize({ width: 390, height: 844 });
  const cards = page.locator("[data-task-list-cards]");
  await cards
    .getByRole("link", { name: /^Open / })
    .first()
    .click();
  await expect(page).toHaveURL(/\/task\/[^/]+$/);
});
