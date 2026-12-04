import { readFile } from "node:fs/promises";
import {
  expect,
  type APIRequestContext,
  type Page,
  type Locator,
} from "@playwright/test";
import { test } from "./test";
import { expectNoSelection, showSelectionActions } from "./selection-actions";

async function downloadedCsv(page: Page, link: Locator) {
  const pending = page.waitForEvent("download");
  await link.click();
  const download = await pending;
  return readFile((await download.path())!, "utf8");
}

test.beforeEach(async ({ page }, testInfo) => {
  await page.addInitScript(
    (theme: string) => localStorage.setItem("theme", theme),
    testInfo.project.name === "chromium-mobile" ? "light" : "dark",
  );
});

const fixtureOrigin = `http://127.0.0.1:${process.env.PLAYWRIGHT_RYD_SUPABASE_PORT ?? 54339}`;
const csv =
  "OrderId,BillFirstName,BillLastName,BillEmail,OrderTotal\r\n801,Ryan,Fixture,ryan.fixture@example.test,36\r\n";
const state = async (request: APIRequestContext) =>
  (await request.get(`${fixtureOrigin}/__ryd/state`)).json();
async function reset(
  request: APIRequestContext,
  options: {
    enabled?: boolean;
    role?: string;
    ambiguousForm?: boolean;
    legacyBatch?: boolean;
    legalName?: string;
    evidenceFiles?: string[];
    uploadReminder?: boolean;
  } = {},
) {
  expect(
    (
      await request.post(`${fixtureOrigin}/__ryd/reset`, { data: options })
    ).ok(),
  ).toBeTruthy();
}
async function expectMissingPage(page: Page, path: string) {
  await page.goto(path);
  // Next may stream the not-found boundary after a 200 response has begun.
  await expect(
    page.getByRole("heading", { name: /Wrong turn\.\s*Work awaits\./ }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");
}
/**
 * Imports never carry a decision, so a test verifies the way a reviewer does,
 * approving a complete card.
 */
const approvedCard = {
  firstName: "Ryan",
  lastName: "Fixture",
  location: "Brooklyn, NY",
  ryanSince: "1999",
};

async function openReviewBatch(page: Page, request: APIRequestContext) {
  await reset(request);
  await signIn(page);
  await page.goto("/ryd");
  await page
    .getByRole("button", { name: "Upload orders", exact: true })
    .click();
  const upload = page.getByRole("dialog", {
    name: "Upload orders",
    exact: true,
  });
  await upload.getByLabel("Order CSV", { exact: false }).setInputFiles({
    name: "review-batch.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      "OrderId,BillFirstName,BillLastName,BillEmail,OrderTotal\r\n901,Ryan,Batch Alpha,alpha@example.test,36\r\n902,Ryan,Batch Bravo,bravo@example.test,36\r\n903,Ryan,Outside,outside@example.test,36\r\n",
    ),
  });
  await upload.getByRole("button", { name: "Upload", exact: true }).click();
  await expect(upload).toHaveCount(0);
  await page.goto("/ryd?search=Batch&sort=name");
  await expect(
    page.getByRole("button", { name: "Review Ryan Outside", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Review Ryan Batch Alpha", exact: true })
    .click();
  const review = page.getByRole("dialog");
  await review.getByLabel("Location", { exact: false }).fill("Brooklyn, NY");
  await review.getByLabel("Ryan since", { exact: false }).fill("1999");
  return review;
}

test("a filtered link arrives already filtered", async ({ page, request }) => {
  await openReviewBatch(page, request);
  // Without scripts, only the server's own HTML is on screen.
  await page.route("**/_next/static/**/*.js*", (route) => route.abort());
  await page.goto("/ryd?search=Batch", { waitUntil: "commit" });
  await expect(
    page.getByRole("button", { name: "Review Ryan Batch Alpha", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Review Ryan Outside", exact: true }),
  ).toHaveCount(0);
});

test("Verify and next follows filtered results and keeps the same order open after a failed save", async ({
  page,
  request,
}, testInfo) => {
  const review = await openReviewBatch(page, request);
  let fail = true;
  await page.route("**/api/ryd/orders/901", async (route) => {
    if (route.request().method() === "PATCH" && fail) {
      fail = false;
      await route.fulfill({
        status: 500,
        json: { error: "Try this verification again." },
      });
    } else await route.continue();
  });
  await review
    .getByRole("button", { name: "Verify and next", exact: true })
    .click();
  await expect(
    page.getByText("Try this verification again.", { exact: true }),
  ).toBeVisible();
  await expect(review.getByLabel("Location", { exact: false })).toHaveValue(
    "Brooklyn, NY",
  );
  await expect(page).toHaveURL(/order=901/);
  await page
    .getByRole("button", { name: "Dismiss notification", exact: true })
    .click();
  await expect(
    page.getByText("Try this verification again.", { exact: true }),
  ).toHaveCount(0);
  await review
    .getByRole("button", { name: "Verify and next", exact: true })
    .click();
  await expect(
    review.getByRole("heading", { name: /Ryan Batch Bravo/ }),
  ).toBeVisible();
  await expect(review.getByLabel("Location", { exact: false })).toHaveValue("");
  await expect(
    page.getByText("Ryan Batch Alpha is verified.", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Dismiss notification", exact: true })
    .click();
  await review.getByLabel("Location", { exact: false }).fill("San Diego, CA");
  await review.getByLabel("Ryan since", { exact: false }).fill("2001");
  await expect(
    review.getByRole("button", { name: "Verify and finish", exact: true }),
  ).toBeEnabled();
  await page.screenshot({
    animations: "disabled",
    path: testInfo.outputPath("verify-and-finish.png"),
  });
  await review
    .getByRole("button", { name: "Verify and finish", exact: true })
    .click();
  await expect(review).toHaveCount(0);
  const queue = await (await page.request.get("/api/ryd")).json();
  expect(
    queue.orders.find((order: { orderId: string }) => order.orderId === "903")
      .status,
  ).toBe("pending");
  expect(
    queue.orders.filter(
      (order: { status: string }) => order.status === "verified",
    ),
  ).toHaveLength(2);
});

test("Verify and next rechecks the queue before opening the next order", async ({
  page,
  request,
}) => {
  const review = await openReviewBatch(page, request);
  await verifyOrders(page, ["902"]);
  await review
    .getByRole("button", { name: "Verify and next", exact: true })
    .click();
  await expect(review).toHaveCount(0);
  await expect(page).not.toHaveURL(/order=/);
});
async function verifyOrders(page: Page, orderIds: string[]) {
  for (const orderId of orderIds)
    expect(
      (
        await page.request.patch(`/api/ryd/orders/${orderId}`, {
          data: { status: "verified", card: approvedCard },
        })
      ).ok(),
    ).toBeTruthy();
}
async function signIn(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Username").fill("member@example.com");
  await page
    .getByPlaceholder("Enter your password", { exact: true })
    .fill("synthetic-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.locator("[data-workspace-shell]")).toBeVisible();
}

test("keeps uploads available without an upload-day callout", async ({
  page,
  request,
}) => {
  await reset(request, { uploadReminder: true });
  await signIn(page);
  await page.goto("/ryd");
  const reminder = page
    .getByRole("status")
    .filter({ hasText: "It's upload day." });
  await expect(reminder).toHaveCount(0);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "RY-D Verification", exact: false }),
  ).toBeVisible();
  await expect(reminder).toHaveCount(0);

  await page
    .getByRole("button", { name: "Upload orders", exact: true })
    .click();
  await expect(
    page
      .getByRole("dialog", { name: "Upload orders", exact: true })
      .getByRole("heading", { name: "Upload orders", exact: true }),
  ).toBeVisible();
});

test("keeps order reviews bounded with collapsible, independently scrolling details", async ({
  page,
  request,
}, testInfo) => {
  await reset(request);
  await signIn(page);
  await page.goto("/ryd");
  await page
    .getByRole("button", { name: "Upload orders", exact: true })
    .click();
  const upload = page.getByRole("dialog", {
    name: "Upload orders",
    exact: true,
  });
  await upload.getByLabel("Order CSV", { exact: false }).setInputFiles({
    name: "synthetic-ryd.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csv),
  });
  await upload.getByRole("button", { name: "Upload", exact: true }).click();
  await expect(upload).toHaveCount(0);
  await page
    .getByRole("button", { name: "Review Ryan Fixture", exact: true })
    .click();

  const review = page.getByRole("dialog");
  const sidebar = review.getByRole("region", {
    name: "Order details",
    exact: true,
  });
  const orderToggle = sidebar.getByRole("button", {
    name: "Order",
    exact: true,
  });
  const cardToggle = sidebar.getByRole("button", { name: "Card", exact: true });
  const notesToggle = sidebar.getByRole("button", {
    name: "Notes",
    exact: true,
  });
  const verify = review.getByRole("button", { name: "Verify", exact: true });
  await expect(orderToggle).toHaveAttribute("aria-expanded", "true");
  await expect(cardToggle).toHaveAttribute("aria-expanded", "true");
  await expect(notesToggle).toHaveAttribute("aria-expanded", "false");

  const widths =
    testInfo.project.name === "chromium-mobile"
      ? [390]
      : [640, 768, 1024, 1280, 1536];
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await expect(
      review.getByRole("button", { name: "Close dialog", exact: true }),
    ).toBeInViewport();
    for (const name of ["Cancel order", "Verify", "Save card"])
      await expect(
        review.getByRole("button", { name, exact: true }),
      ).toBeInViewport({ ratio: 1 });
    if (width >= 1024) {
      await expect
        .poll(() =>
          sidebar.evaluate(
            (element) => element.scrollHeight > element.clientHeight,
          ),
        )
        .toBe(true);
      await sidebar.focus();
      await page.keyboard.press("End");
      await expect
        .poll(() =>
          sidebar.evaluate(
            (element) =>
              Math.abs(
                element.scrollHeight - element.clientHeight - element.scrollTop,
              ) < 1,
          ),
        )
        .toBe(true);
      await page.screenshot({
        path: testInfo.outputPath(`order-review-scrolled-${width}.png`),
      });
      await sidebar.press("Home");
      await expect
        .poll(() => sidebar.evaluate((element) => element.scrollTop))
        .toBe(0);
    }
    await page.screenshot({
      path: testInfo.outputPath(`order-review-${width}.png`),
    });
  }

  await cardToggle.click();
  await expect(cardToggle).toHaveAttribute("aria-expanded", "false");
  await expect(
    sidebar.getByRole("textbox", { name: "First name", exact: false }),
  ).toHaveCount(0);
  await orderToggle.focus();
  await page.keyboard.press("Enter");
  await expect(orderToggle).toHaveAttribute("aria-expanded", "false");
  await notesToggle.click();
  await sidebar
    .getByRole("textbox", { name: "Note", exact: true })
    .fill("Checked the uploaded evidence.");
  await notesToggle.click();
  await notesToggle.click();
  await expect(
    sidebar.getByRole("textbox", { name: "Note", exact: true }),
  ).toHaveValue("Checked the uploaded evidence.");
  await expect(verify).toBeInViewport({ ratio: 1 });
  await cardToggle.click();
  await review.getByLabel("Location", { exact: false }).fill("Brooklyn, NY");
  await review.getByLabel("Ryan since", { exact: false }).fill("1999");
  await cardToggle.click();
  await cardToggle.click();
  await expect(review.getByLabel("Location", { exact: false })).toHaveValue(
    "Brooklyn, NY",
  );
  await expect(review.getByLabel("Ryan since", { exact: false })).toHaveValue(
    "1999",
  );
  await expect(verify).toBeEnabled();
});

test("explains unavailable review actions on hover and keyboard focus", async ({
  page,
  request,
}, testInfo) => {
  await reset(request);
  await signIn(page);
  await page.goto("/ryd");
  await page
    .getByRole("button", { name: "Upload orders", exact: true })
    .click();
  const upload = page.getByRole("dialog", {
    name: "Upload orders",
    exact: true,
  });
  await upload.getByLabel("Order CSV", { exact: false }).setInputFiles({
    name: "synthetic-ryd.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csv),
  });
  await upload.getByRole("button", { name: "Upload", exact: true }).click();
  await expect(upload).toHaveCount(0);
  await page
    .getByRole("button", { name: "Review Ryan Fixture", exact: true })
    .click();

  const review = page.getByRole("dialog");
  const verify = review.getByRole("button", { name: "Verify", exact: true });
  const unavailable = review.getByRole("group", {
    name: "Verify unavailable",
    exact: true,
  });
  const tooltip = page.getByRole("tooltip");
  const incomplete =
    "Complete or correct these card fields: Location, Ryan since. Every line is required to verify.";
  await expect(verify).toBeDisabled();
  await unavailable.hover();
  await expect(tooltip).toHaveText(incomplete);
  await expect(unavailable).toHaveAccessibleDescription(incomplete);

  // The disabled native button stays inert; its wrapper is a keyboard stop.
  await page.mouse.move(0, 0);
  await review
    .getByRole("button", { name: "Cancel order", exact: true })
    .focus();
  await page.keyboard.press("Tab");
  await expect(unavailable).toBeFocused();
  await expect(tooltip).toHaveText(incomplete);
  await page.keyboard.press("Enter");
  await expect(verify).toBeDisabled();
  expect(
    (await state(request)).calls.map((call: { name: string }) => call.name),
  ).toEqual(["ryd_import_orders"]);

  const widths =
    testInfo.project.name === "chromium-mobile" ? [390] : [1024, 1280, 1536];
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await expect(tooltip).toBeInViewport({ ratio: 1 });
    await page.screenshot({
      path: testInfo.outputPath(`review-tooltip-${width}.png`),
    });
  }

  await review.getByLabel("Location", { exact: false }).fill("Brooklyn, NY");
  await unavailable.hover();
  await expect(tooltip).toHaveText(
    "Complete or correct these card fields: Ryan since. Every line is required to verify.",
  );
  await review.getByLabel("Ryan since", { exact: false }).fill("1899");
  await unavailable.hover();
  await expect(verify).toBeDisabled();
  await expect(tooltip).toContainText("Ryan since");
  await review.getByLabel("Ryan since", { exact: false }).fill("1999");
  await expect(verify).toBeEnabled();
  await verify.hover();
  await expect(tooltip).toHaveText(
    "Verify this order and approve the card exactly as shown.",
  );
  await expect(verify).toHaveAccessibleDescription(
    "Verify this order and approve the card exactly as shown.",
  );

  await review.getByRole("button", { name: "Save card", exact: true }).hover();
  await expect(tooltip).toHaveText(
    "Save the card details without verifying the order. Unfinished cards can be saved.",
  );
  await verify.click();
  await expect(review).toHaveCount(0);
  await page.goto("/ryd?status=verified");
  await page
    .getByRole("button", { name: "Review Ryan Fixture", exact: true })
    .click();
  await review.getByLabel("Location", { exact: false }).fill("");
  const saveCard = review.getByRole("button", {
    name: "Save card",
    exact: true,
  });
  await expect(saveCard).toBeDisabled();
  await review
    .getByRole("group", { name: "Save card unavailable", exact: true })
    .hover();
  await expect(tooltip).toHaveText(
    "Complete or correct these card fields: Location. Every line is required to verify.",
  );
});

test("previews evidence images above the review and preserves unsaved changes", async ({
  page,
  request,
}, testInfo) => {
  test.setTimeout(60_000);
  const imageFile = "synthetic-image-801";
  const pdfFile = "synthetic-document-801";
  const image = await readFile("public/crumbled.png");
  await page.setViewportSize({
    width: testInfo.project.name === "chromium-mobile" ? 390 : 1536,
    height: 900,
  });
  await page.route(`**/api/ryd/evidence/${imageFile}`, (route) =>
    route.fulfill({ contentType: "image/png", body: image }),
  );
  await page.route(`**/api/ryd/evidence/${pdfFile}`, (route) =>
    route.fulfill({
      contentType: "application/pdf",
      body: "%PDF-1.7\nsynthetic file",
    }),
  );
  await reset(request, { evidenceFiles: [imageFile, pdfFile] });
  await signIn(page);
  await page.goto("/ryd");
  await page
    .getByRole("button", { name: "Upload orders", exact: true })
    .click();
  const upload = page.getByRole("dialog", {
    name: "Upload orders",
    exact: true,
  });
  await upload.getByLabel("Order CSV", { exact: false }).setInputFiles({
    name: "synthetic-ryd.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csv),
  });
  await upload.getByRole("button", { name: "Upload", exact: true }).click();
  await expect(upload).toHaveCount(0);
  await page
    .getByRole("button", { name: "Review Ryan Fixture", exact: true })
    .click();
  const review = page.getByRole("dialog", {
    name: "Ryan Fixture Pending",
    exact: true,
  });
  await review.getByLabel("Location", { exact: false }).fill("Brooklyn, NY");
  await review.getByRole("button", { name: "Notes", exact: true }).click();
  await review
    .getByLabel("Note", { exact: true })
    .fill("Keep this unsaved note.");
  const trigger = review.getByRole("button", {
    name: "Preview uploaded image 1",
    exact: true,
  });
  await expect(
    review.getByRole("status", {
      name: "Loading uploaded file 1",
      exact: true,
    }),
  ).toHaveCount(0);
  await expect(
    review.getByRole("link", {
      name: "Open uploaded file 2 in a new tab",
      exact: true,
    }),
  ).toHaveAttribute("href", `/api/ryd/evidence/${pdfFile}`);
  const sidebar = review.getByRole("region", {
    name: "Order details",
    exact: true,
  });
  const scrollTop = await sidebar.evaluate((element) => element.scrollTop);

  await trigger.click();
  const preview = page.getByRole("dialog", {
    name: "Uploaded image 1",
    exact: true,
  });
  const fullImage = preview.getByRole("img", {
    name: "Uploaded image 1",
    exact: true,
  });
  await expect
    .poll(() =>
      fullImage.evaluate((element: HTMLImageElement) => element.naturalWidth),
    )
    .toBeGreaterThan(0);
  const widths =
    testInfo.project.name === "chromium-mobile" ? [390] : [1024, 1280, 1536];
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await expect(
      preview.getByRole("button", { name: "Close preview", exact: true }),
    ).toBeInViewport({ ratio: 1 });
    await page.screenshot({
      path: testInfo.outputPath(`evidence-preview-${width}.png`),
    });
  }
  await page.keyboard.press("Escape");
  await expect(preview).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(review.getByLabel("Location", { exact: false })).toHaveValue(
    "Brooklyn, NY",
  );
  await expect(review.getByLabel("Note", { exact: true })).toHaveValue(
    "Keep this unsaved note.",
  );
  if (testInfo.project.name !== "chromium-mobile")
    expect(await sidebar.evaluate((element) => element.scrollTop)).toBe(
      scrollTop,
    );

  await trigger.click();
  await expect
    .poll(() =>
      fullImage.evaluate((element: HTMLImageElement) => element.naturalWidth),
    )
    .toBeGreaterThan(0);
  await preview
    .getByRole("button", { name: "Close preview", exact: true })
    .click();
  await expect(preview).toHaveCount(0);
  await expect(review.getByLabel("Note", { exact: true })).toHaveValue(
    "Keep this unsaved note.",
  );

  await reset(request, { evidenceFiles: [imageFile, pdfFile] });
  await page.goto("/ryd?view=unmatched");
  await page
    .getByRole("button", { name: "Preview uploaded image 1", exact: true })
    .click();
  await expect(fullImage).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(preview).toHaveCount(0);
  await page
    .getByRole("button", {
      name: "View responses from Ryan Fixture",
      exact: true,
    })
    .click();
  const responses = page.getByRole("dialog", {
    name: "Responses from Ryan Fixture",
    exact: true,
  });
  await responses
    .getByRole("button", { name: "Preview uploaded image 1", exact: true })
    .click();
  await expect(fullImage).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(preview).toHaveCount(0);
  await expect(
    responses.getByRole("heading", {
      name: "Responses from Ryan Fixture",
      exact: true,
    }),
  ).toBeVisible();
  expect(page.context().pages()).toHaveLength(1);
});

test("runs review, on-demand files, and independent manual fulfillment stages", async ({
  page,
  request,
}, testInfo) => {
  test.setTimeout(60_000);
  async function selectionAction(name: string) {
    const actions = await showSelectionActions(page);
    await actions.getByRole("button", { name, exact: true }).click();
  }
  await reset(request);
  await signIn(page);
  await page.goto("/ryd");
  await expect(
    page.getByRole("heading", { name: "RY-D Verification", exact: false }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Upload orders", exact: true })
    .click();
  const upload = page.getByRole("dialog", {
    name: "Upload orders",
    exact: true,
  });
  await upload.getByLabel("Order CSV", { exact: false }).setInputFiles({
    name: "synthetic-ryd.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csv),
  });
  await upload.getByRole("button", { name: "Upload", exact: true }).click();
  await expect(upload).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Review Ryan Fixture", exact: true }),
  ).toBeVisible();
  expect(
    (await state(request)).calls.map((call: { name: string }) => call.name),
  ).toEqual(["ryd_import_orders"]);
  await page
    .getByRole("button", { name: "Review Ryan Fixture", exact: true })
    .click();
  const review = page.getByRole("dialog");
  await expect(
    review.getByRole("link", {
      name: "@ryanfixture",
      exact: false,
    }),
  ).toBeVisible();
  await review.getByRole("button", { name: "Link", exact: true }).click();
  await expect(review.getByText("Linked", { exact: true })).toBeVisible();
  await review.getByRole("button", { name: "Notes", exact: true }).click();
  await review
    .getByLabel("Note", { exact: true })
    .fill("Checked the synthetic form response.");
  // This export has no card details: the name is the buyer's and the rest is
  // blank, so the card has to be finished before it can be verified.
  await expect(review.getByText("the name is the buyer's")).toBeVisible();
  const verify = review.getByRole("button", { name: "Verify", exact: true });
  await expect(verify).toBeDisabled();
  await review.getByLabel("Location", { exact: false }).fill("Brooklyn, NY");
  await review.getByLabel("Ryan since", { exact: false }).fill("1999");
  await verify.click();
  await expect(review).toHaveCount(0);
  expect(
    (await state(request)).orders.find(
      (order: { order_id: string }) => order.order_id === "801",
    ),
  ).toMatchObject({
    card_first_name: "Ryan",
    card_last_name: "Fixture",
    card_location: "Brooklyn, NY",
    card_ryan_since: "1999",
  });
  await page.goto("/ryd?status=verified");
  await expect(
    page.getByRole("button", { name: "Ready to send 1", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("checkbox", { name: "Select Ryan Fixture", exact: true })
    .check();
  await selectionAction("Generate email & CSV (1)");
  const send = page.getByRole("dialog", {
    name: "Fulfillment email & CSV",
    exact: true,
  });
  const downloadLink = send.getByRole("link", {
    name: "Download CSV",
    exact: true,
  });
  await expect(downloadLink).toHaveAttribute("href", /^blob:/);
  expect(await downloadedCsv(page, downloadLink)).toContain(
    "801,Ryan,Fixture,ryan.fixture@example.test,36,✅",
  );
  const mail = await send
    .getByRole("link", { name: "Open draft", exact: true })
    .getAttribute("href");
  expect(decodeURIComponent(mail!)).toContain("801 · Ryan Fixture");
  expect((await state(request)).snapshot).toBeNull();
  expect((await state(request)).orders[0].cleared_batch_id).toBeNull();
  await expect(
    send.getByRole("button", { name: "Confirm email sent", exact: true }),
  ).toHaveCount(0);
  await send.getByRole("button", { name: "Close dialog", exact: true }).click();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Resume fulfillment batch", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("checkbox", { name: "Select Ryan Fixture", exact: true })
    .check();
  await selectionAction("Generate email & CSV (1)");
  await expect(downloadLink).toHaveAttribute("href", /^blob:/);
  await send.getByRole("button", { name: "Close dialog", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Ready to send 1", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await selectionAction("Mark sent to fulfillment");
  const handoff = page.getByRole("dialog", {
    name: "Mark sent to fulfillment",
    exact: true,
  });
  await handoff
    .getByRole("button", { name: "Mark sent to fulfillment", exact: true })
    .click();
  // Saving every order closes the dialog.
  await expect(handoff).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Sent to fulfillment 1", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  expect((await state(request)).orders[0].production_sent_at).not.toBeNull();
  await expect(
    page
      .getByText(/^Sent to fulfillment [A-Z][a-z]{2} \d{1,2}$/)
      .filter({ visible: true }),
  ).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("manual-handoff.png") });
  // A sent card is read-only until it's unlocked, and unlocking keeps the stage.
  await page
    .getByRole("button", { name: "Review Ryan Fixture", exact: true })
    .click();
  const sentReview = page.getByRole("dialog");
  const location = sentReview.getByLabel("Location", { exact: false });
  await expect(location).toBeDisabled();
  const unlock = sentReview.getByRole("button", {
    name: "Unlock card",
    exact: true,
  });
  await unlock.hover();
  await expect(page.getByRole("tooltip")).toContainText(
    "Locked because this order went to fulfillment",
  );
  await unlock.click();
  // Locking again drops the unsaved edit.
  await location.fill("Nowhere");
  await sentReview
    .getByRole("button", { name: "Lock card", exact: true })
    .click();
  await expect(location).toBeDisabled();
  await expect(location).not.toHaveValue("Nowhere");
  await sentReview
    .getByRole("button", { name: "Unlock card", exact: true })
    .click();
  await location.fill("Queens, NY");
  await sentReview
    .getByRole("button", { name: "Save card", exact: true })
    .click();
  await expect(
    page.getByText(/^Card saved\. It's still sent to fulfillment/),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sentReview).toHaveCount(0);
  expect((await state(request)).orders[0]).toMatchObject({
    card_location: "Queens, NY",
    production_sent_at: expect.any(String),
  });
  expect((await state(request)).snapshot).toBeNull();
  await page.goto("/ryd?status=verified&production=sent-to-fulfillment");
  await page
    .getByRole("checkbox", { name: "Select Ryan Fixture", exact: true })
    .check();
  await selectionAction("Mark in production");
  const making = page.getByRole("dialog", {
    name: "Mark in production",
    exact: true,
  });
  await making
    .getByRole("button", { name: "Mark in production", exact: true })
    .click();
  // Saving every order closes the dialog.
  await expect(making).toHaveCount(0);
  await expect(page).toHaveURL(/production=in-production/);
  await expect(
    page
      .getByText(/^In production [A-Z][a-z]{2} \d{1,2}$/)
      .filter({ visible: true }),
  ).toBeVisible();
  expect((await state(request)).orders[0].production_started_at).not.toBeNull();
  await page
    .getByRole("checkbox", { name: "Select Ryan Fixture", exact: true })
    .check();
  await selectionAction("Done");
  const done = page.getByRole("dialog", { name: "Mark done", exact: true });
  await done.getByRole("button", { name: "Mark done", exact: true }).click();
  await expect(done).toHaveCount(0);
  const finished = await state(request);
  expect(finished.orders[0]).toMatchObject({
    status: "verified",
    note: "Checked the synthetic form response.",
    cleared_batch_id: expect.any(String),
    production_sent_at: expect.any(String),
    production_started_at: expect.any(String),
    done_at: expect.any(String),
  });
  expect(finished.calls.map((call: { name: string }) => call.name)).toEqual([
    "ryd_import_orders",
    "ryd_link_submissions",
    "ryd_review_order",
    "ryd_generate_fulfillment",
    "ryd_generate_fulfillment",
    // Sent, then the unlocked card fix, then in production, then done.
    "ryd_move_production",
    "ryd_review_order",
    "ryd_move_production",
    "ryd_move_production",
  ]);
});

test("ignores a previously saved email and generates fresh selected files without changing stages", async ({
  page,
  request,
}, testInfo) => {
  await reset(request, { legacyBatch: true });
  await signIn(page);
  const imported = await page.request.post("/api/ryd/imports", {
    multipart: {
      operationId: "00000000-0000-4000-8000-000000000811",
      file: {
        name: "next-batch.csv",
        mimeType: "text/csv",
        buffer: Buffer.from(
          "OrderId,BillFirstName,BillLastName,BillEmail\r\n" +
            "801,Ryan,New,new@example.test\r\n" +
            "802,Ryan,Production,production@example.test\r\n" +
            "803,Ryan,Done,done@example.test\r\n" +
            "804,Ryan,Pending,pending@example.test\r\n" +
            "805,Ryan,Unselected,unselected@example.test\r\n",
        ),
      },
    },
  });
  expect(imported.ok()).toBeTruthy();
  await verifyOrders(page, ["801", "802", "803", "805"]);
  const moved = await page.request.post("/api/ryd/production", {
    data: {
      operationId: "00000000-0000-4000-8000-000000000812",
      moves: [
        { orderId: "802", from: "not-started", to: "sent-to-fulfillment" },
        { orderId: "803", from: "not-started", to: "done" },
      ],
    },
  });
  expect(moved.ok()).toBeTruthy();
  await page.goto("/ryd?status=verified&production=not-started");
  await page
    .getByRole("checkbox", { name: "Select Ryan New", exact: true })
    .check();
  await showSelectionActions(page);
  await page
    .getByRole("button", { name: "Generate email & CSV (1)", exact: true })
    .click();
  const send = page.getByRole("dialog", {
    name: "Fulfillment email & CSV",
    exact: true,
  });
  await expect(
    send.getByRole("link", { name: "Download CSV", exact: true }),
  ).toBeVisible();
  await expect(
    send.getByText("A different draft", { exact: false }),
  ).toHaveCount(0);
  await expect(
    send.getByRole("button", {
      name: /Replace|Cancel this batch|Confirm email sent/,
    }),
  ).toHaveCount(0);
  const oldDraft = (await state(request)).snapshot;
  const widths =
    testInfo.project.name === "chromium-mobile" ? [390] : [1024, 1280, 1536];
  const download = send.getByRole("link", {
    name: "Download CSV",
    exact: true,
  });
  await expect(download).toBeVisible();
  const file = await downloadedCsv(page, download);
  expect(file.trim().split(/\r?\n/)).toEqual([
    "OrderId,BillFirstName,BillLastName,BillEmail,Verified?",
    "801,Ryan,New,new@example.test,✅",
  ]);
  const draft = decodeURIComponent(
    (await send
      .getByRole("link", { name: "Open draft", exact: true })
      .getAttribute("href"))!,
  );
  expect(draft).toContain("801 · Order placed by Ryan New");
  for (const name of [
    "Ryan Production",
    "Ryan Done",
    "Ryan Pending",
    "Ryan Unselected",
  ])
    expect(draft).not.toContain(name);
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await page.screenshot({
      path: testInfo.outputPath(`new-batch-${width}.png`),
    });
  }
  await send.getByRole("button", { name: "Close dialog", exact: true }).click();
  expect((await state(request)).snapshot).toEqual(oldDraft);
  expect(
    (await state(request)).orders.find(
      (order: { order_id: string }) => order.order_id === "801",
    ).cleared_batch_id,
  ).toBeNull();
  const verified = await page.request.patch("/api/ryd/orders/804", {
    data: { status: "verified", card: approvedCard },
  });
  expect(verified.ok()).toBeTruthy();
  await page.goto("/ryd?status=verified");
  await page
    .getByRole("checkbox", { name: "Select all 3", exact: true })
    .check();
  await showSelectionActions(page);
  await page
    .getByRole("button", { name: "Generate email & CSV (3)", exact: true })
    .click();
  await expect(
    send.getByRole("link", { name: "Download CSV", exact: true }),
  ).toBeVisible();
  const calls = (await state(request)).calls;
  expect(calls.at(-1)).toMatchObject({
    name: "ryd_generate_fulfillment",
    body: { requested_orders: expect.arrayContaining(["801", "804", "805"]) },
  });
  expect((await state(request)).snapshot).toEqual(oldDraft);
});

test("generates a selected batch across pages while respecting the ready filter", async ({
  page,
  request,
}, testInfo) => {
  await reset(request);
  await signIn(page);
  const rows = Array.from(
    { length: 12 },
    (_, i) => `${801 + i},Ryan,Ready${i},ready${i}@example.test`,
  );
  const imported = await page.request.post("/api/ryd/imports", {
    multipart: {
      operationId: "00000000-0000-4000-8000-000000000831",
      file: {
        name: "selection.csv",
        mimeType: "text/csv",
        buffer: Buffer.from(
          "OrderId,BillFirstName,BillLastName,BillEmail\r\n" +
            rows.join("\r\n") +
            "\r\n900,Ryan,Existing,existing@example.test\r\n",
        ),
      },
    },
  });
  expect(imported.ok()).toBeTruthy();
  await verifyOrders(page, [
    ...Array.from({ length: 12 }, (_, i) => String(801 + i)),
    "900",
  ]);
  expect(
    (
      await page.request.post("/api/ryd/production", {
        data: {
          operationId: "00000000-0000-4000-8000-000000000832",
          moves: [
            { orderId: "900", from: "not-started", to: "sent-to-fulfillment" },
          ],
        },
      })
    ).ok(),
  ).toBeTruthy();
  await page.goto("/ryd?status=verified&pageSize=10");
  await expect(page.locator("table tbody tr")).toHaveCount(10);
  await showSelectionActions(page);
  await expect(
    page.getByRole("button", { name: "Generate email & CSV (0)", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("checkbox", { name: "Select all 12", exact: true })
    .check();
  await expect(
    page.getByRole("checkbox", { name: "Select all 12", exact: true }),
  ).toBeChecked();
  const widths =
    testInfo.project.name === "chromium-mobile" ? [390] : [1024, 1280, 1536];
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    const generate = page.getByRole("button", {
      name: "Generate email & CSV (12)",
      exact: true,
    });
    await generate.scrollIntoViewIfNeeded();
    await expect(generate).toBeInViewport();
    await page.screenshot({
      path: testInfo.outputPath(`ready-selection-${width}.png`),
    });
  }
  await page
    .getByRole("button", { name: "Generate email & CSV (12)", exact: true })
    .click();
  const send = page.getByRole("dialog", {
    name: "Fulfillment email & CSV",
    exact: true,
  });
  const download = send.getByRole("link", {
    name: "Download CSV",
    exact: true,
  });
  await expect(download).toBeVisible();
  const file = await downloadedCsv(page, download);
  expect(file.trim().split(/\r?\n/)).toHaveLength(13);
  const draft = decodeURIComponent(
    (await send
      .getByRole("link", { name: "Open draft", exact: true })
      .getAttribute("href"))!,
  );
  for (let i = 0; i < 12; i++)
    expect(draft).toContain(`${801 + i} · Order placed by Ryan Ready${i}`);
  expect(draft).not.toContain("Ryan Existing");
  const prepared = await state(request);
  expect(prepared.snapshot).toBeNull();
  expect(prepared.calls.at(-1)).toMatchObject({
    name: "ryd_generate_fulfillment",
    body: { requested_orders: expect.arrayContaining(["801", "812"]) },
  });
  const markSent = send.getByRole("button", {
    name: "Mark all sent to fulfillment",
    exact: true,
  });
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await expect(markSent).toBeInViewport();
    await page.screenshot({
      path: testInfo.outputPath(`mark-all-sent-${width}.png`),
    });
  }
  await markSent.click();
  await expect(
    page.getByText("12 orders marked sent to fulfillment."),
  ).toBeVisible();
  await expect(send).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Sent to fulfillment 13", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  expect(
    (await state(request)).orders.filter(
      (order: { production_sent_at: string | null }) =>
        order.production_sent_at,
    ),
  ).toHaveLength(13);
});

test("marks only the generated orders sent and safely retries an unconfirmed save", async ({
  page,
  request,
}) => {
  await reset(request);
  await signIn(page);
  expect(
    (
      await page.request.post("/api/ryd/imports", {
        multipart: {
          operationId: "00000000-0000-4000-8000-000000000833",
          file: {
            name: "handoff.csv",
            mimeType: "text/csv",
            buffer: Buffer.from(
              "OrderId,BillFirstName,BillLastName,BillEmail\r\n" +
                "801,Ryan,First,first@example.test\r\n" +
                "802,Ryan,Second,second@example.test\r\n" +
                "803,Ryan,Later,later@example.test\r\n",
            ),
          },
        },
      })
    ).ok(),
  ).toBeTruthy();
  await verifyOrders(page, ["801", "802", "803"]);
  await page.goto("/ryd?status=verified");
  for (const name of ["Ryan First", "Ryan Second"])
    await page
      .getByRole("checkbox", { name: `Select ${name}`, exact: true })
      .check();
  await showSelectionActions(page);
  await page
    .getByRole("button", { name: "Generate email & CSV (2)", exact: true })
    .click();
  const send = page.getByRole("dialog", {
    name: "Fulfillment email & CSV",
    exact: true,
  });
  const markSent = send.getByRole("button", {
    name: "Mark all sent to fulfillment",
    exact: true,
  });
  await expect(markSent).toBeEnabled();
  expect(
    (await state(request)).orders.every(
      (order: { production_sent_at: string | null }) =>
        !order.production_sent_at,
    ),
  ).toBeTruthy();

  const bodies: unknown[] = [];
  let release!: () => void;
  const heldResponse = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/ryd/production", async (route) => {
    bodies.push(route.request().postDataJSON());
    const response = await route.fetch();
    if (bodies.length === 1) {
      // The server saves, but its confirmation never reaches the browser.
      await heldResponse;
      await route.fulfill({
        status: 503,
        json: { error: "The save could not be confirmed." },
      });
    } else {
      await route.fulfill({ response });
    }
  });
  await markSent.click();
  await expect(
    send.getByRole("button", { name: "Saving orders..." }),
  ).toBeDisabled();
  await expect(
    send.getByRole("button", { name: "Close dialog", exact: true }),
  ).toHaveCount(0);
  await expect(
    send.getByRole("button", { name: "Regenerate email & CSV" }),
  ).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(
    send.getByRole("heading", { name: "Fulfillment email & CSV", exact: true }),
  ).toBeVisible();
  release();
  await expect(send.getByRole("alert")).toContainText(
    "The save could not be confirmed.",
  );
  await send.getByRole("button", { name: "Retry remaining orders" }).click();
  await expect(send).toHaveCount(0);
  expect(bodies).toHaveLength(2);
  expect(bodies[1]).toEqual(bodies[0]);
  const saved = await state(request);
  for (const orderId of ["801", "802"])
    expect(
      saved.orders.find(
        (order: { order_id: string }) => order.order_id === orderId,
      ),
    ).toMatchObject({
      production_sent_at: expect.any(String),
    });
  expect(
    saved.orders.find(
      (order: { order_id: string }) => order.order_id === "803",
    ),
  ).toMatchObject({ production_sent_at: null });
  await expect(
    page.getByRole("button", { name: "Sent to fulfillment 2", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Sent to fulfillment 2", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("generates the linked Ryan recipient and rerolls a fresh gift email", async ({
  page,
  request,
}, testInfo) => {
  await reset(request, {
    legalName: "Brooke Ericson on behalf of Ryan Ericson",
  });
  await signIn(page);
  expect(
    (
      await page.request.post("/api/ryd/imports", {
        multipart: {
          operationId: "00000000-0000-4000-8000-000000000841",
          file: {
            name: "gift.csv",
            mimeType: "text/csv",
            buffer: Buffer.from(
              "OrderId,BillFirstName,BillLastName,BillEmail\r\n801,Brooke,Ericson,ryan.fixture@example.test\r\n",
            ),
          },
        },
      })
    ).ok(),
  ).toBeTruthy();
  await verifyOrders(page, ["801"]);
  expect(
    (
      await page.request.post("/api/ryd/orders/801/links", {
        data: {
          submissionKeys: ["synthetic-response-801"],
          source: "manual",
        },
      })
    ).ok(),
  ).toBeTruthy();
  await page.goto("/ryd?status=verified");
  await page
    .getByRole("checkbox", { name: "Select Brooke Ericson", exact: true })
    .check();
  await showSelectionActions(page);
  await page
    .getByRole("button", { name: "Generate email & CSV (1)", exact: true })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Fulfillment email & CSV",
    exact: true,
  });
  const email = dialog.getByRole("link", { name: "Open draft", exact: true });
  await expect(email).toBeVisible();
  const first = decodeURIComponent((await email.getAttribute("href"))!);
  expect(first).toContain("801 · Ryan Ericson (ordered by Brooke Ericson)");
  expect(first).not.toContain("801 · Brooke Ericson");
  expect(
    await downloadedCsv(
      page,
      dialog.getByRole("link", { name: "Download CSV", exact: true }),
    ),
  ).toContain("801,Brooke,Ericson");
  await request.post(`${fixtureOrigin}/__ryd/form-name`, {
    data: { legalName: "Brooke Ericson on behalf of Ryan Updated" },
  });
  await dialog
    .getByRole("button", { name: "Regenerate email & CSV", exact: true })
    .click();
  await expect(email).toHaveAttribute("href", /Ryan%20Updated/);
  expect(decodeURIComponent((await email.getAttribute("href"))!)).toContain(
    "801 · Ryan Updated (ordered by Brooke Ericson)",
  );
  await page.screenshot({
    path: testInfo.outputPath("regenerated-gift-email.png"),
  });
  expect((await state(request)).orders[0]).toMatchObject({
    cleared_batch_id: null,
    production_sent_at: null,
    done_at: null,
  });
  expect((await state(request)).snapshot).toBeNull();
});

test("tucks away long-done orders until someone asks for them", async ({
  page,
  request,
}) => {
  await reset(request);
  await signIn(page);
  const imported = await page.request.post("/api/ryd/imports", {
    multipart: {
      operationId: "00000000-0000-4000-8000-000000000831",
      file: {
        name: "older-done.csv",
        mimeType: "text/csv",
        buffer: Buffer.from(csv),
      },
    },
  });
  expect(imported.ok()).toBeTruthy();
  await verifyOrders(page, ["801"]);
  expect(
    (
      await page.request.post("/api/ryd/production", {
        data: {
          operationId: "00000000-0000-4000-8000-000000000832",
          moves: [{ orderId: "801", from: "not-started", to: "done" }],
        },
      })
    ).ok(),
  ).toBeTruthy();
  await request.post(`${fixtureOrigin}/__ryd/age-done`, {
    data: { orderId: "801" },
  });

  await page.goto("/ryd?status=verified&production=done");
  await expect(
    page.getByText(
      /Done counts cover the last 30 days\. .*older orders? (is|are) finished/,
    ),
  ).toBeVisible();
  const showOlder = page.getByRole("button", {
    name: "Show older",
    exact: true,
  });
  const loaded = page.waitForResponse((response) =>
    response.url().endsWith("/api/ryd?done=all"),
  );
  await showOlder.click();
  expect((await loaded).ok()).toBeTruthy();
  await expect(showOlder).toBeHidden();
  await expect(
    page.getByText(/Done counts cover the last 30 days/),
  ).toBeHidden();
});

test("keeps RY-D orders readable and actionable without sideways scrolling", async ({
  page,
  request,
}, testInfo) => {
  await reset(request);
  await signIn(page);
  const longName = "Courtney Sutherland-With-A-Very-Long-Surname";
  const longEmail =
    "courtney.sutherland.with.a.long.email.address@example.test";
  expect(
    (
      await page.request.post("/api/ryd/imports", {
        multipart: {
          operationId: "00000000-0000-4000-8000-000000000831",
          file: {
            name: "mobile-orders.csv",
            mimeType: "text/csv",
            buffer: Buffer.from(
              "OrderId,BillFirstName,BillLastName,BillEmail\r\n" +
                `801,Courtney,Sutherland-With-A-Very-Long-Surname,${longEmail}\r\n` +
                "802,Ryan,Fixture,ryan.fixture@example.test\r\n",
            ),
          },
        },
      })
    ).ok(),
  ).toBeTruthy();
  await page.goto("/ryd");
  const selectionActions = page.getByRole("region", {
    name: "Selection actions",
    exact: true,
  });
  const selectAll = page.getByRole("checkbox", {
    name: "Select all 2",
    exact: true,
  });
  await expectNoSelection(page);
  await expect(page.getByRole("button", { name: /^Bulk actions/ })).toHaveCount(
    0,
  );
  await expect(
    page.getByRole("button", { name: "Email selected", exact: true }),
  ).toBeDisabled();
  const compact = page.getByRole("list", { name: "Orders", exact: true });
  const table = page.getByRole("table", { name: "Orders", exact: true });
  for (const width of [360, 390, 640, 1024, 1280, 1536]) {
    await page.setViewportSize({ width, height: 900 });
    const results = (await table.isVisible()) ? table : compact;
    await expect(results).toBeVisible();
    const review = results.getByRole("button", {
      name: `Review ${longName}`,
      exact: true,
    });
    await review.scrollIntoViewIfNeeded();
    await expect(review).toBeInViewport({ ratio: 1 });
    expect(
      await results.evaluate(
        (element) => element.scrollWidth <= element.clientWidth,
      ),
    ).toBe(true);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    if (width < 1280) await expect(compact).toBeVisible();
    if (width === 1536) await expect(table).toBeVisible();
    await expect(selectAll).toBeVisible();
    await expectNoSelection(page);
    if (width === 1536)
      await expect(
        table.getByRole("columnheader").first().getByRole("checkbox"),
      ).toHaveAccessibleName("Select all 2");
    await page.screenshot({
      path: testInfo.outputPath(`ryd-orders-${width}.png`),
    });
  }
  await page.setViewportSize({ width: 390, height: 900 });
  const order = compact.getByRole("listitem").filter({ hasText: longEmail });
  await expect(
    order.getByRole("link", { name: longEmail, exact: true }),
  ).toBeVisible();
  await expect(order.getByText("Pending", { exact: true })).toBeVisible();
  await expect(
    order.getByText("Card unfinished", { exact: true }),
  ).toBeVisible();
  await expect(order.getByText("#801", { exact: true })).toBeVisible();
  await order
    .getByRole("checkbox", { name: `Select ${longName}`, exact: true })
    .check();
  await expect(selectionActions.getByRole("status")).toHaveText(
    "1 of 2 selected",
  );
  await expect(selectAll).toHaveJSProperty("indeterminate", true);
  await expect(
    page.getByRole("button", { name: "Email selected (1)", exact: true }),
  ).toBeEnabled();
  await selectionActions.scrollIntoViewIfNeeded();
  await page.screenshot({
    path: testInfo.outputPath("ryd-selection-actions.png"),
  });
  await selectAll.focus();
  await selectAll.press("Space");
  await expect(selectAll).toBeChecked();
  await expect(selectionActions.getByRole("status")).toHaveText(
    "2 of 2 selected",
  );
  await selectAll.press("Space");
  await expect(selectAll).not.toBeChecked();
  await expectNoSelection(page);
  await expect(
    order.getByRole("checkbox", { name: `Select ${longName}`, exact: true }),
  ).not.toBeChecked();
  await selectAll.check();
  await page
    .getByRole("button", { name: "Clear selection", exact: true })
    .click();
  await expect(selectAll).not.toBeChecked();
  await expectNoSelection(page);
  await page.getByRole("button", { name: "Sort orders", exact: false }).click();
  await page
    .getByRole("option", { name: "Z to A by surname", exact: true })
    .click();
  await expect(page).toHaveURL(/sort=name-desc(?:&|$)/);
  await expect(compact.getByRole("listitem")).toHaveText([
    /Courtney Sutherland/,
    /Ryan Fixture/,
  ]);
  await page.reload();
  await expectNoSelection(page);
  await expect(
    page.getByRole("button", { name: "Sort orders", exact: false }),
  ).toContainText("Z to A by surname");
  await page.getByRole("button", { name: "Sort orders", exact: false }).click();
  await page.getByRole("option", { name: "Queue order", exact: true }).click();
  await expect(page).not.toHaveURL(/[?&]sort=/);
  await order
    .getByRole("button", { name: `Review ${longName}`, exact: true })
    .click();
  await expect(
    page
      .getByRole("dialog")
      .getByRole("textbox", { name: "First name", exact: false }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close dialog", exact: true }).click();
  await page.goto("/ryd?view=follow-up");
  const followUp = page.getByRole("list", { name: "Follow-up", exact: true });
  await followUp
    .getByRole("button", { name: `Email ${longName}`, exact: true })
    .click();
  await expect(
    page
      .getByRole("dialog", { name: "Email Courtney", exact: true })
      .getByRole("heading", { name: "Email Courtney", exact: true }),
  ).toBeVisible();
});

test("keeps unmatched submission actions visible and enables them for selection in both layouts", async ({
  page,
  request,
}, testInfo) => {
  await reset(request);
  await signIn(page);
  await page.goto("/ryd?view=unmatched&layout=cards");
  const selectionActions = page.getByRole("region", {
    name: "Selection actions",
    exact: true,
  });
  const selectAll = page.getByRole("checkbox", {
    name: "Select all 1",
    exact: true,
  });
  await expectNoSelection(page);
  await selectAll.check();
  await expect(
    selectionActions.getByRole("button", {
      name: "Email selected",
      exact: true,
    }),
  ).toBeEnabled();
  await expect(selectionActions.getByRole("status")).toHaveText(
    "1 of 1 selected",
  );
  await page.getByRole("button", { name: "Table", exact: true }).click();
  const table = page.getByRole("table", {
    name: "Unmatched submissions",
    exact: true,
  });
  await expect(
    table.getByRole("columnheader").first().getByRole("checkbox"),
  ).toBeChecked();
  await selectAll.uncheck();
  await expectNoSelection(page);
  await selectAll.check();
  await expect(
    selectionActions.getByRole("button", {
      name: "Mark contacted",
      exact: true,
    }),
  ).toBeEnabled();
  await page.screenshot({
    path: testInfo.outputPath("unmatched-table-selection.png"),
  });
  await page.getByRole("button", { name: "Cards", exact: true }).click();
  await expect(selectAll).toBeChecked();
  await page
    .getByRole("button", { name: "Clear selection", exact: true })
    .click();
  await expectNoSelection(page);
  await expect(selectAll).not.toBeChecked();
});

test("sorts the production column by stage and sent date", async ({
  page,
  request,
}, testInfo) => {
  await reset(request);
  await signIn(page);
  const imported = await page.request.post("/api/ryd/imports", {
    multipart: {
      operationId: "00000000-0000-4000-8000-000000000821",
      file: {
        name: "production-sort.csv",
        mimeType: "text/csv",
        buffer: Buffer.from(
          "OrderId,BillFirstName,BillLastName,BillEmail\r\n" +
            "801,Ryan,Waiting,waiting@example.test\r\n" +
            "802,Ryan,Sent,sent@example.test\r\n" +
            "803,Ryan,Done,done@example.test\r\n",
        ),
      },
    },
  });
  expect(imported.ok()).toBeTruthy();
  await verifyOrders(page, ["801", "802", "803"]);
  expect(
    (
      await page.request.post("/api/ryd/production", {
        data: {
          operationId: "00000000-0000-4000-8000-000000000822",
          moves: [
            { orderId: "802", from: "not-started", to: "sent-to-fulfillment" },
            { orderId: "803", from: "not-started", to: "done" },
          ],
        },
      })
    ).ok(),
  ).toBeTruthy();
  await page.goto("/ryd?status=verified&production=all");
  const table = page.getByRole("table", { name: "Orders", exact: true });
  const compact = page.getByRole("list", { name: "Orders", exact: true });
  const sort = page.getByRole("button", {
    name: "Sort by progress",
    exact: true,
  });
  const header = page.getByRole("columnheader").filter({ has: sort });
  async function chooseSort(choice: string, descending: boolean | null) {
    if (await table.isVisible()) {
      await sort.click();
      await page.getByRole("menuitem", { name: choice, exact: true }).click();
      await expect(header).toHaveAttribute(
        "aria-sort",
        descending === null ? "none" : descending ? "descending" : "ascending",
      );
    } else {
      await page
        .getByRole("button", { name: "Sort orders", exact: false })
        .click();
      await page
        .getByRole("option", {
          name: choice === "Clear sort" ? "Queue order" : choice,
          exact: true,
        })
        .click();
    }
  }
  async function expectOrder(names: RegExp[]) {
    const rows = (await table.isVisible())
      ? table.locator("tbody tr")
      : compact.getByRole("listitem");
    await expect(rows).toHaveText(names);
  }
  await chooseSort("Ready to send first", false);
  await expectOrder([/Ryan Waiting/, /Ryan Sent/, /Ryan Done/]);
  await expect(page).toHaveURL(/sort=production(?:&|$)/);
  await chooseSort("Done first", true);
  await expectOrder([/Ryan Done/, /Ryan Sent/, /Ryan Waiting/]);
  await expect(page).toHaveURL(/sort=production-desc(?:&|$)/);
  await page.reload();
  await expectOrder([/Ryan Done/, /Ryan Sent/, /Ryan Waiting/]);
  await chooseSort("Newest sent first", true);
  await expect(page).toHaveURL(/sort=production-sent-desc(?:&|$)/);
  await expectOrder([/Ryan Done/, /Ryan Sent/, /Ryan Waiting/]);
  await chooseSort("Oldest sent first", false);
  await expect(page).toHaveURL(/sort=production-sent(?:&|$)/);
  const widths =
    testInfo.project.name === "chromium-mobile" ? [390] : [1024, 1280, 1536];
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    if (await table.isVisible()) {
      await sort.click();
      await expect(page.getByRole("menu")).toHaveCSS("opacity", "1");
      await expect(page.getByRole("menu")).toBeInViewport();
      await expect(
        page.getByRole("menuitem", { name: "Newest sent first", exact: true }),
      ).toBeInViewport();
    } else {
      await page
        .getByRole("button", { name: "Sort orders", exact: false })
        .click();
      await expect(page.getByRole("listbox")).toBeInViewport();
    }
    await page.screenshot({
      path: testInfo.outputPath(`production-sort-${width}.png`),
    });
    await page.keyboard.press("Escape");
  }
  await chooseSort("Clear sort", null);
  await expect(page).not.toHaveURL(/[?&]sort=/);
  await expectOrder([/Ryan Waiting/, /Ryan Sent/, /Ryan Done/]);
});

test("shows ambiguous identity mapping and distinguishes buyer and review form links", async ({
  page,
  request,
}, testInfo) => {
  await reset(request, { ambiguousForm: true });
  await signIn(page);
  await page.goto("/ryd");
  const notice = page
    .getByRole("status")
    .filter({ hasText: "possible legal-name questions" });
  await expect(notice).toContainText("2 possible email questions");
  const queue = await (await page.request.get("/api/ryd")).json();
  expect(queue.sheet.status).toBe("ok");
  expect(queue.sheet.warnings).toHaveLength(2);
  expect(queue.submissions[0]).toMatchObject({ legalName: "", email: "" });
  expect(queue.submissions[0].otherAnswers).toEqual(
    expect.arrayContaining([
      { question: "Legal name", answer: "Ryan Fixture" },
      { question: "Full name", answer: "Ryan Other" },
      { question: "Alternative email", answer: "other@example.test" },
    ]),
  );
  await notice.scrollIntoViewIfNeeded();
  await page.screenshot({
    path: testInfo.outputPath("mapping-warning.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  const settings = page.getByRole("dialog", {
    name: "RY-D settings",
    exact: true,
  });
  const buyer = settings.getByRole("link", {
    name: "buyer verification link",
    exact: true,
  });
  const editor = settings.getByRole("link", {
    name: "Open review form editor",
    exact: true,
  });
  await expect(buyer).toHaveAttribute(
    "href",
    "https://ryanmeetup.com/ryd/verify",
  );
  await expect(editor).toHaveAttribute(
    "href",
    `https://docs.google.com/forms/d/${"f".repeat(30)}/edit`,
  );
  await expect(
    settings.getByText("This setting changes only", { exact: false }),
  ).toBeVisible();
  const form = settings.getByLabel("RY-dentification form", { exact: false });
  await form.fill("g".repeat(30));
  await expect(editor).toHaveAttribute(
    "href",
    `https://docs.google.com/forms/d/${"g".repeat(30)}/edit`,
  );
  const widths =
    testInfo.project.name === "chromium-mobile" ? [390] : [1024, 1280, 1536];
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await editor.scrollIntoViewIfNeeded();
    await expect(buyer).toBeInViewport();
    await expect(editor).toBeInViewport();
    await page.screenshot({
      path: testInfo.outputPath(`settings-links-${width}.png`),
    });
  }
  await buyer.focus();
  await page.keyboard.press("Tab");
  await expect(editor).toBeFocused();
  await form.fill("not a valid form link");
  await expect(editor).toHaveCount(0);
  await settings.getByRole("button", { name: "Cancel", exact: true }).click();
  expect((await state(request)).calls).toEqual([]);
});

test("decides selected orders together after confirming missing evidence", async ({
  page,
  request,
}, testInfo) => {
  await reset(request);
  await signIn(page);
  await page.goto("/ryd");
  await page
    .getByRole("button", { name: "Upload orders", exact: true })
    .click();
  const upload = page.getByRole("dialog", {
    name: "Upload orders",
    exact: true,
  });
  // Chipply's export, card options and all; 803 has no birthday year.
  await upload.getByLabel("Order CSV", { exact: false }).setInputFiles({
    name: "synthetic-bulk.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      "OrderId,BillFirstName,BillLastName,BillEmail,OrderTotal,Options Detail\r\n" +
        '="801",Ryan,Fixture,ryan.fixture@example.test,36,"[First Name : Ryan] [Last Name : Fixture] [Location : Brooklyn, NY] [Full Birthday : 04/07/1999]"\r\n' +
        '="802",Ryan,Second,second@example.test,36,"[First Name : Ryan] [Last Name : Second] [Location : Chicago] [Full Birthday : 1988-01-02]"\r\n' +
        '="803",Jamie,Perez,gift@example.test,36,"[First Name : Ryan] [Last Name : Pérez] [Location : Cleveland Ohio] [Full Birthday : Dec 3]"\r\n',
    ),
  });
  await upload.getByRole("button", { name: "Upload", exact: true }).click();
  await expect(upload).toHaveCount(0);
  await expect(
    page.getByText("Card unfinished").filter({ visible: true }),
  ).toHaveCount(1);
  await page
    .getByRole("checkbox", { name: "Select all 3", exact: true })
    .check();
  await showSelectionActions(page);
  await page.getByRole("button", { name: "Verify", exact: true }).click();
  const confirm = page.getByRole("dialog", {
    name: "Verify 2 orders?",
    exact: true,
  });
  await expect(confirm).toContainText("1 has nothing on the form.");
  await expect(confirm).toContainText(
    "1 with an unfinished card stays selected.",
  );
  await page.screenshot({
    path: testInfo.outputPath("bulk-review.png"),
    fullPage: true,
  });
  await confirm.getByRole("button", { name: "Verify", exact: true }).click();
  await expect(confirm).toHaveCount(0);
  const saved = await state(request);
  expect(
    saved.orders.map((order: { order_id: string; status: string }) => [
      order.order_id,
      order.status,
    ]),
  ).toEqual([
    ["801", "verified"],
    ["802", "verified"],
    ["803", "pending"],
  ]);
  expect(saved.orders[1]).toMatchObject({
    card_location: "Chicago",
    card_ryan_since: "1988",
  });
  expect(
    saved.calls.filter(
      (call: { name: string }) => call.name === "ryd_review_order",
    ),
  ).toHaveLength(0);
  expect(
    saved.calls.filter(
      (call: { name: string }) => call.name === "ryd_review_orders",
    ),
  ).toHaveLength(1);
  await expect(
    page.getByRole("checkbox", { name: "Select Jamie Perez", exact: true }),
  ).toBeChecked();
});

test("keeps stale bulk reviews selected while saving the remaining orders", async ({
  page,
  request,
}) => {
  await reset(request);
  await signIn(page);
  expect(
    (
      await page.request.post("/api/ryd/imports", {
        multipart: {
          operationId: "00000000-0000-4000-8000-000000000851",
          file: {
            name: "stale-review.csv",
            mimeType: "text/csv",
            buffer: Buffer.from(
              "OrderId,BillFirstName,BillLastName,BillEmail,Options Detail\r\n" +
                '801,Ryan,Fixture,ryan.fixture@example.test,"[First Name : Ryan] [Last Name : Fixture] [Location : Brooklyn] [Full Birthday : 04/07/1999]"\r\n' +
                '802,Ryan,Second,second@example.test,"[First Name : Ryan] [Last Name : Second] [Location : Chicago] [Full Birthday : 1988-01-02]"\r\n',
            ),
          },
        },
      })
    ).ok(),
  ).toBeTruthy();
  await page.goto("/ryd");
  await page
    .getByRole("checkbox", { name: "Select all 2", exact: true })
    .check();
  await showSelectionActions(page);
  await page.getByRole("button", { name: "Verify", exact: true }).click();
  const confirm = page.getByRole("dialog", {
    name: "Verify 2 orders?",
    exact: true,
  });
  await page.route(
    "**/api/ryd/decisions",
    async (route) => {
      await request.post(`${fixtureOrigin}/__ryd/order-revision`, {
        data: { orderId: "802" },
      });
      await route.continue();
    },
    { times: 1 },
  );
  await confirm.getByRole("button", { name: "Verify", exact: true }).click();
  await expect(confirm).toHaveCount(0);
  const saved = await state(request);
  expect(saved.orders.map((order: { status: string }) => order.status)).toEqual(
    ["verified", "pending"],
  );
  expect(
    saved.calls.filter(
      (call: { name: string }) => call.name === "ryd_review_orders",
    ),
  ).toHaveLength(1);
  await expect(
    page.getByRole("checkbox", { name: "Select Ryan Second", exact: true }),
  ).toBeChecked();
  await expect(
    page.getByText(
      "This order changed while you were reviewing it. Refresh and review it again.",
      { exact: true },
    ),
  ).toBeVisible();
});

test("imports an order CSV dropped onto the upload field and refuses other files", async ({
  page,
  request,
}, testInfo) => {
  await reset(request);
  await signIn(page);
  await page.goto("/ryd");
  await page
    .getByRole("button", { name: "Upload orders", exact: true })
    .click();
  const upload = page.getByRole("dialog", {
    name: "Upload orders",
    exact: true,
  });
  await expect(
    upload.getByText("Drag a file here or click to choose", { exact: true }),
  ).toBeVisible();
  // The prompt text changes while dragging, so hold the zone by its input.
  const zone = upload.locator("label:has(input[type=file])");
  const drop = async (name: string, type: string, contents: string) => {
    const dataTransfer = await page.evaluateHandle(
      ([name, type, contents]) => {
        const transfer = new DataTransfer();
        transfer.items.add(new File([contents], name, { type }));
        return transfer;
      },
      [name, type, contents],
    );
    await zone.dispatchEvent("dragenter", { dataTransfer });
    await zone.dispatchEvent("drop", { dataTransfer });
  };
  await drop("orders.xlsx", "application/vnd.ms-excel", "nope");
  await expect(upload.getByRole("alert")).toContainText("That isn't a CSV.");
  await expect(
    upload.getByRole("button", { name: "Upload", exact: true }),
  ).toBeDisabled();
  await drop("synthetic-dropped.csv", "text/csv", csv);
  await expect(
    upload.getByText("synthetic-dropped.csv", { exact: true }),
  ).toBeVisible();
  await expect(upload.getByRole("alert")).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath("dropped-upload.png") });
  await upload.getByRole("button", { name: "Upload", exact: true }).click();
  await expect(upload).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Review Ryan Fixture", exact: true }),
  ).toBeVisible();
  expect(
    (await state(request)).calls.map((call: { name: string }) => call.name),
  ).toEqual(["ryd_import_orders"]);
});

test("cancels selected orders after drafting fulfillment's refund request and the buyers' notice", async ({
  page,
  request,
}, testInfo) => {
  await reset(request);
  await signIn(page);
  expect(
    (
      await page.request.post("/api/ryd/imports", {
        multipart: {
          operationId: "00000000-0000-4000-8000-000000000851",
          file: {
            name: "cancel.csv",
            mimeType: "text/csv",
            buffer: Buffer.from(
              "OrderId,BillFirstName,BillLastName,BillEmail\r\n" +
                "802,Ryan,Second,second@example.test\r\n" +
                "803,Ryan,Third,third@example.test\r\n",
            ),
          },
        },
      })
    ).ok(),
  ).toBeTruthy();
  await page.goto("/ryd");
  await page
    .getByRole("checkbox", { name: "Select all 2", exact: true })
    .check();
  await showSelectionActions(page);
  await page
    .getByRole("button", { name: "Cancel orders", exact: true })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Cancel 2 orders",
    exact: true,
  });
  const request_ = dialog.getByRole("region", {
    name: "1. Ask fulfillment to cancel and refund",
    exact: true,
  });
  await expect(request_).toContainText("To fulfillment@example.test");
  await expect(request_).toContainText(
    "802 · Ryan Second (second@example.test)",
  );
  const fulfillmentDraft = decodeURIComponent(
    (await request_
      .getByRole("link", { name: "Open draft", exact: true })
      .getAttribute("href"))!,
  );
  expect(fulfillmentDraft).toMatch(
    /^mailto:fulfillment@example\.test\?subject=RY-D orders to cancel and refund: 2/,
  );
  const buyers = dialog.getByRole("region", {
    name: "2. Tell the buyers: nothing sent",
    exact: true,
  });
  const buyerDraft = decodeURIComponent(
    (await buyers
      .getByRole("link", { name: "Open draft", exact: true })
      .getAttribute("href"))!,
  );
  expect(buyerDraft).toMatch(
    /^mailto:\?bcc=second@example\.test,third@example\.test&subject=Your RY-D order has been cancelled and refunded/,
  );
  await page.screenshot({
    path: testInfo.outputPath("cancel-orders.png"),
    fullPage: true,
  });
  expect(
    (await state(request)).orders.map(
      (order: { status: string }) => order.status,
    ),
  ).toEqual(["pending", "pending"]);
  await dialog
    .getByRole("button", { name: "Mark 2 orders cancelled", exact: true })
    .click();
  await expect(dialog).toHaveCount(0);
  expect(
    (await state(request)).orders.map(
      (order: { status: string }) => order.status,
    ),
  ).toEqual(["rejected", "rejected"]);
  await page.goto("/ryd?status=rejected");
  await expect(
    page.getByRole("button", { name: "Review Ryan Second", exact: true }),
  ).toBeVisible();
  await expect(
    page.locator("tbody tr", { hasText: "Ryan Second" }),
  ).toContainText("Cancelled");
});

test("emails every selected pending buyer in one Bcc draft and marks them contacted", async ({
  page,
  request,
}) => {
  await reset(request);
  await signIn(page);
  await page.goto("/ryd");
  await page
    .getByRole("button", { name: "Upload orders", exact: true })
    .click();
  const upload = page.getByRole("dialog", {
    name: "Upload orders",
    exact: true,
  });
  await upload.getByLabel("Order CSV", { exact: false }).setInputFiles({
    name: "synthetic-pending.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      "OrderId,BillFirstName,BillLastName,BillEmail\r\n" +
        "802,Ryan,Second,second@example.test\r\n" +
        "803,Ryan,Third,third@example.test\r\n",
    ),
  });
  await upload.getByRole("button", { name: "Upload", exact: true }).click();
  await expect(upload).toHaveCount(0);
  await page.goto("/ryd?status=pending");
  await page
    .getByRole("checkbox", { name: "Select all 2", exact: true })
    .check();
  await showSelectionActions(page);
  await page
    .getByRole("button", { name: "Email selected (2)", exact: true })
    .click();
  const remind = page.getByRole("dialog", {
    name: "Email 2 selected",
    exact: true,
  });
  const draft = remind.getByRole("link", { name: "Open draft", exact: true });
  await expect(draft).toHaveCount(1);
  const href = decodeURIComponent((await draft.getAttribute("href"))!);
  expect(href).toMatch(/^mailto:\?bcc=/);
  expect(href).toContain("second@example.test");
  expect(href).toContain("third@example.test");
  expect(href).toContain("One quick step before we make your RY-D");
  await remind
    .getByRole("button", { name: "Close dialog", exact: true })
    .click();
  await expect(remind).toHaveCount(0);

  await page
    .getByRole("button", { name: "Mark contacted", exact: true })
    .click();
  const contacted = page.getByRole("dialog", {
    name: "Mark 2 contacted",
    exact: true,
  });
  await expect(contacted.getByRole("link", { name: "Open draft" })).toHaveCount(
    0,
  );
  // A single group confirms from the footer, and recording it closes the dialog.
  await contacted
    .getByRole("button", { name: "Mark contacted", exact: true })
    .click();
  await expect(contacted).toHaveCount(0);
  await expect(
    page.getByText(/^Last contacted /).filter({ visible: true }),
  ).toHaveCount(2);
  const saved = await state(request);
  expect(
    saved.calls.filter(
      (call: { name: string }) => call.name === "ryd_record_reminders",
    ),
  ).toHaveLength(1);
});

