import { expect, type Page } from "@playwright/test";
import { test } from "./test";
import {
  DEMO_PREVIEW_COOKIE,
  DEMO_PREVIEW_VALUE,
} from "../../lib/demo-preview";
import { demoData } from "../../lib/workspace/demo-data";
import { taskPath } from "../../lib/tasks/task-key";

async function seedAttachments(
  page: Page,
  baseURL: string | undefined,
  count = 7,
) {
  await page.context().addCookies([
    {
      name: DEMO_PREVIEW_COOKIE,
      value: DEMO_PREVIEW_VALUE,
      url: baseURL ?? "http://127.0.0.1:3100",
    },
  ]);
  const attachments = Array.from({ length: count }, (_, index) => ({
    id: `preview-${index + 1}`,
    task_id: "1",
    name:
      index === 2 ? `${"Long-filename-".repeat(8)}.png` : `File ${index + 1}`,
    url: index === 6 ? "https://example.com/brief" : "https://example.com/file",
    file_path: index === 6 ? null : `task-1/file-${index + 1}`,
    mime_type: index === 6 ? null : index === 5 ? "text/plain" : "image/png",
    size_bytes: 100,
    created_by: "taylor",
    created_at: new Date().toISOString(),
  }));
  await page.addInitScript(
    (data) => {
      localStorage.setItem(
        "ryanmeetup.tasks.workspace.v2",
        JSON.stringify(data),
      );
    },
    { ...demoData, attachments },
  );
  await page.route("**/api/link-preview?**", (route) =>
    route.fulfill({ json: { imageUrl: null } }),
  );
  await page.route("**/api/attachment-files?**", (route) =>
    route.fulfill({
      contentType: "image/png",
      body: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
        "base64",
      ),
    }),
  );
  return attachments;
}

for (const width of [390, 1024, 1280, 1536]) {
  test(`browses every task attachment with buttons and arrow keys at ${width}px`, async ({
    page,
    baseURL,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(
      (theme) => localStorage.setItem("theme", theme),
      width === 1024 || width === 1536 ? "dark" : "light",
    );
    const attachments = await seedAttachments(page, baseURL);
    await page.goto(taskPath({ task_number: 5 }));
    await expect(
      page.getByRole("button", { name: "File 6", exact: true }),
    ).toHaveCount(0);
    await page
      .getByRole("button", {
        name: `Preview ${attachments[2].name}`,
        exact: true,
      })
      .click();
    const viewer = page.getByRole("dialog");
    const next = viewer.getByRole("button", {
      name: "Next attachment",
      exact: true,
    });
    const previous = viewer.getByRole("button", {
      name: "Previous attachment",
      exact: true,
    });
    await expect(viewer.getByText(/^Attachment \d of \d/)).toContainText(
      "3 of 7",
    );
    await expect(
      viewer.getByRole("img", { name: /^Preview of / }),
    ).toHaveJSProperty("naturalWidth", 1);
    await page.screenshot({
      path: testInfo.outputPath("attachment-preview.png"),
    });
    const bounds = await viewer
      .locator('[id^="headlessui-dialog-panel-"]')
      .boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.x).toBeGreaterThanOrEqual(0);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(900);

    await next.click();
    await expect(
      viewer.getByRole("heading", { name: "File 4", exact: true }),
    ).toBeVisible();
    await expect(next).toBeFocused();
    await next.press("ArrowRight");
    await expect(viewer.getByText(/^Attachment \d of \d/)).toContainText(
      "5 of 7",
    );
    await page.keyboard.press("ArrowRight");
    await expect(
      viewer.getByRole("heading", { name: "File 6", exact: true }),
    ).toBeVisible();
    await expect(viewer.getByRole("img", { name: /^Preview of / })).toHaveCount(
      0,
    );
    await expect(
      viewer.getByRole("link", { name: "Open original", exact: true }),
    ).toHaveAttribute("href", "/api/attachment-files?kind=task&id=preview-6");
    await next.click();
    await expect(viewer.getByText(/^Attachment \d of \d/)).toContainText(
      "7 of 7",
    );
    await expect(
      viewer.getByRole("link", { name: "Open original", exact: true }),
    ).toHaveAttribute("href", "https://example.com/brief");
    await next.click();
    await expect(viewer.getByText(/^Attachment \d of \d/)).toContainText(
      "1 of 7",
    );
    await previous.click();
    await expect(viewer.getByText(/^Attachment \d of \d/)).toContainText(
      "7 of 7",
    );
    await page.keyboard.press("ArrowLeft");
    await expect(viewer.getByText(/^Attachment \d of \d/)).toContainText(
      "6 of 7",
    );
    await page.keyboard.press("Escape");
    await expect(viewer).toHaveCount(0);
    await page.getByRole("button", { name: "File 1", exact: true }).click();
    await expect(viewer.getByText(/^Attachment \d of \d/)).toContainText(
      "1 of 7",
    );
    await viewer
      .getByRole("button", { name: "Close dialog", exact: true })
      .click();
    await expect(viewer).toHaveCount(0);
  });
}

