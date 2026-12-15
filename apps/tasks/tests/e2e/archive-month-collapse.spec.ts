import { expect, type Locator, type Page } from "@playwright/test";
import { test } from "./test";
import {
  DEMO_PREVIEW_COOKIE,
  DEMO_PREVIEW_VALUE,
} from "../../lib/demo-preview";
import { demoData } from "../../lib/workspace/demo-data";

const archivedTitle = demoData.tasks.find((task) => task.archived_at)!.title;

const monthName =
  /^(January|February|March|April|May|June|July|August|September|October|November|December) \d{4}$/;

async function openDemoArchive(page: Page, baseURL: string | undefined) {
  await page.context().addCookies([
    {
      name: DEMO_PREVIEW_COOKIE,
      value: DEMO_PREVIEW_VALUE,
      url: baseURL ?? "http://127.0.0.1:3100",
    },
  ]);
  await page.goto("/board");
  await page
    .getByRole("group", { name: "Task status" })
    .getByRole("button", { name: "Archive" })
    .click();
}

/** The month control whose panel holds the archived task, and that task. */
async function monthHoldingTask(page: Page) {
  await expect(
    page.getByRole("button", { name: monthName }).first(),
  ).toBeVisible();
  let found: { month: Locator; task: Locator } | undefined;
  // The layout keeps settling for a moment after a viewport change.
  await expect(async () => {
    found = undefined;
    for (const month of await page
      .getByRole("button", { name: monthName })
      .all()) {
      const task = page
        .locator(`[id="${await month.getAttribute("aria-controls")}"]`)
        .getByText(archivedTitle)
        .filter({ visible: true })
        .first();
      if (await task.isVisible()) found = { month, task };
    }
    expect(found, `an archive month shows "${archivedTitle}"`).toBeTruthy();
  }).toPass();
  return found!;
}

async function expectMonthCollapses(page: Page) {
  const { month, task } = await monthHoldingTask(page);
  await month.click();
  await expect(task).not.toBeInViewport();
  await month.click();
  await expect(task).toBeInViewport();
}

test("collapses a whole archive month on desktop and mobile", async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 1920, height: 900 });
  await openDemoArchive(page, baseURL);
  await expectMonthCollapses(page);

  await page.setViewportSize({ width: 375, height: 812 });
  await expectMonthCollapses(page);
});