test.describe("weekly upload reminder", () => {
  test.use({ locale: "de-DE", timezoneId: "Asia/Tokyo" });

  test("saves the weekly upload reminder without an upload-day callout", async ({
    page,
    request,
  }, testInfo) => {
    const hydrationErrors: string[] = [];
    const recordHydrationError = (message: string) => {
      if (/hydration|hydrating|react\.dev\/errors\/418/i.test(message))
        hydrationErrors.push(message);
    };
    page.on("pageerror", (error) => recordHydrationError(error.message));
    page.on("console", (message) => recordHydrationError(message.text()));
    await reset(request);
    await signIn(page);
    await page.goto("/ryd");
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    const settings = page.getByRole("dialog", {
      name: "RY-D settings",
      exact: true,
    });
    await settings
      .getByRole("checkbox", { name: "Weekly upload reminder", exact: false })
      .check();
    await settings.getByRole("button", { name: "Day", exact: false }).click();
    await page.getByRole("option", { name: "Wednesday", exact: true }).click();
    await settings.getByRole("button", { name: "Time", exact: false }).click();
    await page.getByRole("option", { name: "9 AM", exact: true }).click();
    const widths =
      testInfo.project.name === "chromium-mobile" ? [390] : [1024, 1280, 1536];
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await settings
        .getByRole("button", { name: "Time", exact: false })
        .scrollIntoViewIfNeeded();
      await page.screenshot({
        path: testInfo.outputPath(`reminder-settings-${width}.png`),
      });
    }
    await settings
      .getByRole("button", { name: "Save settings", exact: true })
      .click();
    await expect(settings).toHaveCount(0);
    const queue = await (await page.request.get("/api/ryd")).json();
    expect(queue.settings.uploadReminder).toEqual({
      enabled: true,
      weekday: 3,
      hour: 9,
    });
    const banner = page
      .getByRole("status")
      .filter({ hasText: "It's upload day." });
    await expect(banner).toHaveCount(0);
    await page.reload();
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await expect(
      settings.getByRole("heading", { name: "RY-D settings", exact: true }),
    ).toBeVisible();
    await settings.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(settings).toHaveCount(0);
    await expect(banner).toHaveCount(0);
    expect(hydrationErrors).toEqual([]);
    await page.screenshot({
      path: testInfo.outputPath("upload-reminder-settings-saved.png"),
    });
  });
});