test("opens a single attachment without navigation controls", async ({
  page,
  baseURL,
}) => {
  await seedAttachments(page, baseURL, 1);
  await page.goto(taskPath({ task_number: 5 }));
  await page
    .getByRole("button", { name: "Preview File 1", exact: true })
    .click();
  const viewer = page.getByRole("dialog");
  await expect(
    viewer.getByRole("img", { name: /^Preview of / }),
  ).toHaveJSProperty("naturalWidth", 1);
  await expect(viewer.getByRole("button", { name: /attachment/ })).toHaveCount(
    0,
  );
  await page.keyboard.press("ArrowRight");
  await expect(
    viewer.getByRole("heading", { name: "File 1", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(viewer).toHaveCount(0);
});

/** Swaps the 1px stub for a picture with real dimensions, and counts loads. */
async function serveLargeImages(page: Page) {
  const requested: string[] = [];
  await page.route("**/api/attachment-files?**", (route) => {
    requested.push(new URL(route.request().url()).searchParams.get("id")!);
    return route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1200"><rect width="1600" height="1200" fill="teal"/><circle cx="1200" cy="300" r="80" fill="white"/></svg>',
    });
  });
  return requested;
}

async function openPreview(page: Page, name: string) {
  await page.goto(taskPath({ task_number: 5 }));
  await page
    .getByRole("button", { name: `Preview ${name}`, exact: true })
    .click();
  const viewer = page.getByRole("dialog");
  const image = viewer.getByRole("img", { name: /^Preview of / });
  await expect(image).toHaveJSProperty("naturalWidth", 1600);
  const width = async () => (await image.boundingBox())!.width;
  return { viewer, image, width };
}

test("zooms and pans an image, then starts the next one unzoomed", async ({
  page,
  baseURL,
}, testInfo) => {
  await seedAttachments(page, baseURL);
  await serveLargeImages(page);
  const { viewer, image, width } = await openPreview(page, "File 1");
  const fitted = await width();
  const box = (await image.boundingBox())!;
  const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };

  // The empty space beside the picture does not zoom, by click or by pinch.
  await page.mouse.click(box.x + 10, center.y);
  await page.keyboard.down("Control");
  await page.mouse.wheel(0, -100);
  await page.keyboard.up("Control");
  await page.waitForTimeout(300);
  expect(await width()).toBeCloseTo(fitted, 0);

  await page.mouse.click(center.x, center.y);
  await expect.poll(width).toBeCloseTo(fitted * 2.5, 0);
  await page.screenshot({ path: testInfo.outputPath("zoomed.png") });

  const before = (await image.boundingBox())!;
  await page.mouse.move(center.x, center.y);
  await page.mouse.down();
  await page.mouse.move(center.x - 60, center.y - 40, { steps: 4 });
  await page.mouse.up();
  await expect
    .poll(async () => (await image.boundingBox())!.x)
    .toBeCloseTo(before.x - 60, 0);
  // A drag is not a click, so it leaves the zoom alone.
  expect(await width()).toBeCloseTo(before.width, 0);

  await page.keyboard.press("0");
  await expect.poll(width).toBeCloseTo(fitted, 0);
  await page.keyboard.press("+");
  await expect.poll(width).toBeGreaterThan(fitted);
  await page.keyboard.press("ArrowRight");
  await expect(viewer.getByText(/^Attachment \d of \d/)).toContainText(
    "2 of 7",
  );
  await expect.poll(width).toBeCloseTo(fitted, 0);
});

