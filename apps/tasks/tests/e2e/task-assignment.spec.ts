import { expect, type Page } from "@playwright/test";
import { test } from "./test";
import {
  DEMO_PREVIEW_COOKIE,
  DEMO_PREVIEW_VALUE,
} from "../../lib/demo-preview";
import { taskPath } from "../../lib/tasks/task-key";
import { demoData } from "../../lib/workspace/demo-data";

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

for (const width of [390, 1024, 1280, 1536]) {
  test(`keeps Project below Reported by beside a tall assignee list at ${width}px`, async ({
    page,
    baseURL,
  }, testInfo) => {
    await page.context().addCookies([
      {
        name: DEMO_PREVIEW_COOKIE,
        value: DEMO_PREVIEW_VALUE,
        url: baseURL ?? "http://127.0.0.1:3100",
      },
    ]);
    await page.setViewportSize({ width, height: 900 });
    const profiles = [
      ...demoData.profiles,
      ...Array.from({ length: 3 }, (_, index) => ({
        ...demoData.profiles[0],
        id: `extra-${index}`,
        full_name: `Extra assignee ${index + 1}`,
      })),
    ];
    await page.addInitScript(
      ({ data, theme }) => {
        localStorage.setItem(
          "ryanmeetup.tasks.workspace.v2",
          JSON.stringify(data),
        );
        localStorage.setItem("theme", theme);
      },
      {
        data: {
          ...demoData,
          profiles,
          taskAssignees: profiles.map((person) => ({
            task_id: "1",
            profile_id: person.id,
          })),
        },
        theme: width === 1024 || width === 1536 ? "dark" : "light",
      },
    );
    await page.goto(taskPath({ task_number: 5 }));
    const people = page
      .getByRole("list", { name: "Assignees", exact: true })
      .getByRole("listitem");
    await expect(people).toHaveCount(profiles.length);
    const reporter = await page
      .getByRole("term")
      .filter({ hasText: "Reported by" })
      .locator("..")
      .boundingBox();
    const project = await page
      .getByRole("term")
      .filter({ hasText: "Project" })
      .locator("..")
      .boundingBox();
    const lastAssignee = await people.last().boundingBox();
    expect(reporter).not.toBeNull();
    expect(project).not.toBeNull();
    expect(lastAssignee).not.toBeNull();
    expect(project!.x).toBe(reporter!.x);
    expect(project!.y - reporter!.y - reporter!.height).toBeCloseTo(16, 0);
    expect(project!.y).toBeLessThan(lastAssignee!.y);
    await page
      .getByRole("heading", { name: "Task details", exact: true })
      .locator("..")
      .screenshot({ path: testInfo.outputPath("task-details.png") });
  });
}

for (const viewport of [
  { width: 390, height: 844 },
  { width: 1536, height: 960 },
]) {
  for (const [taskNumber, others] of Object.entries(startingAssignees)) {
    const behavior =
      others.length === 0
        ? "offers self-assignment for an unassigned task"
        : "hides self-assignment when the task already has assignees";
    test(`${behavior} at ${viewport.width}px`, async ({ page, baseURL }) => {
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

      const assignToMe = page.getByRole("button", {
        name: "Assign to me",
        exact: true,
      });
      const expectedAssignees = others.length === 0 ? [ME] : others;
      if (others.length === 0) await assignToMe.click();
      await expect(assignToMe).toHaveCount(0);
      await expectAssignees(page, expectedAssignees);

      await page.reload();
      await expectAssignees(page, expectedAssignees);
      await expect(assignToMe).toHaveCount(0);
    });
  }
}
