import { expect, type Page } from "@playwright/test";
import { test } from "./test";
import {
  DEMO_PREVIEW_COOKIE,
  DEMO_PREVIEW_VALUE,
} from "../../lib/demo-preview";

async function enterDemo(page: Page, baseURL: string | undefined, query = "") {
  await page.context().addCookies([
    {
      name: DEMO_PREVIEW_COOKIE,
      value: DEMO_PREVIEW_VALUE,
      url: baseURL ?? "http://127.0.0.1:3100",
    },
  ]);
  await page.goto(`/board${query}`);
  await expect(
    page.getByRole("button", { name: "Save view", exact: true }),
  ).toBeEnabled();
}

async function saveView(page: Page, name: string, asNew = false) {
  if (asNew) {
    await page.getByRole("button", { name: "Saved view actions" }).click();
    await page
      .getByRole("menuitem", { name: "Save as new", exact: true })
      .click();
  } else {
    await page.getByRole("button", { name: "Save view", exact: true }).click();
  }
  const dialog = page.getByRole("dialog", { name: "Save view", exact: true });
  await dialog.getByRole("textbox", { name: "View name" }).fill(name);
  await dialog.getByRole("button", { name: "Save view", exact: true }).click();
  await expect(dialog).not.toBeVisible();
}

async function chooseView(page: Page, name: string) {
  await page.getByRole("button", { name: /^View / }).click();
  await page.getByRole("option", { name, exact: true }).click();
}

test("sidebar destinations only become savable after configuring the view", async ({
  page,
  baseURL,
}, testInfo) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await enterDemo(page, baseURL, "?priority=high");
  const save = page.getByRole("button", { name: "Save view", exact: true });
  const sidebar = page.locator("[data-workspace-sidebar]");
  const layout = page.getByRole("group", { name: "Task layout" });
  for (const [section, name] of [
    ["Favorites", "Website Refresh"],
    ["Projects", "Fall Launch"],
    ["Categories", "Creative"],
  ]) {
    const toggle = sidebar.getByRole("button", { name: section, exact: true });
    if ((await toggle.getAttribute("aria-expanded")) !== "true")
      await toggle.click();
    await sidebar.getByRole("link", { name: new RegExp(`${name}$`) }).click();
    await expect(save).toBeDisabled();
    await expect(
      page.getByRole("button", { name: new RegExp(`^View .*${name}`) }),
    ).toBeVisible();
    await layout.getByRole("button", { name: "List", exact: true }).click();
    await expect(save).toBeEnabled();
    await layout.getByRole("button", { name: "Board", exact: true }).click();
    await expect(save).toBeDisabled();
  }

  for (const width of [390, 1024, 1280, 1536]) {
    await page.setViewportSize({ width, height: 900 });
    const controls = page.getByRole("region", { name: "Saved task views" });
    await expect(save).toBeDisabled();
    await expect
      .poll(() =>
        controls.evaluate(
          (element) => element.scrollWidth <= element.clientWidth,
        ),
      )
      .toBe(true);
    await controls.screenshot({
      path: testInfo.outputPath(`basic-view-${width}.png`),
    });
  }

  // Readable and legacy links follow the same rule as clicks in the sidebar.
  for (const query of [
    "project=website-refresh",
    "categories=Creative",
    "category=creative",
  ]) {
    await page.goto(`/board?${query}`);
    await expect(save).toBeDisabled();
  }
  await page.goto("/board?category=Creative&priority=high");
  await expect(save).toBeEnabled();
  await saveView(page, "Creative priorities");
  // Returning a saved configuration to a basic scope cannot save or copy it.
  await page.goto("/board?savedView=Creative+priorities&category=Creative");
  await expect(
    page.getByRole("button", { name: "Save changes", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Reset", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Saved view actions" }).click();
  await expect(
    page.getByRole("menuitem", { name: "Save as new", exact: true }),
  ).toBeDisabled();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(page).toHaveURL(/priority=High/);
  await expect(
    page.getByRole("button", { name: "Save changes", exact: true }),
  ).toBeDisabled();
});

