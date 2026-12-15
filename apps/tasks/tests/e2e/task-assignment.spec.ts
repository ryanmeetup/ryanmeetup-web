import { expect, type Page } from "@playwright/test";
import { test } from "./test";
import {
  DEMO_PREVIEW_COOKIE,
  DEMO_PREVIEW_VALUE,
} from "../../lib/demo-preview";
import { taskPath } from "../../lib/tasks/task-key";

const ME = "Taylor Brooks";
const startingAssignees: Record<number, string[]> = {
  3: [],
  4: ["Jordan Lee", "Alex Morgan"],
};

async function expectAssignees(page: Page, names: string[]) {
  const people = page
    .getByRole("list", { name: "Assignees" })
    .getByRole("listitem");
  await expect(people).toHaveCount(names.length);
  for (const name of names) {
    await expect(people.filter({ hasText: name })).toHaveCount(1);
  }
}

for (const viewport of [
  { width: 390, height: 844 },
  { width: 1536, height: 960 },
]) {
  for (const [taskNumber, others] of Object.entries(startingAssignees)) {
    test(`assigns task ${taskNumber} to me at ${viewport.width}px without removing other assignees`, async ({
      page,
      baseURL,
    }) => {
      await page.context().addCookies([
        {
          name: DEMO_PREVIEW_COOKIE,
          value: DEMO_PREVIEW_VALUE,
          url: baseURL ?? "http://127.0.0.1:3100",
        },
      ]);
      await page.setViewportSize(viewport);
      await page.goto(taskPath({ task_number: Number(taskNumber) }));
      await page.waitForLoadState("networkidle");
      await expectAssignees(page, others);

      await page.getByRole("button", { name: "Assign to me" }).click();
      await expectAssignees(page, [...others, ME]);

      await page.reload();
      await expectAssignees(page, [...others, ME]);
    });
  }
}
