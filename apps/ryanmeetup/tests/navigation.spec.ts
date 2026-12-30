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
  await page.getByRole("button", { name: "Open menu" }).click();
  const drawer = page.getByRole("dialog");
  await drawer.getByRole("button", { name: /Get Involved/ }).click();
  await expect(
    drawer.getByRole("link", { name: "Partner With Us", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    drawer.getByRole("link", { name: "Sponsors", exact: true }),
  ).not.toHaveAttribute("aria-current", "page");
});

test("the header marks the menu a sub-page belongs to", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const [path, current, other] of [
    ["/sponsors/partnerships", "Get Involved", "Community"],
    ["/events/all", "Community", "Get Involved"],
  ]) {
    await page.goto(path);
    await expect(
      page.getByRole("button", { name: current, exact: true }),
    ).toHaveAttribute("aria-current", "true");
    await expect(
      page.getByRole("button", { name: other, exact: true }),
    ).not.toHaveAttribute("aria-current", "true");
  }
});
