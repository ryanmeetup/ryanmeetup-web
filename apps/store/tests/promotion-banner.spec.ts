import { expect, test } from "@playwright/test";
import { currentPromotion } from "../lib/promotion";

for (const width of [390, 1280]) {
  test(`the sale banner can be dismissed for good at ${width}px`, async ({
    page,
  }) => {
    const sale = currentPromotion;
    test.skip(!sale, "No sale is configured");
    if (!sale) return;
    // While the sale runs, so the browser's clock keeps the banner up whatever today is.
    await page.clock.setFixedTime(Date.parse(sale.startsAt) + 60_000);
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const banner = page.getByRole("complementary", {
      name: `${sale.name} sale`,
      exact: true,
    });
    const shopAll = banner.getByRole("link", { name: "Shop all", exact: true });
    const dismiss = banner.getByRole("button", {
      name: `Dismiss ${sale.name} banner`,
      exact: true,
    });
    const hero = page.getByRole("region", {
      name: "Ryan Meetup merch",
      exact: true,
    });
    await expect(shopAll).toBeVisible();
    await expect(dismiss).toBeVisible();
    await dismiss.click();
    await expect(banner).toHaveCount(0);
    await page.reload();
    // Closing the banner quiets it, not the sale: a takeover hero still carries it.
    if (sale.takeover)
      await expect(
        hero.getByRole("heading", { name: sale.name, level: 1 }),
      ).toBeVisible();
    await expect(banner).toHaveCount(0);
  });
}
