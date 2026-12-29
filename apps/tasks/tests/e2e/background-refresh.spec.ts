import { expect, type Page } from "@playwright/test";
import { test } from "./test";

const task = {
  id: "33333333-3333-4333-8333-333333333333",
  task_number: 7,
  title: "Before the other tab",
  description: "Original description",
  status_id: "44444444-4444-4444-8444-444444444444",
  project_id: null,
  priority: "medium",
  start_date: null,
  due_date: null,
  due_time: null,
  reminder_at: null,
  category_tags: {},
  board_position: 1024,
  created_by: "11111111-1111-1111-1111-111111111111",
  reported_by: "11111111-1111-1111-1111-111111111111",
  created_at: new Date(0).toISOString(),
  updated_at: new Date(0).toISOString(),
  completed_at: null,
  archived_at: null,
};

/** Signs in to a list holding one task, which `saved` can change server-side. */
async function openList(page: Page, saved: { task: typeof task }) {
  await page.route("**/api/tasks?*", (route) =>
    route.fulfill({
      json: {
        tasks: [saved.task],
        taskAssignees: [],
        taskCategories: [],
        taskLabels: [],
        page: { page: 1, pageSize: 25, totalCount: 1 },
      },
    }),
  );
  await page.goto("/login");
  await page.getByLabel("Username").fill("member@example.com");
  await page.getByLabel(/^Password/).fill("correct-horse-battery");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/board?view=list");
  await expect(page.getByText(task.title).first()).toBeVisible();
}

const returnToTab = (page: Page) =>
  page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));

test("returning to the tab shows task changes made elsewhere", async ({
  page,
}) => {
  const saved = { task };
  await openList(page, saved);

  saved.task = { ...task, title: "After the other tab" };
  await returnToTab(page);
  await expect(page.getByText("After the other tab").first()).toBeVisible();
  await expect(page.getByText(task.title)).toHaveCount(0);
});

test("an open editor blocks input while it catches up, then keeps unsaved edits", async ({
  page,
}) => {
  const saved = { task };
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/rest/v1/tasks?*id=eq.*", async (route) => {
    await held;
    await route.fulfill({
      json: [saved.task],
      headers: { "access-control-allow-origin": "*" },
    });
  });
  await openList(page, saved);
  await page.getByRole("button", { name: `Open ${task.title}` }).click();
  const editor = page.getByRole("dialog", { name: /^Edit Task/ });
  const title = editor.getByRole("textbox", { name: /^Task title/ });
  await title.fill("My unsaved title");

  saved.task = { ...task, description: "Changed in the other tab" };
  await returnToTab(page);
  await expect(editor.getByText(/^Checking for changes/)).toBeVisible();
  await page.keyboard.type("ignored");
  await page.keyboard.press("Escape");
  await expect(editor.getByText(/^Checking for changes/)).toBeVisible();

  release();
  await expect(editor.getByText(/^Checking for changes/)).toHaveCount(0);
  await expect(title).toHaveValue("My unsaved title");
  await expect(title).toBeFocused();
  await expect(
    editor.getByText("Changed in the other tab").first(),
  ).toBeVisible();
  await expect(
    editor.getByText(/changed while you were away.*Description/),
  ).toBeVisible();
});

test("an open editor warns instead of staying blocked when the check fails", async ({
  page,
}) => {
  await openList(page, { task });
  await page.route("**/rest/v1/tasks?*id=eq.*", (route) => route.abort());
  await page.getByRole("button", { name: `Open ${task.title}` }).click();
  const editor = page.getByRole("dialog", { name: /^Edit Task/ });
  await returnToTab(page);
  await expect(editor.getByRole("alert")).toBeVisible({ timeout: 15_000 });
  await editor
    .getByRole("textbox", { name: /^Task title/ })
    .fill("Still editable");
});
