import { expect, type Page } from "@playwright/test";
import { test } from "./test";
import {
  DEMO_PREVIEW_COOKIE,
  DEMO_PREVIEW_VALUE,
} from "../../lib/demo-preview";

const title = "Launch retro takeaways";

test.describe("note page", () => {
  test.beforeEach(async ({ page, baseURL }) => {
    await page.context().addCookies([
      {
        name: DEMO_PREVIEW_COOKIE,
        value: DEMO_PREVIEW_VALUE,
        url: baseURL ?? "http://127.0.0.1:3100",
      },
    ]);
    await page.goto("/notes/note-launch-retro");
    await page.waitForLoadState("networkidle");
  });

  const details = (page: Page) => page.getByRole("main");
  const openActions = async (page: Page) => {
    await details(page)
      .getByRole("button", { name: `More actions for “${title}”` })
      .click();
  };

  test("posts a list comment with the shortcut and edits it", async ({
    page,
  }) => {
    const editor = (label: string) =>
      details(page).locator(`[contenteditable="true"][aria-label="${label}"]`);

    await editor("Comment").click();
    await page.keyboard.type("- Book the venue");
    await page.keyboard.press("Enter");
    await page.keyboard.type("Invite every Ryan");
    await page.keyboard.press("ControlOrMeta+Enter");

    const comment = details(page)
      .getByRole("article")
      .filter({ hasText: "Invite every Ryan" });
    await expect(comment).toContainText("Book the venue");
    await expect(editor("Comment")).toHaveText("");

    await comment.getByRole("button", { name: "Add a reaction" }).click();
    await page.getByRole("menuitem", { name: "Celebrate" }).click();
    const reaction = comment.getByRole("button", { name: "Celebrate, 1" });
    await expect(reaction).toBeVisible();
    await reaction.click();
    await expect(reaction).toHaveCount(0);

    await comment.getByRole("button", { name: "Reply", exact: true }).click();
    await expect(
      details(page)
        .locator('[contenteditable="true"]')
        .and(page.getByLabel(/^Reply to/)),
    ).toBeFocused();
    await page.keyboard.type("Every one of them?");
    await page.keyboard.press("ControlOrMeta+Enter");
    await expect(
      details(page)
        .getByRole("article")
        .filter({ hasText: "Every one of them?" }),
    ).toBeVisible();

    await comment.getByRole("button", { name: /^Edit comment/ }).click();
    await expect(editor("Edit comment").getByRole("listitem")).toHaveText([
      "Book the venue",
      "Invite every Ryan",
    ]);
    await editor("Edit comment").click();
    await page.keyboard.press("ControlOrMeta+End");
    await page.keyboard.press("End");
    await page.keyboard.type(" by Friday");
    await details(page)
      .getByRole("button", { name: "Save", exact: true })
      .click();
    await expect(
      details(page).getByRole("article").filter({ hasText: "by Friday" }),
    ).toBeVisible();
  });

  test("edits, archives, restores, and confirms deletion from the detail view", async ({
    page,
  }) => {
    await openActions(page);
    await expect(page.getByRole("menuitem")).toHaveText([
      "Convert to task",
      "Convert to project",
      "Archive note",
      "Delete note",
    ]);
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Edit note", exact: true }).click();
    await expect(page.getByLabel("Note title")).toHaveValue(title);
    await expect(page).toHaveURL(/\/notes\/note-launch-retro\/edit$/);
    await page.getByRole("button", { name: "Cancel", exact: true }).click();

    await openActions(page);
    await page.getByRole("menuitem", { name: "Archive note" }).click();
    await expect(
      details(page).getByRole("button", { name: "Edit note", exact: true }),
    ).toHaveCount(0);
    await openActions(page);
    await expect(page.getByRole("menuitem")).toHaveText([
      "Restore note",
      "Delete note",
    ]);
    await page.getByRole("menuitem", { name: "Restore note" }).click();
    await expect(
      details(page).getByRole("button", { name: "Edit note", exact: true }),
    ).toBeVisible();

    await openActions(page);
    await page.getByRole("menuitem", { name: "Delete note" }).click();
    const confirmation = page.getByRole("dialog", {
      name: "Delete this note?",
    });
    await confirmation
      .getByRole("button", { name: "Cancel", exact: true })
      .click();
    await expect(
      details(page).getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    await openActions(page);
    await page.getByRole("menuitem", { name: "Delete note" }).click();
    await confirmation
      .getByRole("button", { name: "Delete note", exact: true })
      .click();
    await expect(page).toHaveURL(/\/notes$/);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("converts the open note into a project and updates its available actions", async ({
    page,
  }) => {
    await openActions(page);
    await page.getByRole("menuitem", { name: "Convert to project" }).click();
    const project = page.getByRole("dialog", {
      name: "New Project",
      exact: true,
    });
    await expect(project.getByLabel(/^Project name/)).toHaveValue(title);
    await project
      .getByRole("button", { name: "Create project", exact: true })
      .click();
    await expect(project).toHaveCount(0);
    await expect(
      details(page).getByRole("link", { name: title, exact: true }),
    ).toBeVisible();
    await openActions(page);
    await expect(page.getByRole("menuitem")).toHaveText([
      "Archive note",
      "Delete note",
    ]);
  });

  test("cancels task conversion without losing the note, then creates the task", async ({
    page,
  }) => {
    await openActions(page);
    await page.getByRole("menuitem", { name: "Convert to task" }).click();
    const task = page.getByRole("dialog", {
      name: "A new thing to do",
      exact: true,
    });
    await expect(task.getByLabel(/^Task title/)).toHaveValue(title);
    await task.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(task).toHaveCount(0);
    await expect(
      details(page).getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    await openActions(page);
    await page.getByRole("menuitem", { name: "Convert to task" }).click();
    await task
      .getByRole("button", { name: "Create task", exact: true })
      .click();
    await expect(page).toHaveURL(/\/task\/[^/]+$/);
    // The demo server only resolves seeded task detail pages. Check the
    // conversion result and destination independently of that limitation.
    await expect(
      page.getByText("Note converted to a task and deleted.", {
        exact: true,
      }),
    ).toBeVisible();
  });
});
