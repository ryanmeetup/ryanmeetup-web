import { expect } from "@playwright/test";
import { test } from "./test";
import {
  DEMO_PREVIEW_COOKIE,
  DEMO_PREVIEW_VALUE,
} from "../../lib/demo-preview";

test.beforeEach(async ({ page, baseURL }) => {
  await page.context().addCookies([
    {
      name: DEMO_PREVIEW_COOKIE,
      value: DEMO_PREVIEW_VALUE,
      url: baseURL ?? "http://127.0.0.1:3100",
    },
  ]);
});

test("tag category sections collapse independently and preserve selections", async ({
  page,
}, testInfo) => {
  await page.goto("/board");
  await page.waitForLoadState("networkidle");
  const filters = page.getByRole("button", { name: /^Filters/ });
  await filters.click();
  const tags = page.getByRole("button", { name: /^Tags / });
  await tags.click();
  const panel = page.locator(
    `[id="${await tags.getAttribute("aria-controls")}"]`,
  );
  const operations = panel.getByRole("button", {
    name: "Operations",
    exact: true,
  });
  const product = panel.getByRole("button", {
    name: "Product / Tools",
    exact: true,
  });
  await expect(operations).toHaveAttribute("aria-expanded", "true");
  await expect(product).toHaveAttribute("aria-expanded", "true");
  await panel
    .getByRole("button", { name: "Include Operations: Chicago", exact: true })
    .click();
  await panel
    .getByRole("button", { name: "Exclude Product / Tools: Bug", exact: true })
    .click();
  await operations.focus();
  await operations.press("Space");
  await expect(operations).toHaveAttribute("aria-expanded", "false");
  const operationOptions = page.locator(
    `[id="${await operations.getAttribute("aria-controls")}"]`,
  );
  await expect(operationOptions).toHaveAttribute("aria-hidden", "true");
  await expect(operationOptions.locator("[inert]")).toHaveCount(1);
  await expect(
    panel.getByRole("button", { name: /Operations: Chicago$/ }),
  ).toHaveCount(0);
  await expect(product).toHaveAttribute("aria-expanded", "true");
  await expect(
    panel.getByRole("button", {
      name: "Stop excluding Product / Tools: Bug",
      exact: true,
    }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(tags).toContainText("1 included · 1 excluded");
  await product.click();
  await expect(product).toHaveAttribute("aria-expanded", "false");
  await operations.click();
  await expect(
    panel.getByRole("button", {
      name: "Stop including Operations: Chicago",
      exact: true,
    }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(product).toHaveAttribute("aria-expanded", "false");

  for (const width of [390, 1024, 1280, 1536]) {
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width, height: 900 });
    if (width < 640)
      await expect(filters).toHaveAttribute("aria-expanded", "false");
    if ((await filters.getAttribute("aria-expanded")) === "false")
      await filters.click();
    await tags.click();
    await product.click();
    await product.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(product).toBeFocused();
    for (const dark of [true, false]) {
      await page.evaluate(
        (enabled) => document.documentElement.classList.toggle("dark", enabled),
        dark,
      );
      await expect
        .poll(() =>
          panel.evaluate(
            (element) => element.scrollWidth <= element.clientWidth,
          ),
        )
        .toBe(true);
      await panel.screenshot({
        animations: "disabled",
        path: testInfo.outputPath(
          `tags-${width}-${dark ? "dark" : "light"}.png`,
        ),
      });
    }
  }
});

for (const path of ["/board", "/activity"]) {
  test(`project filter sections toggle independently on ${path}`, async ({
    page,
  }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: /^Filters/ }).click();
    const project = page
      .locator("main")
      .getByRole("button", { name: /^Project / });
    await project.click();
    const panel = page.locator(
      `[id="${await project.getAttribute("aria-controls")}"]`,
    );
    const favorites = panel.getByRole("button", {
      name: "Favorites",
      exact: true,
    });
    const projects = panel.getByRole("button", {
      name: "Projects",
      exact: true,
    });
    await expect(favorites).toHaveAttribute("aria-expanded", "true");
    await expect(projects).toHaveAttribute("aria-expanded", "true");
    await favorites.click();
    await expect(favorites).toHaveAttribute("aria-expanded", "false");
    await expect(
      panel.getByRole("button", {
        name: "Include Favorites: Website Refresh",
        exact: true,
      }),
    ).toHaveCount(0);
    await expect(
      panel.getByRole("button", {
        name: "Include No project",
        exact: true,
      }),
    ).toBeVisible();
    await projects.click();
    await favorites.click();
    await expect(projects).toHaveAttribute("aria-expanded", "false");
    await expect(
      panel.getByRole("button", {
        name: "Include Favorites: Website Refresh",
        exact: true,
      }),
    ).toBeVisible();
  });
}