test("jumps to an attachment and has its neighbours ready", async ({
  page,
  baseURL,
}) => {
  await seedAttachments(page, baseURL);
  const requested = await serveLargeImages(page);
  const { viewer } = await openPreview(page, "File 1");
  await viewer
    .getByRole("button", { name: "Show File 4", exact: true })
    .click();
  await expect(viewer.getByText(/^Attachment \d of \d/)).toContainText(
    "4 of 7",
  );
  await expect.poll(() => requested).toContain("preview-5");

  // The next image was already loaded, so opening it needs no request.
  await page.waitForLoadState("networkidle");
  const loads = requested.filter((id) => id === "preview-5").length;
  await page.keyboard.press("ArrowRight");
  await expect(
    viewer.getByRole("img", { name: "Preview of File 5", exact: true }),
  ).toHaveJSProperty("complete", true);
  expect(requested.filter((id) => id === "preview-5")).toHaveLength(loads);
});

test("says so when an image cannot be loaded", async ({ page, baseURL }) => {
  await seedAttachments(page, baseURL, 1);
  await page.route("**/api/attachment-files?**", (route) =>
    route.fulfill({ status: 404 }),
  );
  await page.goto(taskPath({ task_number: 5 }));
  await page
    .getByRole("button", { name: "Preview File 1", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toContainText("could not be loaded");
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test("swipes between attachments and pinches to zoom", async ({
    page,
    baseURL,
  }) => {
    await seedAttachments(page, baseURL);
    await serveLargeImages(page);
    const { viewer, width } = await openPreview(page, "File 1");
    const fitted = await width();
    const touch = await page.context().newCDPSession(page);
    const send = (
      type: "touchStart" | "touchMove" | "touchEnd",
      points: [number, number][],
    ) =>
      touch.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: points.map(([x, y], id) => ({ x, y, id })),
      });

    await send("touchStart", [[300, 350]]);
    await send("touchMove", [[200, 352]]);
    await send("touchMove", [[120, 355]]);
    await send("touchEnd", []);
    await expect(viewer.getByText(/^Attachment \d of \d/)).toContainText(
      "2 of 7",
    );

    await send("touchStart", [
      [170, 350],
      [220, 350],
    ]);
    await send("touchMove", [
      [120, 350],
      [270, 350],
    ]);
    await send("touchEnd", []);
    await expect.poll(width).toBeGreaterThan(fitted * 1.5);
    await expect(viewer.getByText(/^Attachment \d of \d/)).toContainText(
      "2 of 7",
    );
  });
});

test("downloads a full-size image only when it is opened or next in line", async ({
  page,
  baseURL,
}) => {
  await seedAttachments(page, baseURL);
  const originals = new Set<string>();
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (
      url.pathname === "/api/attachment-files" &&
      url.searchParams.get("size") !== "thumb"
    )
      originals.add(url.searchParams.get("id")!);
  });
  await page.goto(taskPath({ task_number: 5 }));
  const preview = page.getByRole("button", {
    name: "Preview File 2",
    exact: true,
  });
  await expect(preview).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect([...originals]).toEqual([]);

  await preview.click();
  await expect
    .poll(() => [...originals].sort())
    .toEqual(["preview-1", "preview-2", "preview-3"]);
});
