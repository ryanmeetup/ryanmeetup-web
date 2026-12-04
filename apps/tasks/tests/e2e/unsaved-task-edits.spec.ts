import { expect } from "@playwright/test";
import { test } from "./test";
import {
  DEMO_PREVIEW_COOKIE,
  DEMO_PREVIEW_VALUE,
} from "../../lib/demo-preview";
import { taskPath } from "../../lib/tasks/task-key";

test.beforeEach(async ({ page, baseURL }) => {
  await page.context().addCookies([
    {
      name: DEMO_PREVIEW_COOKIE,
      value: DEMO_PREVIEW_VALUE,
      url: baseURL ?? "http://127.0.0.1:3100",
    },
  ]);
});

test("edited tasks can keep, discard, or save changes before closing", async ({
  page,
}, testInfo) => {
  await page.goto("/board");
  await page
    .getByRole("button", { name: "Open Confirm launch venue", exact: true })
    .click();
  const title = page.getByRole("textbox", { name: /^Task title/ });
  const prompt = page.getByRole("dialog", {
    name: "Save your changes?",
    exact: true,
  });
  const editor = page.getByRole("dialog", { name: /^Edit Task/ });
  await title.fill("New venue plan");
  await editor.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(
    prompt.getByRole("heading", { name: "Save your changes?", exact: true }),
  ).toBeVisible();
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const dark of [true, false]) {
      await page.evaluate(
        (enabled) => document.documentElement.classList.toggle("dark", enabled),
        dark,
      );
      await page.screenshot({
        animations: "disabled",
        path: testInfo.outputPath(
          `unsaved-${width}-${dark ? "dark" : "light"}.png`,
        ),
      });
    }
  }
  await prompt.getByRole("button", { name: "Keep editing" }).click();
  await expect(title).toHaveValue("New venue plan");
  await page.keyboard.press("Escape");
  await prompt.getByRole("button", { name: "Discard changes" }).click();
  await expect(editor).toHaveCount(0);

  await page
    .getByRole("button", { name: "Open Confirm launch venue", exact: true })
    .click();
  await expect(title).toHaveValue("Confirm launch venue");
  await title.fill("Temporary title");
  await title.fill("Confirm launch venue");
  await editor.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(prompt).toHaveCount(0);
  await expect(editor).toHaveCount(0);

  await page
    .getByRole("button", { name: "Open Confirm launch venue", exact: true })
    .click();
  await title.fill("Saved venue plan");
  await editor
    .getByRole("button", { name: "Close dialog", exact: true })
    .click();
  await prompt
    .getByRole("button", { name: "Save changes", exact: true })
    .click();
  await expect(prompt).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Open Saved venue plan", exact: true }),
  ).toBeVisible();
});

test("page editors protect navigation and validate before saving", async ({
  page,
}) => {
  const path = `${taskPath({ task_number: 5 })}/edit`;
  await page.goto(path);
  const title = page.getByRole("textbox", { name: /^Task title/ });
  const prompt = page.getByRole("dialog", {
    name: "Save your changes?",
    exact: true,
  });
  await title.fill("Page edit");
  await page
    .getByRole("navigation", { name: "Breadcrumb" })
    .getByRole("link", { name: "Board", exact: true })
    .click();
  await expect(page).toHaveURL(new RegExp(`${path}$`));
  await expect(
    prompt.getByRole("heading", { name: "Save your changes?", exact: true }),
  ).toBeVisible();
  await prompt.getByRole("button", { name: "Keep editing" }).click();
  await title.fill("");
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await prompt
    .getByRole("button", { name: "Save changes", exact: true })
    .click();
  await expect(prompt).toHaveCount(0);
  await expect(title).toHaveValue("");
  await expect(page).toHaveURL(new RegExp(`${path}$`));
  await title.fill("Saved page edit");
  await page
    .getByRole("navigation", { name: "Breadcrumb" })
    .getByRole("link", { name: "Board", exact: true })
    .click();
  await prompt
    .getByRole("button", { name: "Save changes", exact: true })
    .click();
  await expect(page).toHaveURL(/\/board$/);
  await expect(
    page.getByRole("button", { name: "Open Saved page edit", exact: true }),
  ).toBeVisible();
});

test("reload warns while an existing task has unsaved edits", async ({
  page,
}) => {
  await page.goto(`${taskPath({ task_number: 5 })}/edit`);
  await page.getByRole("textbox", { name: /^Task title/ }).click();
  await page
    .getByRole("textbox", { name: /^Task title/ })
    .fill("Unsaved title");
  let warned = false;
  page.once("dialog", async (dialog) => {
    warned = dialog.type() === "beforeunload";
    await dialog.dismiss();
  });
  await page.evaluate(() => window.location.reload());
  await expect.poll(() => warned).toBe(true);
  await expect(page.getByRole("textbox", { name: /^Task title/ })).toHaveValue(
    "Unsaved title",
  );
});

test("browser back offers to keep edits before leaving the edit page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const path = taskPath({ task_number: 5 });
  await page.goto(path);
  await page.getByRole("link", { name: "Edit task", exact: true }).click();
  await page
    .getByRole("textbox", { name: /^Task title/ })
    .fill("Keep this edit");
  await page.evaluate(() => window.history.back());
  const prompt = page.getByRole("dialog", {
    name: "Save your changes?",
    exact: true,
  });
  await expect(
    prompt.getByRole("heading", { name: "Save your changes?", exact: true }),
  ).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${path}/edit$`));
  await prompt.getByRole("button", { name: "Keep editing" }).click();
  await expect(page.getByRole("textbox", { name: /^Task title/ })).toHaveValue(
    "Keep this edit",
  );
  await page.evaluate(() => window.history.back());
  await prompt.getByRole("button", { name: "Discard changes" }).click();
  await expect(page).toHaveURL(new RegExp(`${path}$`));
});
