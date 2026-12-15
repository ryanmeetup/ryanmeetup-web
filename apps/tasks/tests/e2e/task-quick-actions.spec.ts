import { expect } from "@playwright/test";
import { test } from "./test";
import {
  DEMO_PREVIEW_COOKIE,
  DEMO_PREVIEW_VALUE,
} from "../../lib/demo-preview";
import { taskEditPath, taskPath } from "../../lib/tasks/task-key";

test.beforeEach(async ({ page, baseURL }) => {
  await page.context().addCookies([
    {
      name: DEMO_PREVIEW_COOKIE,
      value: DEMO_PREVIEW_VALUE,
      url: baseURL ?? "http://127.0.0.1:3100",
    },
  ]);
  await page.goto("/board");
  await page.waitForLoadState("networkidle");
});

test("mobile cards open details while desktop cards keep their edit dialog", async ({
  page,
}, testInfo) => {
  const name = "Confirm launch venue";
  const href = taskPath({ task_number: 5 });
  const open = { name: `Open ${name}`, exact: true };
  const detailLink = page.getByRole("link", {
    name: `Go to ${name} details`,
    exact: true,
  });
  const card = page
    .getByRole("button", { name: `Actions for ${name}`, exact: true })
    .locator("../../..");

  for (const width of [390, 639, 640, 1024, 1280, 1536]) {
    await page.setViewportSize({ width, height: 900 });
    const mobile = width < 640;
    await expect(page.getByRole("link", open)).toHaveCount(mobile ? 1 : 0);
    await expect(page.getByRole("button", open)).toHaveCount(mobile ? 0 : 1);
    await expect(detailLink).toHaveCount(mobile ? 0 : 1);
    for (const dark of [false, true]) {
      await page.evaluate(
        (enabled) => document.documentElement.classList.toggle("dark", enabled),
        dark,
      );
      await card.screenshot({
        animations: "disabled",
        path: testInfo.outputPath(
          `task-card-${width}-${dark ? "dark" : "light"}.png`,
        ),
      });
    }
  }

  await page.getByRole("button", open).click();
  await expect(
    page.getByRole("dialog").getByRole("heading", { name: /^Edit Task/ }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/board$/);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("link", open).click();
  await expect(page).toHaveURL(href);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("the card menu edits directly and respects the form layout preference", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const name = "Confirm launch venue";
  for (const preference of ["auto", "page", "modal"]) {
    await page.evaluate((editorSurface) => {
      const key = "ryanmeetup.tasks.workspace.v2";
      const workspace = JSON.parse(localStorage.getItem(key)!);
      workspace.currentProfile.editor_surface = editorSurface;
      localStorage.setItem(key, JSON.stringify(workspace));
    }, preference);
    await page.reload();
    await page.waitForLoadState("networkidle");
    await page
      .getByRole("button", { name: `Actions for ${name}`, exact: true })
      .click();
    await expect(page).toHaveURL(/\/board$/);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    const edit = page.getByRole("menuitem", { name: "Edit task", exact: true });
    await expect(edit).toHaveCount(1);
    if (preference === "modal") await expect(edit).not.toHaveAttribute("href");
    else
      await expect(edit).toHaveAttribute(
        "href",
        taskEditPath({ task_number: 5 }),
      );
    await edit.click();
    if (preference === "modal") {
      await expect(
        page.getByRole("dialog").getByRole("heading", { name: /^Edit Task/ }),
      ).toBeVisible();
      await expect(page).toHaveURL(/\/board$/);
    } else {
      await expect(page).toHaveURL(taskEditPath({ task_number: 5 }));
      await expect(page.getByRole("dialog")).toHaveCount(0);
    }
    await expect(page.getByLabel(/Task title/)).toHaveValue(name);
    await page.goto("/board");
    await page.waitForLoadState("networkidle");
  }
});

test("card actions assign yourself, set priority, and copy a shareable task link", async ({
  page,
}, testInfo) => {
  const name = "Publish onboarding checklist";
  const actions = page.getByRole("button", {
    name: `Actions for ${name}`,
    exact: true,
  });
  const card = actions.locator("../../..");
  await actions.click();
  await page
    .getByRole("menuitem", { name: "Assign to me", exact: true })
    .click();
  await expect(
    card.getByRole("img", { name: "Taylor Brooks", exact: true }),
  ).toBeVisible();
  await actions.click();
  await expect(
    page.getByRole("menuitem", { name: "Assigned to you", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("menuitem", { name: "Set priority", exact: true })
    .click();
  const edit = page.getByRole("dialog");
  await edit.getByRole("button", { name: /^Priority/ }).click();
  await page.getByRole("option", { name: "Urgent", exact: true }).click();
  await edit.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(edit).toHaveCount(0);
  await expect(card.getByText("urgent", { exact: true })).toBeVisible();
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await actions.click();
  await page.getByRole("menuitem", { name: "Copy link", exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain(taskPath({ task_number: 3 }));
  for (const width of [390, 1024, 1280, 1536]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(
      (dark) => document.documentElement.classList.toggle("dark", dark),
      width !== 390,
    );
    await actions.click();
    const menu = page.getByRole("menu");
    await expect(menu).toBeVisible();
    await menu.screenshot({
      animations: "disabled",
      path: testInfo.outputPath(`actions-${width}.png`),
    });
    await page.screenshot({
      animations: "disabled",
      path: testInfo.outputPath(`board-actions-${width}.png`),
    });
    await page.keyboard.press("Escape");
  }
});

test("quick status changes and Undo preserve status reasons and the original column position", async ({
  page,
}) => {
  const name = "Confirm launch venue";
  const actions = page.getByRole("button", {
    name: `Actions for ${name}`,
    exact: true,
  });
  const column = (label: string) =>
    page
      .locator("[data-board-column]")
      .filter({ has: page.getByRole("heading", { name: label, exact: true }) });
  const position = () =>
    page.evaluate(
      () =>
        JSON.parse(
          localStorage.getItem("ryanmeetup.tasks.workspace.v2")!,
        ).tasks.find((task: { task_number: number }) => task.task_number === 5)
          .board_position,
    );
  const original = await position();
  await actions.click();
  await page
    .getByRole("menuitem", { name: "Change status", exact: true })
    .click();
  const edit = page.getByRole("dialog");
  await edit.getByRole("button", { name: /^Status/ }).click();
  await page.getByRole("option", { name: "Will Not Do", exact: true }).click();
  await edit.getByRole("button", { name: "Save changes", exact: true }).click();
  const reason = page.getByRole("dialog", {
    name: "Move to Will Not Do",
    exact: true,
  });
  await expect(
    reason.getByRole("button", { name: "Move task", exact: true }),
  ).toBeDisabled();
  await reason
    .getByLabel("Reason", { exact: false })
    .fill("The venue is unavailable.");
  await reason.getByRole("button", { name: "Move task", exact: true }).click();
  await expect(
    column("Will Not Do").getByRole("button", {
      name: `Open ${name}`,
      exact: true,
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(
    column("In Progress").getByRole("button", {
      name: `Open ${name}`,
      exact: true,
    }),
  ).toBeVisible();
  await expect.poll(position).toBe(original);
  expect(
    await page.evaluate(() =>
      JSON.parse(
        localStorage.getItem("ryanmeetup.tasks.workspace.v2")!,
      ).comments.some(
        (comment: { body: string }) =>
          comment.body === "The venue is unavailable.",
      ),
    ),
  ).toBe(true);
});

test("Undo refuses a task that changed after the move", async ({ page }) => {
  const actions = page.getByRole("button", {
    name: "Actions for Confirm launch venue",
    exact: true,
  });
  await actions.click();
  await page
    .getByRole("menuitem", { name: "Change status", exact: true })
    .click();
  const edit = page.getByRole("dialog");
  await edit.getByRole("button", { name: /^Status/ }).click();
  await page.getByRole("option", { name: "Todo", exact: true }).click();
  await edit.getByRole("button", { name: "Save changes", exact: true }).click();
  await actions.click();
  await page
    .getByRole("menuitem", { name: "Set priority", exact: true })
    .click();
  await edit.getByRole("button", { name: /^Priority/ }).click();
  await page.getByRole("option", { name: "Low", exact: true }).click();
  await edit.getByRole("button", { name: "Save changes", exact: true }).click();
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(
    page.getByText(
      "This task has changed since that move. Open it to move it again.",
      { exact: true },
    ),
  ).toBeVisible();
  const todo = page
    .locator("[data-board-column]")
    .filter({ has: page.getByRole("heading", { name: "Todo", exact: true }) });
  await expect(
    todo.getByRole("button", {
      name: "Open Confirm launch venue",
      exact: true,
    }),
  ).toBeVisible();
});

test("Undo asks for a reason when returning to a status that requires one", async ({
  page,
}) => {
  await page.evaluate(() => {
    const key = "ryanmeetup.tasks.workspace.v2";
    const workspace = JSON.parse(localStorage.getItem(key)!);
    const declined = workspace.statuses.find(
      (status: { name: string }) => status.name === "Will Not Do",
    );
    workspace.tasks.find(
      (task: { task_number: number }) => task.task_number === 5,
    ).status_id = declined.id;
    localStorage.setItem(key, JSON.stringify(workspace));
  });
  await page.reload();
  await page.waitForLoadState("networkidle");
  await page
    .getByRole("button", {
      name: "Actions for Confirm launch venue",
      exact: true,
    })
    .click();
  await page
    .getByRole("menuitem", { name: "Change status", exact: true })
    .click();
  const edit = page.getByRole("dialog");
  await edit.getByRole("button", { name: /^Status/ }).click();
  await page.getByRole("option", { name: "Todo", exact: true }).click();
  await edit.getByRole("button", { name: "Save changes", exact: true }).click();
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  const reason = page.getByRole("dialog", {
    name: "Move to Will Not Do",
    exact: true,
  });
  const confirm = reason.getByRole("button", {
    name: "Move task",
    exact: true,
  });
  await expect(confirm).toBeDisabled();
  await reason
    .getByLabel("Reason", { exact: false })
    .fill("Restoring the previous decision.");
  await confirm.click();
  await expect(reason).toHaveCount(0);
  const column = page.locator("[data-board-column]").filter({
    has: page.getByRole("heading", { name: "Will Not Do", exact: true }),
  });
  await expect(
    column.getByRole("button", {
      name: "Open Confirm launch venue",
      exact: true,
    }),
  ).toBeVisible();
});

test("Undo restores a task completed from its page on mobile", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(taskPath({ task_number: 5 }));
  await page.waitForLoadState("networkidle");
  const details = page
    .getByRole("heading", { name: "Task details", exact: true })
    .locator("..");
  await expect(details).toContainText("In Progress");
  await page
    .getByRole("button", { name: "Mark complete", exact: true })
    .click();
  await expect(details).toContainText("Done");
  const undo = page.getByRole("button", { name: "Undo", exact: true });
  await expect(undo).toBeVisible();
  await page.screenshot({
    animations: "disabled",
    path: testInfo.outputPath("undo-390.png"),
  });
  await undo.click();
  await expect(details).toContainText("In Progress");
  await expect(
    page.getByRole("button", { name: "Mark complete", exact: true }),
  ).toBeVisible();
});

test("task comments, replies, and edits keep their lists", async ({ page }) => {
  await page.goto(taskPath({ task_number: 5 }));
  await page.waitForLoadState("networkidle");
  const editor = (label: string | RegExp) =>
    page.locator('[contenteditable="true"]').and(page.getByLabel(label));
  const comment = (text: string) =>
    page.getByRole("article").filter({ hasText: text });
  const key = taskPath({ task_number: 1 }).split("/").pop()!;

  await editor("Comment").click();
  await page.keyboard.type("- Book the venue");
  await page.keyboard.press("Enter");
  await page.keyboard.type(`Blocked by ${key}`);
  await page.getByRole("button", { name: "Comment", exact: true }).click();
  await expect(
    comment("Book the venue").getByRole("link", { name: key }),
  ).toBeVisible();
  await expect(editor("Comment")).toHaveText("");

  await comment("Book the venue")
    .getByRole("button", { name: "Reply", exact: true })
    .click();
  // The reply is ready to type into.
  await expect(editor(/^Reply to/)).toBeFocused();
  await page.keyboard.type("- Deposit is paid");
  await comment("Book the venue")
    .getByRole("button", { name: "Reply", exact: true })
    .click();
  await expect(comment("Deposit is paid")).toBeVisible();

  await comment("Book the venue")
    .getByRole("button", { name: /^Edit comment/ })
    .click();
  await expect(editor("Edit comment").getByRole("listitem")).toHaveText([
    "Book the venue",
    `Blocked by ${key}`,
  ]);
  await editor("Edit comment").getByText(`Blocked by ${key}`).click();
  await page.keyboard.press("End");
  await page.keyboard.type(" until Friday");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(comment("until Friday")).toBeVisible();
});
