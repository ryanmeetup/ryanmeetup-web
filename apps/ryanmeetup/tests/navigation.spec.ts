import { expect, test } from "@playwright/test";

// Skip the Bryan check, which would otherwise cover the page.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("bryanCheck", "true"));
});

test("the mobile menu opens a drawer with the call to action and nested routes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/about");

  await page.getByRole("button", { name: "Open menu" }).click();
  const drawer = page.getByRole("dialog");
  await expect(
    drawer.getByRole("link", { name: "Donate" }).first(),
  ).toBeVisible();

  await drawer.getByRole("button", { name: /Community/ }).click();
  await expect(drawer.getByRole("link", { name: /About/ })).toHaveAttribute(
    "aria-current",
    "page",
  );

  await drawer.getByRole("button", { name: "Close menu" }).click();
  await expect(drawer).toBeHidden();
});

test("the desktop header keeps the wordmark, the call to action and the theme toggle", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/about");

  // The site shell sits inside <main>, so the header is not a banner landmark.
  const header = page.locator("header");
  await expect(
    header.getByRole("link", { name: /RYAN/ }).first(),
  ).toHaveAttribute("href", "/");
  await expect(header.getByRole("link", { name: "Donate" })).toBeVisible();
  await expect(header.getByRole("button", { name: "Open menu" })).toBeHidden();
  await expect(
    header.getByRole("button", { name: "Toggle color theme" }),
  ).toBeVisible();
});
