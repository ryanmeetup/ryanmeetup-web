import { expect, test } from "@playwright/test";
import { clickUntil } from "./support/click-until";

// Skip the Bryan check, which would otherwise cover the page.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("bryanCheck", "true"));
});

test("the mobile menu opens a drawer with the call to action and nested routes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/about");

  const drawer = page.getByRole("dialog");
  await clickUntil(page.getByRole("button", { name: "Open menu" }), () =>
    expect(drawer.getByRole("button", { name: "Close menu" })).toBeVisible(),
  );
  await expect(
    drawer.getByRole("link", { name: "Partner with us", exact: true }),
  ).toBeVisible();

  await drawer.getByRole("button", { name: /Community/ }).click();
  await expect(drawer.getByRole("link", { name: /About/ })).toHaveAttribute(
    "aria-current",
    "page",
  );

  await drawer.getByRole("button", { name: "Close menu" }).click();
  await expect(drawer).toBeHidden();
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
  const drawer = page.getByRole("dialog");
  await clickUntil(page.getByRole("button", { name: "Open menu" }), () =>
    expect(drawer.getByRole("button", { name: "Close menu" })).toBeVisible(),
  );
  await drawer.getByRole("button", { name: /Get Involved/ }).click();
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