test("only a resolved access preview disables personal saved views", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByLabel("Username").fill("member@example.com");
  await page.getByLabel(/^Password/).fill("correct-horse-battery");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.locator("[data-workspace-shell]")).toBeVisible();
  await page.goto("/board?viewAsGroup=No+such+group&view=list");
  await expect(
    page.getByRole("button", { name: "Save view", exact: true }),
  ).toBeEnabled();
  await expect(page.getByText("Setup needed", { exact: true })).toHaveCount(0);
  await page.goto("/board?viewAsUser=Test+Member");
  await expect(page.getByText("Preview only", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Save view", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Retry saved views", exact: true }),
  ).toHaveCount(0);
});

test("saved view buttons show progress until the request finishes", async ({
  page,
}, testInfo) => {
  let release = () => {};
  let view = { id: "focus", name: "", settings: {} };
  await page.route("**/api/saved-task-views**", async (route) => {
    await new Promise<void>((resolve) => (release = resolve));
    view = { ...view, ...route.request().postDataJSON() };
    await route.fulfill({ json: { view } });
  });
  await page.goto("/login");
  await page.getByLabel("Username").fill("member@example.com");
  await page.getByLabel(/^Password/).fill("correct-horse-battery");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.locator("[data-workspace-shell]")).toBeVisible();
  await page.goto("/board");
  const saveNew = page.getByRole("button", { name: "Save view", exact: true });
  await expect(saveNew).toBeDisabled();
  await expect(
    page.getByRole("button", { name: /^View .*All tasks/ }),
  ).toBeVisible();
  await page
    .getByRole("group", { name: "Task layout" })
    .getByRole("button", { name: "List" })
    .click();
  await expect(
    page.getByRole("button", { name: /^View .*Unsaved view/ }),
  ).toBeVisible();
  await saveNew.click();
  const save = page.getByRole("dialog", { name: "Save view", exact: true });
  await save.getByRole("textbox", { name: "View name" }).fill("Focus");
  await save.getByRole("button", { name: "Save view", exact: true }).click();
  await expect(save.locator("button[aria-busy=true]")).toBeDisabled();
  release();
  await expect(save).toHaveCount(0);

  await page.getByRole("button", { name: "Saved view actions" }).click();
  await page.getByRole("menuitem", { name: "Manage saved views" }).click();
  const manage = page.getByRole("dialog", { name: "Saved views", exact: true });
  const busy = manage.locator("button[aria-busy=true]");
  await manage.getByRole("button", { name: "Rename Focus" }).click();
  await manage.getByRole("textbox").fill("Deep focus");
  await manage.getByRole("button", { name: "Save name" }).click();
  await expect(busy).toHaveAccessibleName("Save name");
  await page.screenshot({ path: testInfo.outputPath("renaming.png") });
  release();
  await manage.getByRole("button", { name: "Delete Deep focus" }).click();
  await manage.getByRole("button", { name: "Delete view" }).click();
  await expect(busy).toContainText("Deleting…");
  await page.screenshot({ path: testInfo.outputPath("deleting.png") });
  release();
  await expect(manage.getByText("No saved views yet.")).toBeVisible();
});

