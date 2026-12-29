import { expect, type Page } from "@playwright/test";
import { test } from "./test";
import {
  DEMO_PREVIEW_COOKIE,
  DEMO_PREVIEW_VALUE,
} from "../../lib/demo-preview";
import { demoData } from "../../lib/workspace/demo-data";
import { taskPath } from "../../lib/tasks/task-key";

async function openTask(page: Page, baseURL: string | undefined) {
  await page.context().addCookies([
    {
      name: DEMO_PREVIEW_COOKIE,
      value: DEMO_PREVIEW_VALUE,
      url: baseURL ?? "http://127.0.0.1:3100",
    },
  ]);
  const attachments = [1, 2, 3].map((number) => ({
    id: `photo-${number}`,
    task_id: "1",
    name: `Photo ${number}`,
    url: "https://example.com/photo",
    file_path: `task-1/photo-${number}`,
    mime_type: "image/svg+xml",
    size_bytes: 100,
    created_by: "taylor",
    created_at: new Date().toISOString(),
  }));
  await page.addInitScript(
    (data) => {
      const key = "ryanmeetup.tasks.workspace.v2";
      if (!localStorage.getItem(key))
        localStorage.setItem(key, JSON.stringify(data));
    },
    { ...demoData, attachments },
  );
  await page.route("**/api/attachment-files?**", (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1200"><rect width="1600" height="1200" fill="teal"/></svg>',
    }),
  );
  await page.goto(taskPath({ task_number: 5 }));
  await page.waitForLoadState("networkidle");
}

const viewerOf = (page: Page) =>
  page.getByRole("dialog").filter({ hasText: /Attachment \d of \d/ });
const comments = (page: Page, name: string) =>
  page.getByRole("region", { name: `Comments on ${name}`, exact: true });
const editor = (page: Page, name: string) =>
  comments(page, name).locator('[contenteditable="true"]').first();

async function openComments(page: Page, name: string) {
  await page
    .getByRole("button", { name: `Preview ${name}`, exact: true })
    .click();
  await viewerOf(page)
    .getByRole("button", { name: /^Comments/ })
    .click();
}

async function comment(page: Page, name: string, text: string) {
  await editor(page, name).click();
  await page.keyboard.type(text);
  await comments(page, name)
    .getByRole("button", { name: "Comment", exact: true })
    .click();
  await expect(comments(page, name).getByText(text)).toBeVisible();
}

for (const width of [390, 768, 1280]) {
  test(`comments on one attachment and finds it again from the task at ${width}px`, async ({
    page,
    baseURL,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 844 });
    await openTask(page, baseURL);
    await openComments(page, "Photo 2");
    await comment(page, "Photo 2", "Crop this tighter");
    await comments(page, "Photo 2")
      .getByRole("button", { name: "Reply", exact: true })
      .click();
    await expect(
      comments(page, "Photo 2")
        .getByLabel(/^Reply to/)
        .last(),
    ).toBeFocused();
    await page.keyboard.type("Will do");
    await comments(page, "Photo 2")
      .getByRole("button", { name: "Reply", exact: true })
      .click();
    await expect(comments(page, "Photo 2").getByText("Will do")).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath("comments.png") });
    const bounds = (await comments(page, "Photo 2").boundingBox())!;
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);

    // Another attachment has its own conversation, and the panel stays open.
    await viewerOf(page)
      .getByRole("button", { name: "Next attachment", exact: true })
      .click();
    await expect(comments(page, "Photo 3")).toBeVisible();
    await expect(
      comments(page, "Photo 3").getByText("Crop this tighter"),
    ).toHaveCount(0);
    await viewerOf(page)
      .getByRole("button", { name: "Close dialog", exact: true })
      .click();

    // The same comment is in the task's thread, and leads back to the photo.
    const thread = page
      .getByRole("article")
      .filter({ hasText: "Crop this tighter" });
    await expect(thread).toBeVisible();
    await page.screenshot({
      path: testInfo.outputPath("task-thread.png"),
      fullPage: true,
    });
    await thread
      .getByRole("button", { name: "Open Photo 2 with its comments" })
      .click();
    await expect(
      comments(page, "Photo 2").getByText("Crop this tighter"),
    ).toBeVisible();
  });
}

test("keeps unposted text with the attachment it was written about", async ({
  page,
  baseURL,
}) => {
  await openTask(page, baseURL);
  await openComments(page, "Photo 1");
  await editor(page, "Photo 1").click();
  await page.keyboard.type("Half a thought");
  await viewerOf(page)
    .getByRole("button", { name: "Show Photo 2", exact: true })
    .click();
  await expect(editor(page, "Photo 2")).toHaveText("");
  // Arrow keys belong to the text while someone is typing.
  await editor(page, "Photo 2").click();
  await page.keyboard.press("ArrowRight");
  await expect(comments(page, "Photo 2")).toBeVisible();
  await viewerOf(page)
    .getByRole("button", { name: "Show Photo 1", exact: true })
    .click();
  await expect(editor(page, "Photo 1")).toHaveText("Half a thought");
});

test("deletes a comment without closing the preview, and outlives its attachment", async ({
  page,
  baseURL,
}) => {
  await openTask(page, baseURL);
  await openComments(page, "Photo 1");
  await comment(page, "Photo 1", "Delete me");
  await comments(page, "Photo 1")
    .getByRole("button", { name: /^Delete comment/ })
    .click();
  await page
    .getByRole("button", { name: "Delete comment", exact: true })
    .click();
  await expect(comments(page, "Photo 1").getByText("Delete me")).toHaveCount(0);
  await expect(comments(page, "Photo 1")).toBeVisible();

  await comment(page, "Photo 1", "Keep me");
  await viewerOf(page)
    .getByRole("button", { name: "Close dialog", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Remove “Photo 1”", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Remove attachment", exact: true })
    .click();
  const kept = page.getByRole("article").filter({ hasText: "Keep me" });
  await expect(kept).toBeVisible();
  await expect(
    kept.getByRole("button", { name: /with its comments$/ }),
  ).toHaveCount(0);
});
