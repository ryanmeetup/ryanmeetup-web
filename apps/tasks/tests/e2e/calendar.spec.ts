import { expect, type Page } from "@playwright/test";
import { test } from "./test";
import {
  DEMO_PREVIEW_COOKIE,
  DEMO_PREVIEW_VALUE,
} from "../../lib/demo-preview";
import { addMonths } from "@ryansle/shared-utils/dates";
import { demoData } from "../../lib/workspace/demo-data";

async function openDemoCalendar(page: Page, baseURL: string | undefined) {
  await page.context().addCookies([
    {
      name: DEMO_PREVIEW_COOKIE,
      value: DEMO_PREVIEW_VALUE,
      url: baseURL ?? "http://127.0.0.1:3100",
    },
  ]);
  await page.goto("/calendar");
}

test("shows multiple calendar sources at once", async ({ page, baseURL }) => {
  await openDemoCalendar(page, baseURL);

  const showSources = page.getByRole("button", { name: /^Show/ });
  await expect(showSources).toContainText("Deadlines +2");
  await showSources.click();
  await page.getByRole("option", { name: "Time away" }).click();

  await expect(showSources).toContainText("Deadlines +1");
  await expect(page.getByRole("option", { name: "Deadlines" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(
    page.getByRole("option", { name: "Important dates" }),
  ).toHaveAttribute("aria-selected", "true");
});

test("switches the one editor between a date and time away", async ({
  page,
  baseURL,
}) => {
  await openDemoCalendar(page, baseURL);

  await page
    .getByRole("button", { name: "Add to calendar", exact: true })
    .click();
  const editor = page.getByRole("dialog", { name: "Add to calendar" });
  await expect(
    editor.getByRole("button", { name: "Visibility" }),
  ).toBeVisible();

  await editor.getByRole("button", { name: /What are you adding\?/ }).click();
  await page.getByRole("option", { name: "Time away" }).click();

  await expect(
    editor.getByRole("button", { name: /Who will be away\?/ }),
  ).toBeVisible();
  await expect(editor.getByLabel("Title")).toHaveValue("Out of office");
  await expect(editor.getByRole("button", { name: "Visibility" })).toBeHidden();
});

test("shows explicit project milestones in the month grid", async ({
  page,
  baseURL,
}) => {
  const project = demoData.projects.find(
    (candidate) => candidate.id === "website-refresh",
  );
  if (!project?.due_date) throw new Error("Demo project needs a due date.");

  await openDemoCalendar(page, baseURL);
  let visibleMonth = new Date().toISOString().slice(0, 7);
  const dueMonth = project.due_date.slice(0, 7);
  const direction = dueMonth > visibleMonth ? 1 : -1;
  const monthButton = page.getByRole("button", {
    name: direction === 1 ? "Next month" : "Previous month",
  });
  while (visibleMonth !== dueMonth) {
    await monthButton.click();
    visibleMonth = addMonths(visibleMonth, direction);
  }

  const milestone = page
    .locator("[data-calendar-month-grid]")
    .locator('a[href="/projects/website-refresh"]', {
      hasText: "Project due",
    });
  await expect(milestone).toHaveCount(1);
  await expect(milestone).toContainText("Website Refresh");
});

test("picks an event date from the calendar, without closing the editor", async ({
  page,
  baseURL,
}) => {
  await openDemoCalendar(page, baseURL);
  await page
    .getByRole("button", { name: "Add to calendar", exact: true })
    .click();
  const editor = page.getByRole("dialog", { name: "Add to calendar" });
  const startDate = editor.getByLabel(/^Start date\*?$/);
  await startDate.fill("2026-08-31");

  await editor
    .getByRole("button", { name: "Start date: open calendar" })
    .click();
  await expect(
    editor.getByRole("button", { name: "Monday, August 31, 2026" }),
  ).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(startDate).toHaveValue("2026-09-01");

  await editor
    .getByRole("button", { name: "Start date: open calendar" })
    .click();
  await page.keyboard.press("Escape");
  await expect(startDate).toHaveValue("2026-09-01");
  await expect(startDate).toBeVisible();
});

test.describe("mobile calendar", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("uses the agenda presentation instead of the month grid", async ({
    page,
    baseURL,
  }) => {
    await openDemoCalendar(page, baseURL);

    await expect(page.locator("[data-calendar-month-grid]")).toBeHidden();
    await expect(page.locator("[data-calendar-mobile-agenda]")).toBeVisible();
  });
});
