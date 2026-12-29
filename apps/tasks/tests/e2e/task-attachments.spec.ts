import { expect, type Page } from "@playwright/test";
import { test } from "./test";
import {
  DEMO_PREVIEW_COOKIE,
  DEMO_PREVIEW_VALUE,
} from "../../lib/demo-preview";
import { taskPath } from "../../lib/tasks/task-key";

async function enterDemo(page: Page, baseURL: string | undefined) {
  await page.context().addCookies([
    {
      name: DEMO_PREVIEW_COOKIE,
      value: DEMO_PREVIEW_VALUE,
      url: baseURL ?? "http://127.0.0.1:3100",
    },
  ]);
}

async function addLink(page: Page, url: string, title: string) {
  await page
    .getByRole("textbox", { name: "Link title", exact: true })
    .fill(title);
  await page
    .getByRole("textbox", { name: "Attachment URL", exact: true })
    .fill(url);
  await page.getByRole("button", { name: "Add URL", exact: true }).click();
  await expect(
    page.getByRole("textbox", { name: "Attachment URL", exact: true }),
  ).toHaveValue("");
  await expect(
    page.getByRole("textbox", { name: "Link title", exact: true }),
  ).toHaveValue("");
}

const previewImage = "https://preview.example.test/card.png";
const missingImage = "https://preview.example.test/missing.png";

async function mockPreviews(page: Page) {
  await page.route("**/api/link-preview?**", (route) => {
    const url = new URL(route.request().url()).searchParams.get("url");
    return route.fulfill({
      json: {
        imageUrl: url?.endsWith("/broken")
          ? missingImage
          : url?.endsWith("/plain")
            ? null
            : previewImage,
      },
    });
  });
  await page.route(previewImage, (route) =>
    route.fulfill({
      contentType: "image/png",
      body: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
        "base64",
      ),
    }),
  );
  await page.route(missingImage, (route) =>
    route.fulfill({ status: 404, body: "" }),
  );
}

