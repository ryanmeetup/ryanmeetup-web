import { expect, test } from "@playwright/test";

for (const viewport of [
  { width: 390, height: 844 },
  { width: 1280, height: 600 },
]) {
  test(`product gallery reaches every photo without sideways scrolling at ${viewport.width}×${viewport.height}`, async ({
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
    await expect(selected).toBeInViewport({ ratio: 1 });
    await expect(
      page.getByRole("button", { name: "Choose a size", exact: true }),
    ).toBeDisabled();
  });
}
