import { expect } from "@playwright/test";
import { test } from "./test";

test("returning to the tab shows task changes made elsewhere", async ({
  page,
}) => {
  let title = "Before the other tab";
  await page.route("**/api/tasks?*", (route) =>
    route.fulfill({
      json: {
        tasks: [
          {
            id: "33333333-3333-4333-8333-333333333333",
            task_number: 7,
            title,
            description: null,
            status_id: "44444444-4444-4444-8444-444444444444",
            project_id: null,
            priority: "medium",
            due_date: null,
            due_time: null,
            reminder_at: null,
            category_tags: {},
            board_position: 1024,
            created_by: "11111111-1111-1111-1111-111111111111",
            created_at: new Date(0).toISOString(),
            updated_at: new Date(0).toISOString(),
            completed_at: null,
            archived_at: null,
          },
        ],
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
  await expect(page.getByText(title).first()).toBeVisible();

  title = "After the other tab";
  await page.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange")),
  );
  await expect(page.getByText(title).first()).toBeVisible();
  await expect(page.getByText("Before the other tab")).toHaveCount(0);
});
