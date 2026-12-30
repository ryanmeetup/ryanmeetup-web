import { expect, test } from "@playwright/test";

test("header menus open by hover and keyboard, and Escape closes them", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1536, height: 900 });
  await page.goto("/about");
  const navigation = page.getByRole("navigation", {
    name: "Main navigation",
    exact: true,
  });
  const apparel = navigation.getByRole("button", {
    name: "Apparel",
    exact: true,
  });
  const firstLink = page.getByRole("link", { name: /^T-Shirts/ });
  await apparel.hover();
  await expect(firstLink).toBeVisible();
  await apparel.press("Escape");
  await expect(firstLink).toHaveCount(0);

  await page.mouse.move(0, 400);
  await navigation.getByRole("link", { name: "About", exact: true }).focus();
  await page.keyboard.press("Tab");
  await expect(apparel).toBeFocused();
  await apparel.press("Enter");
  await expect(firstLink).toBeVisible();
  await apparel.press("Tab");
  await expect(firstLink).toBeFocused();
  await apparel.press("Escape");
  await expect(firstLink).toHaveCount(0);
});
