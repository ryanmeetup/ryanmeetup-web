import { expect, test } from "@playwright/test";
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

test("filter search finds collapsed sections without changing the board search", async ({
  page,
}) => {
  await page.goto("/board?q=launch");
  await page.getByRole("button", { name: /^Filters/ }).click();
  const tags = page.getByRole("button", { name: /^Tags / });
  await tags.click();
  const panel = page.locator(
    `[id="${await tags.getAttribute("aria-controls")}"]`,
  );
  await panel
    .getByRole("button", { name: "Product / Tools", exact: true })
    .click();
  const search = panel.getByRole("textbox", {
    name: "Search tags options",
    exact: true,
  });
  await search.fill("Bug");
  await expect(
    panel.getByRole("button", {
      name: "Include Product / Tools: Bug",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    panel.getByRole("button", {
      name: "Include Operations: Chicago",
      exact: true,
    }),
  ).toHaveCount(0);
  await panel
    .getByRole("button", { name: "Include Product / Tools: Bug", exact: true })
    .click();
  expect(new URL(page.url()).searchParams.get("q")).toBe("launch");
  await search.fill("Operations");
  await expect(
    panel.getByRole("button", {
      name: "Include Operations: Chicago",
      exact: true,
    }),
  ).toBeVisible();
  await search.fill("no such option");
  await expect(
    panel.getByText("No matching options.", { exact: true }),
  ).toBeVisible();
});

test("active chips and section counts survive collapsed filters", async ({
  page,
}, testInfo) => {
  await page.goto("/board");
  const filters = page.getByRole("button", { name: /^Filters/ });
  await filters.click();
  const tags = page.getByRole("button", { name: /^Tags / });
  await tags.click();
  const panel = page.locator(
    `[id="${await tags.getAttribute("aria-controls")}"]`,
  );
  await panel
    .getByRole("button", { name: "Include Operations: Chicago", exact: true })
    .click();
  await panel
    .getByRole("button", { name: "Exclude Product / Tools: Bug", exact: true })
    .click();
  const section = panel.getByRole("button", {
    name: "Product / Tools",
    exact: true,
  });
  await section.click();
  await expect(section).toHaveAccessibleDescription("1 excluded");
  await page.keyboard.press("Escape");
  await filters.click();
  const chips = page.getByRole("group", {
    name: "Active filters",
    exact: true,
  });
  await expect(chips).toBeVisible();
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const dark of [true, false]) {
      await page.evaluate(
        (enabled) => document.documentElement.classList.toggle("dark", enabled),
        dark,
      );
      await expect
        .poll(() =>
          chips.evaluate(
            (element) => element.scrollWidth <= element.clientWidth,
          ),
        )
        .toBe(true);
      await chips.screenshot({
        animations: "disabled",
        path: testInfo.outputPath(
          `chips-${width}-${dark ? "dark" : "light"}.png`,
        ),
      });
    }
  }
  await chips
    .getByRole("button", {
      name: "Remove filter: Tags: Operations: Chicago",
      exact: true,
    })
    .click();
  await expect(
    chips.getByRole("button", {
      name: "Remove filter: Exclude Tags: Product / Tools: Bug",
      exact: true,
    }),
  ).toBeVisible();
  expect(new URL(page.url()).searchParams.get("tags")).toBeNull();
  await chips
    .getByRole("button", { name: "Clear filters", exact: true })
    .click();
  await expect(chips).toHaveCount(0);
});