for (const width of [390, 1280]) {
  test(`adds task links once and removes only the chosen attachment at ${width}px`, async ({
    page,
    baseURL,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.context().addCookies([
      {
        name: DEMO_PREVIEW_COOKIE,
        value: DEMO_PREVIEW_VALUE,
        url: baseURL ?? "http://127.0.0.1:3100",
      },
    ]);
    await page.goto(taskPath({ task_number: 5 }));
    const url = page.getByRole("textbox", { name: "Attachment URL" });

    await url.fill("example.com/brief");
    await page.getByRole("button", { name: "Add URL", exact: true }).click();
    await expect(url).toHaveValue("");
    await expect(
      page.getByRole("link", { name: "Open brief in a new tab" }),
    ).toHaveCount(1);
    await expect(
      page.getByRole("link", { name: "Open brief in a new tab" }),
    ).toHaveAttribute("href", "https://example.com/brief");

    await url.fill("https://example.com/notes");
    await url.press("Enter");
    await expect(url).toHaveValue("");
    await expect(
      page.getByRole("link", { name: "Open notes in a new tab" }),
    ).toHaveCount(1);
    await expect(
      page.getByRole("link", { name: "Open brief in a new tab" }),
    ).toHaveCount(1);

    await page
      .getByRole("button", { name: "Remove “brief”", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Remove attachment", exact: true })
      .click();
    await expect(
      page.getByRole("link", { name: "Open brief in a new tab" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Open notes in a new tab" }),
    ).toHaveCount(1);

    await page.reload();
    await expect(
      page.getByRole("link", { name: "Open brief in a new tab" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Open notes in a new tab" }),
    ).toHaveCount(1);
  });
}

for (const width of [390, 1024, 1280, 1536]) {
  test(`keeps a chosen link title and shows preview images that load at ${width}px`, async ({
    page,
    baseURL,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(
      (theme) => localStorage.setItem("theme", theme),
      width === 1024 || width === 1536 ? "dark" : "light",
    );
    await enterDemo(page, baseURL);
    await mockPreviews(page);
    await page.goto(taskPath({ task_number: 5 }));

    await addLink(page, "example.com/123", "Launch plan");
    await expect(
      page.getByRole("link", {
        name: "Open Launch plan in a new tab",
        exact: true,
      }),
    ).toHaveAttribute("href", "https://example.com/123");
    const image = page.locator(`img[src="${previewImage}"]`);
    await expect(image).toBeVisible();
    await expect(image).toHaveJSProperty("naturalWidth", 1);

    const imageFailed = page.waitForResponse(missingImage);
    await addLink(page, "example.com/broken", "Broken preview");
    await imageFailed;
    // A preview image that fails to load is dropped, not shown broken.
    await expect(
      page.getByText("Broken preview", { exact: true }),
    ).toBeVisible();
    await expect(page.locator(`img[src="${missingImage}"]`)).toBeHidden();

    const plainPreview = page.waitForResponse(
      (response) =>
        response.url().includes("/api/link-preview?") &&
        response.url().includes("plain"),
    );
    await addLink(page, "example.com/plain", "Plain page");
    await plainPreview;
    await expect(page.getByText("Plain page", { exact: true })).toBeVisible();

    await page.reload();
    await expect(
      page.getByRole("link", {
        name: "Open Launch plan in a new tab",
        exact: true,
      }),
    ).toHaveCount(1);
    await expect(page.locator(`img[src="${previewImage}"]`)).toBeVisible();
  });
}

test("keeps a chosen attachment title when creating a task", async ({
  page,
  baseURL,
}) => {
  await enterDemo(page, baseURL);
  await mockPreviews(page);
  await page.goto("/task/new");
  await page.waitForLoadState("networkidle");
  const taskTitle = "A task with a titled reference";
  await page.getByLabel("Task title").fill(taskTitle);
  const category = page.getByRole("checkbox", {
    name: "Operations",
    exact: true,
  });
  // The chip draws its own state over a visually hidden checkbox.
  await category.check({ force: true });
  await expect(category).toBeChecked();
  await page.getByRole("button", { name: /Task details/ }).click();
  await page.getByLabel("Add files to the new task").setInputFiles({
    name: "IMG_0123.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("brief"),
  });
  const naming = page.getByRole("dialog", {
    name: "Name attachment",
    exact: true,
  });
  await naming.getByLabel("Attachment title").fill("Venue entrance");
  await naming.getByLabel("Attachment title").press("Enter");
  await expect(naming.getByRole("textbox")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Create task", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Venue entrance", { exact: true })).toBeVisible();
  await addLink(page, "example.com/456", "Reference docs");
  await expect(page.getByText("Reference docs", { exact: true })).toBeVisible();
  await expect(page.locator(`img[src="${previewImage}"]`)).toBeVisible();
  await page.getByRole("button", { name: "Create task", exact: true }).click();

  const savedAttachment = () =>
    page.evaluate((title) => {
      const raw = localStorage.getItem("ryanmeetup.tasks.workspace.v2");
      const data = raw
        ? (JSON.parse(raw) as {
            tasks: { id: string; title: string }[];
            attachments: { task_id: string; name: string; url: string }[];
          })
        : null;
      const taskId = data?.tasks.find((task) => task.title === title)?.id;
      return (
        data?.attachments.find(
          (attachment) =>
            attachment.task_id === taskId &&
            attachment.url === "https://example.com/456",
        ) ?? null
      );
    }, taskTitle);
  await expect
    .poll(savedAttachment)
    .toMatchObject({ name: "Reference docs", url: "https://example.com/456" });

  // A task made in the demo exists only in this browser; its page still opens.
  await page.goto("/board");
  await page
    .getByRole("link", { name: `Go to ${taskTitle} details`, exact: true })
    .click();
  await expect(page.getByRole("heading", { name: taskTitle })).toBeVisible();
  await expect(
    page.getByRole("link", {
      name: "Open Reference docs in a new tab",
      exact: true,
    }),
  ).toHaveAttribute("href", "https://example.com/456");
  await expect(page.getByText("Venue entrance", { exact: true })).toBeVisible();
});

for (const width of [390, 1024, 1280, 1536]) {
  test(`names each uploaded file before attaching at ${width}px`, async ({
    page,
    baseURL,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(
      (theme) => localStorage.setItem("theme", theme),
      width === 1024 || width === 1536 ? "dark" : "light",
    );
    await enterDemo(page, baseURL);
    await page.goto(taskPath({ task_number: 5 }));
    const picker = page.getByLabel("Upload task attachments", { exact: true });
    await picker.setInputFiles([
      {
        name: "IMG_0123.txt",
        mimeType: "text/plain",
        buffer: Buffer.from("Entrance"),
      },
      {
        name: "IMG_0456.txt",
        mimeType: "text/plain",
        buffer: Buffer.from("Map"),
      },
    ]);
    const naming = page.getByRole("dialog", {
      name: "Name attachments",
      exact: true,
    });
    await expect(
      naming.getByRole("heading", { name: "Name attachments", exact: true }),
    ).toBeVisible();
    await expect(naming.getByLabel("Attachment 1 title")).toHaveValue(
      "IMG_0123.txt",
    );
    await naming.getByLabel("Attachment 1 title").fill("   ");
    await expect(
      naming.getByRole("button", { name: "Attach files", exact: true }),
    ).toBeDisabled();
    await naming.getByLabel("Attachment 1 title").fill("Venue entrance");
    await naming.getByLabel("Attachment 2 title").fill("Seating plan");
    await page.screenshot({
      path: testInfo.outputPath("attachment-names.png"),
    });
    await naming
      .getByRole("button", { name: "Attach files", exact: true })
      .click();
    await expect(naming.getByRole("textbox")).toHaveCount(0);
    await expect(
      page.getByText("Venue entrance", { exact: true }),
    ).toBeVisible();
    await expect(page.getByText("Seating plan", { exact: true })).toBeVisible();
    await page.reload();
    await expect(
      page.getByText("Venue entrance", { exact: true }),
    ).toBeVisible();
    await expect(page.getByText("Seating plan", { exact: true })).toBeVisible();

    await picker.setInputFiles({
      name: "cancel.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("Cancel"),
    });
    const single = page.getByRole("dialog", {
      name: "Name attachment",
      exact: true,
    });
    await single.getByLabel("Attachment title").fill("Cancelled file");
    await single.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(page.getByText("Cancelled file", { exact: true })).toHaveCount(
      0,
    );
  });
}

test("names pasted and dropped task files before attaching", async ({
  page,
  baseURL,
}) => {
  await enterDemo(page, baseURL);
  await page.goto(taskPath({ task_number: 5 }));
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => {
    const clipboardData = new DataTransfer();
    clipboardData.items.add(
      new File(["Pasted photo"], "image.txt", { type: "text/plain" }),
    );
    document.dispatchEvent(
      new ClipboardEvent("paste", {
        clipboardData,
        bubbles: true,
        cancelable: true,
      }),
    );
  });
  const naming = page.getByRole("dialog", {
    name: "Name attachment",
    exact: true,
  });
  await naming.getByLabel("Attachment title").fill("Whiteboard notes");
  await naming
    .getByRole("button", { name: "Attach file", exact: true })
    .click();
  await expect(
    page.getByText("Whiteboard notes", { exact: true }),
  ).toBeVisible();

  const transfer = await page.evaluateHandle(() => {
    const data = new DataTransfer();
    data.items.add(
      new File(["Dropped file"], "dropped.txt", { type: "text/plain" }),
    );
    return data;
  });
  await page
    .getByRole("button", { name: "Add files", exact: true })
    .dispatchEvent("drop", { dataTransfer: transfer });
  await naming.getByLabel("Attachment title").fill("Reference photo");
  await naming
    .getByRole("button", { name: "Attach file", exact: true })
    .click();
  await expect(
    page.getByText("Reference photo", { exact: true }),
  ).toBeVisible();
});

for (const kind of ["project", "category"] as const) {
  test(`names files in a new ${kind} without submitting its form`, async ({
    page,
    baseURL,
  }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await enterDemo(page, baseURL);
    await page.goto(kind === "project" ? "/projects/new" : "/categories/new");
    await page
      .getByLabel(kind === "project" ? "Project name" : "Category name")
      .fill("Launch planning");
    await page.getByLabel("Description").fill("Plan the venue and references.");
    await page
      .getByRole("button", { name: /Supporting details.*Show/ })
      .click();
    await page.getByLabel(`Upload ${kind} attachments`).setInputFiles({
      name: "IMG_0123.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("brief"),
    });
    const naming = page.getByRole("dialog", {
      name: "Name attachment",
      exact: true,
    });
    await naming.getByLabel("Attachment title").fill("Venue entrance");
    await naming.getByLabel("Attachment title").press("Enter");
    await expect(naming.getByRole("textbox")).toHaveCount(0);
    await expect(
      page.getByText("Venue entrance", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: `Create ${kind}`, exact: true }),
    ).toBeVisible();
  });
}