test("disabled instances hide the page and RY-D APIs", async ({
  page,
  request,
}) => {
  await reset(request, { enabled: false });
  await signIn(page);
  await expectMissingPage(page, "/ryd");
  expect((await page.request.get("/api/ryd")).status()).toBe(404);
  expect(
    (
      await page.request.patch("/api/ryd/settings", {
        data: { fulfillmentEmail: "other@example.test" },
      })
    ).status(),
  ).toBe(404);
  expect((await state(request)).calls).toEqual([]);
  expect((await state(request)).tableRequests).toEqual([]);
});

test("anonymous visitors cannot read, export, confirm, or change settings", async ({
  page,
  request,
}) => {
  await reset(request);
  await page.goto("/ryd");
  await expect(page).toHaveURL(/\/login$/);
  expect((await page.request.get("/api/ryd")).status()).toBe(401);
  expect(
    (
      await page.request.post("/api/ryd/batches", {
        data: { orderIds: ["801"] },
      })
    ).status(),
  ).toBe(401);
  expect(
    (
      await page.request.patch("/api/ryd/settings", {
        data: { fulfillmentEmail: "other@example.test" },
      })
    ).status(),
  ).toBe(401);
  expect((await state(request)).calls).toEqual([]);
  expect((await state(request)).tableRequests).toEqual([]);
});

