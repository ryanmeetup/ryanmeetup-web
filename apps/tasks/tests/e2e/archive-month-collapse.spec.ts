import { expect, type Page } from "@playwright/test";
import { test } from "./test";
import {
  DEMO_PREVIEW_COOKIE,
  DEMO_PREVIEW_VALUE,
} from "../../lib/demo-preview";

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

const monthName =
  /^(January|February|March|April|May|June|July|August|September|October|November|December) \d{4}$/;

test("collapses a whole archive month on desktop and mobile", async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 1920, height: 900 });
  await openDemoArchive(page, baseURL);

  const desktopMonth = page.getByRole("button", { name: monthName }).first();
  const label = await desktopMonth.innerText();
  const desktopTasks = page
    .locator(`[id="${await desktopMonth.getAttribute("aria-controls")}"]`)
    .getByRole("row");
  await expect(desktopTasks.first()).toBeVisible();
  await desktopMonth.click();
  await expect(desktopMonth).toHaveAttribute("aria-expanded", "false");
  await expect(desktopTasks.first()).toBeHidden();
  await desktopMonth.click();
  await expect(desktopTasks.first()).toBeVisible();

  await page.setViewportSize({ width: 375, height: 812 });
  const mobileMonth = page.getByRole("button", { name: label });
  // Below `sm` the default form preference opens a task on its own page, so
  // each card is a link rather than a dialog button.
  const mobileTasks = page
    .locator(`[id="${await mobileMonth.getAttribute("aria-controls")}"]`)
    .getByRole("link", { name: /^Open / });
  await expect(mobileTasks.first()).toBeVisible();
  await mobileMonth.click();
  await expect(mobileMonth).toHaveAttribute("aria-expanded", "false");
  await expect(mobileTasks.first()).toBeHidden();
  await mobileMonth.click();
  await expect(mobileTasks.first()).toBeVisible();
});
