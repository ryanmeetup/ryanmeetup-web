import { expect } from "@playwright/test";
import { test } from "./test";
import { taskPath } from "../../lib/tasks/task-key";

test("older activity loads once and the section folds", async ({ page }) => {
  const activity = Array.from({ length: 6 }, (_, index) => ({
    id: `activity-${index}`,
    task_id: "55555555-5555-4555-8555-555555555555",
    actor_id: "11111111-1111-1111-1111-111111111111",
    action: `removed attachment “Poster ${index + 1}.png”`,
    details: {},
    created_at: new Date(Date.UTC(2026, 11, 28, 16, 20 - index)).toISOString(),
  }));
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/api/task-details?**", async (route) => {
    const older =
      new URL(route.request().url()).searchParams.get("activityPage") === "1";
    if (older) await held;
    await route.fulfill({
      json: {
        subtasks: [],
        comments: [],
        attachments: [],
        taskReferences: [],
        activity: older
          ? [
              {
                ...activity[0],
                id: "older",
                action: "created the task",
                created_at: "2026-12-01T12:00:00.000Z",
              },
            ]
          : activity,
        activityPage: {
          page: older ? 1 : 0,
          hasMore: !older,
          remaining: older ? 0 : 1,
        },
      },
    });
  });
  await page.goto("/login");
  await page.getByLabel("Username").fill("member@example.com");
  await page.getByLabel(/^Password/).fill("correct-horse-battery");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto(taskPath({ task_number: 700 }));

  const loadMore = page.getByRole("button", {
    name: "Load older activity",
    exact: true,
  });
  await expect(loadMore).toBeVisible();
  const toggle = page.getByRole("button", { name: /^Activity/ });
  await loadMore.click();
  const loading = page.getByRole("button", {
    name: /Loading older activity\.\.\./,
  });
  await expect(loading).toBeDisabled();
  await expect(
    page.getByText(activity[0].action, { exact: false }),
  ).toHaveCount(1);
  release();
  await expect(loading).toHaveCount(0);
  await expect(
    page.getByText("created the task", { exact: false }),
  ).toHaveCount(1);
  await expect(loadMore).toHaveCount(0);
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
});