test("denied members cannot reach RY-D data or settings", async ({
  page,
  request,
}) => {
  await reset(request, { role: "denied" });
  await signIn(page);
  await expectMissingPage(page, "/ryd");
  expect((await page.request.get("/api/ryd")).status()).toBe(403);
  expect(
    (
      await page.request.patch("/api/ryd/settings", {
        data: { fulfillmentEmail: "other@example.test" },
      })
    ).status(),
  ).toBe(403);
  expect((await state(request)).calls).toEqual([]);
  expect((await state(request)).tableRequests).toEqual([]);
});

test("a partner guest lands on RY-D with only its navigation", async ({
  page,
  request,
}, testInfo) => {
  await reset(request, { role: "partner" });
  await signIn(page);
  // The page streams behind its loading boundary, so the redirect arrives as a
  // client navigation that can supersede, and abort, the original load.
  for (const path of ["/", "/board"]) {
    await page.goto(path).catch(() => undefined);
    await expect(page).toHaveURL(/\/ryd$/);
  }
  if (testInfo.project.name.includes("mobile"))
    await page.getByRole("button", { name: "Open navigation" }).click();
  const nav = page
    .getByRole("navigation", { name: "Main navigation" })
    .filter({ visible: true });
  await expect(
    nav.getByRole("link", { name: "RY-D Verification" }),
  ).toBeVisible();
  for (const name of ["Dashboard", "Tasks", "Activity"])
    await expect(nav.getByRole("link", { name, exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "New task" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "New task" })).toHaveCount(0);
  // The queue is theirs; what it reads from and who it emails are not.
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Settings", exact: true }),
  ).toHaveCount(0);
  expect(
    (
      await page.request.patch("/api/ryd/settings", {
        data: { fulfillmentEmail: "partner@example.test" },
      })
    ).status(),
  ).toBe(403);
});

