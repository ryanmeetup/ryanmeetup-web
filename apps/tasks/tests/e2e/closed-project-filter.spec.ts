import { expect } from "@playwright/test";
import { test } from "./test";
import {
  DEMO_PREVIEW_COOKIE,
  DEMO_PREVIEW_VALUE,
} from "../../lib/demo-preview";

test("closed projects start collapsed and keep include/exclude selections", async ({
  page,
  baseURL,
}, testInfo) => {
  await page.context().addCookies([
    {
      name: DEMO_PREVIEW_COOKIE,
      value: DEMO_PREVIEW_VALUE,
      url: baseURL ?? "http://127.0.0.1:3100",
    },
  ]);
  await page.goto("/board");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => {
    const storageKey = "ryanmeetup.tasks.workspace.v2";
    const workspace = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    if (!workspace?.projects?.[0])
      throw new Error("Demo workspace unavailable");
    const seed = workspace.projects[0];
    workspace.projects = [
      { ...seed, id: "open-project", name: "Open project", status: "active" },
      {
        ...seed,
        id: "complete-project",
        name: "Finished project",
        status: "complete",
      },
      {
        ...seed,
        id: "queued-project",
        name: "Queued project",
        status: "queued",
      },
      {
        ...seed,
        id: "dropped-project",
        name: "Dropped project",
        status: "dropped",
      },
    ];
    workspace.currentProfile.favorite_project_ids = [
      "open-project",
      "complete-project",
    ];
    localStorage.setItem(storageKey, JSON.stringify(workspace));
  });
  await page.reload();
  await page.waitForLoadState("networkidle");
  const filters = page.getByRole("button", { name: /^Filters/ });
  await filters.click();
  const projectMenu = page.getByRole("button", {
    name: /^Project All projects/,
  });
  await projectMenu.click();
  const closed = page.getByRole("button", {
    name: "Closed projects",
    exact: true,
  });
  await expect(closed).toHaveAttribute("aria-expanded", "false");
  await expect(
    page.getByRole("button", {
      name: "Include Favorites: Open project",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "Include No project",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Include Closed projects:/ }),
  ).toHaveCount(0);

  // Exercise the disclosure with a keyboard as well as a pointer.
  await closed.focus();
  await closed.press("Enter");
  await expect(closed).toHaveAttribute("aria-expanded", "true");
  await page
    .getByRole("button", {
      name: "Include Closed projects: Finished project",
      exact: true,
    })
    .click();
  await page
    .getByRole("button", {
      name: "Exclude Closed projects: Dropped project",
      exact: true,
    })
    .click();
  await closed.click();
  await expect(closed).toHaveAttribute("aria-expanded", "false");
  await expect(
    page.getByRole("button", { name: /^Project 1 included · 1 excluded/ }),
  ).toBeVisible();
  await closed.click();
  await expect(
    page.getByRole("button", {
      name: "Stop including Closed projects: Finished project",
      exact: true,
    }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("button", {
      name: "Stop excluding Closed projects: Dropped project",
      exact: true,
    }),
  ).toHaveAttribute("aria-pressed", "true");

  const panel = closed.locator("../..");
  for (const width of [390, 1024, 1280, 1536]) {
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width, height: 900 });
    if (width < 640)
      await expect(filters).toHaveAttribute("aria-expanded", "false");
    if ((await filters.getAttribute("aria-expanded")) === "false") {
      await filters.click();
    }
    await page.getByRole("button", { name: /^Project 1 included/ }).click();
    await expect(closed).toHaveAttribute("aria-expanded", "false");
    await closed.click();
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
        path: testInfo.outputPath(
          `projects-${width}-${dark ? "dark" : "light"}.png`,
        ),
      });
    }
  }
});