test("demo storage failure explains the cause and retry preserves task filters", async ({
  page,
  baseURL,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const getItem = Storage.prototype.getItem;
    Storage.prototype.getItem = function (key: string) {
      if (
        key.startsWith("ryanmeetup.tasks.demo.saved-views.") &&
        !getItem.call(sessionStorage, "saved-views-storage-retried")
      ) {
        sessionStorage.setItem("saved-views-storage-retried", "true");
        throw new Error("Storage temporarily unavailable");
      }
      return getItem.call(this, key);
    };
  });
  await page.context().addCookies([
    {
      name: DEMO_PREVIEW_COOKIE,
      value: DEMO_PREVIEW_VALUE,
      url: baseURL ?? "http://127.0.0.1:3100",
    },
  ]);
  await page.goto("/board?excludeProjects=Website+Refresh");
  await expect(
    page.getByText("Storage blocked", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Save view", exact: true }),
  ).toBeDisabled();
  const controls = page.getByRole("region", { name: "Saved task views" });
  for (const width of [390, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    await expect
      .poll(() =>
        controls.evaluate(
          (element) => element.scrollWidth <= element.clientWidth,
        ),
      )
      .toBe(true);
    await controls.screenshot({
      path: testInfo.outputPath(`saved-views-retry-${width}.png`),
    });
  }
  await page
    .getByRole("button", { name: "Retry saved views", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Save view", exact: true }),
  ).toBeEnabled();
  expect(new URL(page.url()).searchParams.get("excludeProjects")).toBe(
    "Website Refresh",
  );
});

test("saved exclusions and layout survive reload and replace current filters", async ({
  page,
  baseURL,
}) => {
  await enterDemo(
    page,
    baseURL,
    "?excludeProjects=Website+Refresh&excludeCategories=Creative&view=list&sort=due",
  );
  await saveView(page, "Life improvements");
  await expect(page).toHaveURL(/savedView=Life/);
  await page.reload();
  await expect(
    page.getByRole("button", { name: /^View .*Life improvements/ }),
  ).toBeVisible();
  await chooseView(page, "All tasks");
  await expect(page).not.toHaveURL(/excludeProjects=/);
  await expect(
    page
      .getByRole("group", { name: "Task layout" })
      .getByRole("button", { name: "Board" }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.goto("/board?priority=urgent&q=temporary&page=3");
  await chooseView(page, "Life improvements");
  await expect
    .poll(() => Object.fromEntries(new URL(page.url()).searchParams))
    .toMatchObject({
      savedView: "Life improvements",
      excludeProjects: "Website Refresh",
      excludeCategories: "Creative",
      view: "list",
      sort: "due",
    });
  expect(new URL(page.url()).searchParams.has("priority")).toBe(false);
  expect(new URL(page.url()).searchParams.has("q")).toBe(false);
  expect(new URL(page.url()).searchParams.has("page")).toBe(false);
  await expect(
    page
      .getByRole("group", { name: "Task layout" })
      .getByRole("button", { name: "List" }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("changes are explicit, resettable, updatable, and can be saved as another view", async ({
  page,
  baseURL,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await enterDemo(page, baseURL, "?excludeProjects=Website+Refresh");
  await saveView(page, "Immediate focus");
  const layout = page.getByRole("group", { name: "Task layout" });
  await layout.getByRole("button", { name: "List" }).click();
  await expect(
    page.getByRole("button", { name: "Save changes", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(layout.getByRole("button", { name: "Board" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(
    page.getByRole("button", { name: "Save changes", exact: true }),
  ).toBeDisabled();
  await layout.getByRole("button", { name: "List" }).click();
  await page.getByRole("button", { name: "Saved view actions" }).click();
  await page
    .getByRole("menuitem", { name: "Save as new", exact: true })
    .click();
  await page
    .getByRole("dialog", { name: "Save view", exact: true })
    .getByRole("button", { name: "Cancel", exact: true })
    .click();
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Save changes", exact: true }),
  ).toBeDisabled();
  await saveView(page, "Focus list", true);
  await chooseView(page, "Immediate focus");
  await expect(layout.getByRole("button", { name: "List" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await page.getByRole("button", { name: "Saved view actions" }).click();
  await page.getByRole("menuitem", { name: "Manage saved views" }).click();
  await page
    .getByRole("button", { name: "Rename Immediate focus", exact: true })
    .click();
  const manage = page.getByRole("dialog", { name: "Saved views", exact: true });
  const nameField = manage.getByRole("textbox", {
    name: "New name for Immediate focus",
  });
  await expect(nameField).toBeFocused();
  // Escape backs out of the row and leaves the list open.
  await nameField.press("Escape");
  await expect(nameField).toHaveCount(0);
  await expect(
    manage.getByRole("button", { name: "Rename Immediate focus", exact: true }),
  ).toBeFocused();
  await manage
    .getByRole("button", { name: "Rename Immediate focus", exact: true })
    .click();
  await nameField.fill("Work on now");
  await manage.getByRole("button", { name: "Save name", exact: true }).click();
  await expect(
    manage.getByRole("button", { name: "Rename Work on now", exact: true }),
  ).toBeVisible();
  const deleteView = manage.getByRole("button", {
    name: "Delete Work on now",
    exact: true,
  });
  await deleteView.click();
  await manage.getByRole("button", { name: "Cancel", exact: true }).click();
  await deleteView.click();
  await manage
    .getByRole("button", { name: "Delete view", exact: true })
    .click();
  await expect(
    manage.getByRole("heading", { name: "Saved views" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Rename Work on now", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await chooseView(page, "Focus list");
  await expect(page).toHaveURL(/savedView=Focus/);
  await layout.getByRole("button", { name: "Board" }).click();
  for (const width of [390, 1024, 1280, 1536]) {
    await page.setViewportSize({ width, height: 900 });
    const controls = page.getByRole("region", { name: "Saved task views" });
    await expect(
      controls.getByRole("button", { name: "Save changes", exact: true }),
    ).toBeVisible();
    await expect
      .poll(() =>
        controls.evaluate(
          (element) => element.scrollWidth <= element.clientWidth,
        ),
      )
      .toBe(true);
    await page.screenshot({
      path: testInfo.outputPath(`saved-views-modified-${width}.png`),
    });
  }
});

test("save modal summarizes exclusions, validates names, and fits boundary widths in both themes", async ({
  page,
  baseURL,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await enterDemo(
    page,
    baseURL,
    "?excludeCategories=Creative&excludeProjects=Website+Refresh",
  );
  for (const theme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme: theme as "light" | "dark" });
    await page.evaluate((value) => {
      document.documentElement.classList.toggle("dark", value === "dark");
    }, theme);
    for (const width of [390, 1024, 1280, 1536]) {
      await page.setViewportSize({ width, height: 900 });
      const controls = page.getByRole("region", { name: "Saved task views" });
      const filterToggle = page.getByRole("button", { name: /^Filters/ });
      if ((await filterToggle.getAttribute("aria-expanded")) === "true")
        await filterToggle.click();
      await expect(
        controls.getByRole("button", { name: "Save view", exact: true }),
      ).toBeVisible();
      const controlStyles = await Promise.all(
        [
          controls.getByRole("button", { name: /^View / }),
          controls.getByRole("button", { name: "Save view", exact: true }),
          controls.getByRole("button", {
            name: "Saved view actions",
            exact: true,
          }),
        ].map((control) =>
          control.evaluate((element) => {
            const style = getComputedStyle(element);
            return {
              height: element.getBoundingClientRect().height,
              radius: style.borderRadius,
              fontSize: style.fontSize,
              textTransform: style.textTransform,
              letterSpacing: style.letterSpacing,
            };
          }),
        ),
      );
      expect(controlStyles[1]).toEqual(controlStyles[0]);
      expect(controlStyles[2]).toEqual(controlStyles[0]);
      await expect
        .poll(() =>
          controls.evaluate(
            (element) => element.scrollWidth <= element.clientWidth,
          ),
        )
        .toBe(true);
      await page.screenshot({
        path: testInfo.outputPath(`saved-views-header-${theme}-${width}.png`),
      });
      await page
        .getByRole("button", { name: "Save view", exact: true })
        .click();
      const dialog = page.getByRole("dialog", {
        name: "Save view",
        exact: true,
      });
      await expect(
        dialog.getByRole("textbox", { name: "View name" }),
      ).toHaveAttribute("required", "");
      await expect(
        dialog.getByText("Exclude category", { exact: true }),
      ).toBeVisible();
      await expect(dialog.getByText("Creative", { exact: true })).toBeVisible();
      await expect(
        dialog.getByText("Website Refresh", { exact: true }),
      ).toBeVisible();
      await expect(
        dialog.getByRole("button", { name: "Save view", exact: true }),
      ).toBeDisabled();
      await expect
        .poll(() =>
          dialog.evaluate(
            (element) => element.scrollWidth <= element.clientWidth,
          ),
        )
        .toBe(true);
      await page.screenshot({
        path: testInfo.outputPath(`saved-views-${theme}-${width}.png`),
      });
      await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(filterToggle).toHaveAttribute("aria-expanded", "false");
    }
  }
});
