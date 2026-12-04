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
      name: "Remove filter: Exclude tags: Product / Tools: Bug",
      exact: true,
    }),
  ).toBeVisible();
  expect(new URL(page.url()).searchParams.get("tags")).toBeNull();
  await chips
    .getByRole("button", { name: "Clear filters", exact: true })
    .click();
  await expect(chips).toHaveCount(0);
});

for (const path of ["/board", "/activity"]) {
  test(`active filters share labels and clear individually on ${path}`, async ({
    page,
  }, testInfo) => {
    const projectParam = path === "/activity" ? "projects" : "project";
    await page.goto(
      `${path}?${projectParam}=none&excludeProjects=Website%20Refresh,Fall%20Launch`,
    );
    const chips = page.getByRole("group", {
      name: "Active filters",
      exact: true,
    });
    const excluded = chips.getByRole("group", {
      name: "Exclude project",
      exact: true,
    });
    const included = chips.getByRole("group", { name: "Project", exact: true });
    await expect(
      excluded.getByText("Exclude project:", { exact: true }),
    ).toHaveCount(1);
    await expect(excluded.getByRole("button")).toHaveText([
      "Website Refresh",
      "Fall Launch",
    ]);
    await expect(included.getByRole("button")).toHaveText(["No project"]);
    const filters = page.getByRole("button", { name: /^Filters/ });
    await expect(filters).toHaveAttribute("aria-expanded", "false");

    for (const width of [390, 1024, 1280, 1536]) {
      await page.setViewportSize({ width, height: 900 });
      for (const dark of [true, false]) {
        await page.evaluate(
          (enabled) =>
            document.documentElement.classList.toggle("dark", enabled),
          dark,
        );
        await expect
          .poll(() => chips.evaluate((el) => el.scrollWidth <= el.clientWidth))
          .toBe(true);
        await chips.screenshot({
          animations: "disabled",
          path: testInfo.outputPath(
            `grouped-${width}-${dark ? "dark" : "light"}.png`,
          ),
        });
      }
    }

    await excluded
      .getByRole("button", {
        name: "Remove filter: Exclude project: Website Refresh",
        exact: true,
      })
      .press("Enter");
    await expect(excluded.getByRole("button")).toHaveText(["Fall Launch"]);
    expect(new URL(page.url()).searchParams.get("excludeProjects")).toBe(
      "Fall Launch",
    );
    await excluded
      .getByRole("button", {
        name: "Remove filter: Exclude project: Fall Launch",
        exact: true,
      })
      .click();
    await expect(excluded).toHaveCount(0);
    await expect(included.getByRole("button")).toHaveText(["No project"]);
    expect(new URL(page.url()).searchParams.get("excludeProjects")).toBeNull();
    await chips
      .getByRole("button", { name: "Clear filters", exact: true })
      .click();
    await expect(chips).toHaveCount(0);
  });
}
