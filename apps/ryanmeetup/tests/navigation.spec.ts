import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

// Skip the Bryan check, which would otherwise cover the page.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("bryanCheck", "true"));
});

/** Opens the drawer and one of its sections. */
const openMenuSection = async (page: Page, name: RegExp) => {
  const drawer = page.getByRole("dialog");
  const section = drawer.getByRole("button", { name });
  // A tap before the page is interactive does nothing, so tap until it opens.
  await expect(async () => {
    await page
      .getByRole("button", { name: "Open menu" })
      .click({ timeout: 1_000 });
    await expect(section).toBeVisible({ timeout: 1_000 });
  }).toPass();
  await section.click();
  return drawer;
};

test("the mobile menu leads to a nested page and closes", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/contact");
  const drawer = await openMenuSection(page, /Community/);
  await drawer.getByRole("link", { name: /About/ }).click();
  await expect(page).toHaveURL("/about");
  await expect(drawer).toHaveCount(0);
});

test("the header sends brands to the partnerships page", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/about");
  await page
    .getByRole("link", { name: "Partner with us", exact: true })
    .click();
  await expect(page).toHaveURL(/\/sponsors\/partnerships$/);
});

test("the mobile menu marks only the page you are on", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/sponsors/partnerships");
  const drawer = await openMenuSection(page, /Get Involved/);
  await expect(
    drawer.getByRole("link", { name: "Partner With Us", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    drawer.getByRole("link", { name: "Sponsors", exact: true }),
  ).not.toHaveAttribute("aria-current", "page");
});

for (const { path, section } of [
  { path: "/about", section: "Community" },
  { path: "/events/all", section: "Community" },
  { path: "/events/upcoming", section: "Community" },
  { path: "/chapters/new-york", section: "Community" },
  { path: "/sponsors", section: "Get Involved" },
  { path: "/sponsors/partnerships", section: "Get Involved" },
  { path: "/map", section: "Map" },
]) {
  test(`the header marks ${section} as current on ${path}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(path);

    const current = page.locator("header nav [aria-current]");
    await expect(current).toHaveCount(1);
    await expect(current).toHaveText(section);
  });
}
