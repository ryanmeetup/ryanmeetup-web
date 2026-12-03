import { expect, test } from "@playwright/test";
import { screenshotPath } from "./fixtures/screenshots";

for (const viewport of [
  { width: 390, height: 844 },
  { width: 1024, height: 768 },
  { width: 1280, height: 900 },
  { width: 1536, height: 960 },
  { width: 1280, height: 600 },
]) {
  test(`product gallery fits the page and reaches every photo at ${viewport.width}×${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/products/name-tag-shirt");
    const gallery = page.getByRole("region", { name: "Product gallery" });
    const strip = gallery.getByRole("group", { name: "Product photos" });
    const photos = strip.getByRole("button");
    await expect(photos.first()).toHaveAttribute("aria-pressed", "true");
    const photoCount = await photos.count();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);

    await gallery
      .getByRole("button", { name: "Previous photo", exact: true })
      .click();
    await expect(gallery.getByRole("status")).toHaveText(
      `Photo ${photoCount} of ${photoCount}`,
    );
    const selected = strip.locator('[aria-pressed="true"]');
    await expect(selected).toHaveCount(1);
    await expect
      .poll(() =>
        selected.evaluate((button) => {
          const photoBounds = button.getBoundingClientRect();
          const containers = [
            button.parentElement!,
            button.closest('[aria-label="Product photos"]')!,
          ];
          return containers.every((container) => {
            const bounds = container.getBoundingClientRect();
            return (
              photoBounds.left >= bounds.left &&
              photoBounds.right <= bounds.right + 1
            );
          });
        }),
      )
      .toBe(true);
    await expect(
      page.getByRole("button", { name: "Choose a size", exact: true }),
    ).toBeDisabled();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.screenshot({
      path: screenshotPath(
        `store-product-${viewport.width}-${viewport.height}.png`,
      ),
      fullPage: true,
    });
  });
}