test("a partner downloads selected cards without moving them", async ({
  page,
  request,
}) => {
  await reset(request, { role: "partner" });
  await signIn(page);
  // Signing in lands on the dashboard, which sends a partner to RY-D.
  await expect(page).toHaveURL(/\/ryd$/);
  await page
    .getByRole("button", { name: "Upload orders", exact: true })
    .click();
  const upload = page.getByRole("dialog", {
    name: "Upload orders",
    exact: true,
  });
  // Chipply's export: Windows-1252 bytes, Excel text wrappers, and a gift.
  const header =
    "OrderId,BillFirstName,BillLastName,BillEmail,Options Detail\r\n";
  const row =
    '="607227",Jamie,Perez,ryan.fixture@example.test,"[First Name : Ryan] [Last Name : P\u00e9rez] [Location : Cleveland Ohio] [Full Birthday : 07/14/76]"\r\n';
  await upload.getByLabel("Order CSV", { exact: false }).setInputFiles({
    name: "chipply.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(header + row, "latin1"),
  });
  await upload.getByRole("button", { name: "Upload", exact: true }).click();
  await expect(upload).toHaveCount(0);

  // A two-digit birthday leaves the year blank until someone accepts it.
  const cardWarning = page.getByRole("img", { name: /^Card needs Ryan since/ });
  await expect(cardWarning).toBeVisible();
  await page.getByRole("button", { name: "Card", exact: false }).click();
  await page
    .getByRole("option", { name: "Missing a line (1)", exact: true })
    .click();
  await expect(page).toHaveURL(/[?&]card=unfinished/);
  await expect(
    page.getByRole("checkbox", { name: "Select Jamie Perez", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Review Jamie Perez", exact: true })
    .click();
  const review = page.getByRole("dialog");
  await expect(review.getByLabel("Last name", { exact: false })).toHaveValue(
    "Pérez",
  );
  await expect(review.getByText("Birthday as entered: 07/14/76")).toBeVisible();
  await review.getByRole("button", { name: "Use 1976", exact: true }).click();
  await review.getByRole("button", { name: "Verify", exact: true }).click();
  await expect(review).toHaveCount(0);

  // Finished, so the card filter no longer lists it.
  await page.goto("/ryd?status=verified&card=unfinished");
  await expect(
    page.getByRole("checkbox", { name: "Select Jamie Perez", exact: true }),
  ).toHaveCount(0);
  await page.goto("/ryd?status=verified");
  await expect(cardWarning).toHaveCount(0);
  await page
    .getByRole("checkbox", { name: "Select Jamie Perez", exact: true })
    .check();
  await showSelectionActions(page);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page
      .getByRole("button", { name: "Download cards CSV (1)", exact: true })
      .click(),
  ]);
  expect(download.suggestedFilename()).toMatch(
    /^ry-d-cards-\d{4}-\d{2}-\d{2}\.csv$/,
  );
  const contents = Buffer.concat(
    await (await download.createReadStream()).toArray(),
  ).toString("utf8");
  expect(contents).toBe(
    '\uFEFFOrder ID#,First & Last,Location,Date\r\n607227,Ryan Pérez,"Cleveland, OH",1976\r\n',
  );
  // Downloading is read-only: the order stays ready to send.
  expect((await state(request)).orders[0]).toMatchObject({
    order_id: "607227",
    cleared_batch_id: null,
    production_sent_at: null,
  });
  await expect(
    page.getByRole("button", { name: "Ready to send 1", exact: true }),
  ).toBeVisible();
});

for (const role of ["operator", "owner"])
  test(`${role} can save RY-D settings through the page authority`, async ({
    page,
    request,
  }) => {
    await reset(request, { role });
    await signIn(page);
    await page.goto("/ryd");
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    const settings = page.getByRole("dialog", {
      name: "RY-D settings",
      exact: true,
    });
    await settings
      .getByLabel("Fulfillment email", { exact: false })
      .fill(`${role}@example.test`);
    await settings
      .getByRole("button", { name: "Save settings", exact: true })
      .click();
    await expect(settings).toHaveCount(0);
    expect((await page.request.get("/api/ryd")).ok()).toBeTruthy();
    expect(
      (await (await page.request.get("/api/ryd")).json()).settings
        .fulfillmentEmail,
    ).toBe(`${role}@example.test`);
    if (role === "operator") {
      await expectMissingPage(page, "/admin/settings");
    }
  });
