import { expect, test } from "@playwright/test";
import { screenshotPath } from "./fixtures/screenshots";

for (const viewport of [
  { width: 390, height: 844 },
  { width: 1024, height: 768 },
  { width: 1280, height: 900 },
  { width: 1536, height: 960 },
  { width: 1280, height: 600 },
]) {
  test(`product gallery stays compact and reachable at ${viewport.width}×${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/products/name-tag-shirt");
    // Header controls stay clickable above the gallery.
    const headerControl = page.getByRole("button", { name: /^Cart with/ });
    await expect(headerControl).toHaveCSS("pointer-events", "auto");
    const gallery = page.getByRole("region", { name: "Product gallery" });
    const strip = gallery.getByRole("group", { name: "Product photos" });
    const photos = strip.getByRole("button");
    await expect(photos.first()).toHaveAttribute("aria-pressed", "true");
    const photoCount = await photos.count();
    const groups = strip.getByRole("group");
    // Only the chosen style's photos appear; each fixture style comes in one color.
    await expect(groups).toHaveCount(1);
    for (const label of ["Ryan"]) {
      const group = strip.getByRole("group", {
        name: `${label} photos`,
        exact: true,
      });
      await expect(group.getByText(label, { exact: true })).toHaveCount(1);
      // Only the strip scrolls; a design's photos never scroll inside their frame.
      expect(
        await group.evaluate(
          (element) => element.scrollWidth <= element.clientWidth,
        ),
      ).toBe(true);
    }
    const rows = await photos.evaluateAll(
      (buttons) =>
        new Set(buttons.map((button) => button.getBoundingClientRect().top))
          .size,
    );
    expect(rows).toBe(1);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);

    // The breadcrumbs ride above the gallery, so their shared column is what sticks.
    const column = gallery.locator("..");
    if (viewport.width >= 1024) {
      await expect(column).toHaveCSS("position", "sticky");
      const bounds = await column.boundingBox();
      expect(bounds!.height + 112).toBeLessThan(viewport.height);
      const details = await page
        .getByRole("heading", { name: "Name Tag Shirt", exact: true })
        .locator("..")
        .boundingBox();
      if (details!.height > bounds!.height + 2) {
        // Scroll within the available right-column content, keeping the sticky
        // column clear of the site header. Short descriptions need no sticky interval.
        const top = bounds!.y - 112 + (details!.height - bounds!.height) / 2;
        await page.evaluate(
          (top) => window.scrollTo({ top, behavior: "instant" }),
          top,
        );
        await expect
          .poll(async () => (await column.boundingBox())!.y)
          .toBeCloseTo(112, 0);
      }
    } else {
      await expect(column).toHaveCSS("position", "static");
    }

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
