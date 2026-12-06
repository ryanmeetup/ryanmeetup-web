import { expect, type Page } from "@playwright/test";
import { test } from "./test";
import {
  DEMO_PREVIEW_COOKIE,
  DEMO_PREVIEW_VALUE,
} from "../../lib/demo-preview";

/**
 * The workspace redirects anyone without a session to /login, and the Supabase
 * double the suite runs against cannot mint one. Demo preview is the app's own
 * way to render the workspace from fixtures instead of the database, so these
 * specs enter through it: the chrome, the routing, and the drawer are the same
 * components either way, and the fixtures make the page content predictable.
 */
async function enterDemoWorkspace(page: Page, baseURL: string | undefined) {
  await page.context().addCookies([
    {
      name: DEMO_PREVIEW_COOKIE,
      value: DEMO_PREVIEW_VALUE,
      url: baseURL ?? "http://127.0.0.1:3100",
    },
  ]);
  await page.goto("/");
}

test("workspace chrome persists across page navigation", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);

  const shell = page.locator("[data-workspace-shell]");
  const sidebar = page.locator("[data-workspace-sidebar]");
  await expect(shell).toHaveCount(1);
  await expect(sidebar).toBeVisible();
  await page.evaluate(() => {
    Object.assign(window, {
      workspaceShellBeforeNavigation: document.querySelector(
        "[data-workspace-shell]",
      ),
    });
  });

  await sidebar.getByRole("link", { name: "Notes" }).click();
  await expect(page).toHaveURL(/\/notes$/);
  await expect(
    page.getByRole("heading", { level: 1 }).filter({ hasText: "Notes" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () =>
        Reflect.get(window, "workspaceShellBeforeNavigation") ===
        document.querySelector("[data-workspace-shell]"),
    ),
  ).toBe(true);
  await expect(sidebar).toBeVisible();
  await expect(page.locator("[data-workspace-content-loading]")).toHaveCount(0);
});

test("hides, restores, and remembers the desktop navigation", async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await enterDemoWorkspace(page, baseURL);

  const sidebar = page.locator("[data-workspace-sidebar]");
  await expect(sidebar).toBeVisible();
  const hideNavigation = sidebar.getByRole("button", {
    name: "Hide navigation",
  });
  await expect(hideNavigation).toBeVisible();
  await hideNavigation.click();

  await expect(sidebar).toHaveAttribute("aria-hidden", "true");
  const showNavigation = page.getByRole("button", {
    name: "Show navigation",
  });
  await expect(showNavigation).toBeVisible();

  await page.reload();
  await expect(sidebar).toHaveAttribute("aria-hidden", "true");
  await expect(showNavigation).toBeVisible();

  await showNavigation.click();
  await expect(sidebar).toHaveAttribute("aria-hidden", "false");
  await expect(sidebar).toBeVisible();
});

/**
 * The upcoming list used to be built from every project in the workspace, so a
 * project page listed other projects' start and due dates as if they were its
 * own. Its own two milestones were no better: the header states the due date
 * and the Timeline card states both, so repeating them here said nothing new.
 * The list holds the work on this project now.
 */
test("lists only this project's own dates as upcoming", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);
  await page.goto("/projects/website-refresh");

  const upcoming = page.getByTestId("project-upcoming");
  await expect(upcoming).toBeVisible();
  await expect(
    upcoming
      .getByRole("listitem")
      .filter({ hasText: "Review homepage copy deck" }),
  ).toBeVisible();

  // No milestone rows: neither this project's, nor any other project's.
  await expect(upcoming.getByText("Project due")).toHaveCount(0);
  await expect(upcoming.getByText("Project starts")).toHaveCount(0);
  await expect(
    upcoming.getByRole("listitem").filter({ hasText: "Fall Launch" }),
  ).toHaveCount(0);

  // Every row that links goes to a task, never to a project.
  for (const href of await upcoming
    .getByRole("link")
    .evaluateAll((links) =>
      links.map((link) => link.getAttribute("href") ?? ""),
    )) {
    expect(href).not.toMatch(/^\/projects\//);
  }
});

test("reveals every link in a long project link list", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);
  await page.goto("/projects/website-refresh");

  const details = page.getByTestId("project-overview-sidebar");
  await details.getByRole("button", { name: /Edit project links/ }).click();
  const dialog = page.locator('[role="dialog"]');
  for (let index = 2; index <= 9; index += 1) {
    await dialog.getByRole("button", { name: "Add link" }).click();
    await dialog.getByLabel("Label").fill(`Reference ${index}`);
    await dialog.getByLabel("URL").fill(`https://example.com/${index}`);
    await dialog.getByRole("button", { name: "Done" }).click();
  }
  await dialog.getByRole("button", { name: "Save link changes" }).click();

  const links = details.locator('nav[aria-label="Resource links"] a');
  const lastLink = links.filter({ hasText: "Reference 9" });
  await expect(lastLink).toHaveCount(0);
  await details.getByRole("button", { name: /^Show all/ }).click();
  await expect(lastLink).toBeVisible();
});

test("opens project details from the sidebar detail button", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);

  const sidebar = page.locator("[data-workspace-sidebar]");
  const detailsLink = sidebar.getByRole("link", {
    name: "Open Website Refresh details",
  });
  await expect(detailsLink).toHaveAttribute(
    "href",
    "/projects/website-refresh",
  );
  await detailsLink.click();

  await expect(page).toHaveURL(/\/projects\/website-refresh$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /Website Refresh/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Open task board", exact: true }),
  ).toHaveAttribute("href", "/board?project=Website%20Refresh");
  await expect(
    page.getByRole("link", { name: "View open tasks", exact: true }),
  ).toHaveAttribute(
    "href",
    "/board?project=Website+Refresh&excludeStatuses=Done%2CWill+Not+Do",
  );
  await expect(
    page.getByRole("link", { name: "View overdue", exact: true }),
  ).toHaveAttribute(
    "href",
    "/board?project=Website+Refresh&excludeStatuses=Done%2CWill+Not+Do&dueWithin=overdue",
  );
  await expect(
    page.getByRole("link", { name: "View due in 14 days", exact: true }),
  ).toHaveAttribute(
    "href",
    "/board?project=Website+Refresh&excludeStatuses=Done%2CWill+Not+Do&dueWithin=14",
  );
  const metrics = page.getByRole("region", { name: "Project at a glance" });
  // Delivered work is reachable from the tile that measures it; a decline is
  // named by its own status rather than counted as something completed.
  await expect(
    metrics.getByRole("link", { name: "View complete", exact: true }),
  ).toHaveAttribute("href", "/board?project=Website+Refresh&status=Done");
});

test("opens a project's board from the sidebar row", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);

  const sidebar = page.locator("[data-workspace-sidebar]");
  const boardLink = sidebar.locator('a[href="/board?project=Website+Refresh"]');
  await expect(boardLink).toHaveAttribute(
    "href",
    "/board?project=Website+Refresh",
  );
  await boardLink.click();

  await expect(page).toHaveURL(/\/board\?project=Website\+Refresh$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /Website Refresh/ }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Manage project context" }).click();
  const contextDialog = page.getByRole("dialog", {
    name: "Project context",
  });
  await expect(
    contextDialog.getByRole("button", { name: "Add link" }),
  ).toBeVisible();
  await contextDialog.getByRole("button", { name: "Add link" }).click();
  await expect(contextDialog.getByLabel("Label")).toBeVisible();
  await expect(contextDialog.getByLabel("URL")).toBeVisible();
  await contextDialog.getByRole("button", { name: "Cancel" }).click();
  await expect(
    contextDialog.getByRole("button", { name: "Add note" }),
  ).toBeVisible();
  await expect(
    contextDialog.getByLabel("Upload project attachments"),
  ).toBeVisible();
  await contextDialog.getByRole("button", { name: "Close dialog" }).click();

  const projectDetails = page.getByRole("link", {
    name: "Open Website Refresh project details",
    exact: true,
  });
  await expect(projectDetails).toHaveAttribute(
    "href",
    "/projects/website-refresh",
  );
  await projectDetails.click();

  await expect(page).toHaveURL(/\/projects\/website-refresh$/);
});

test("scrolls a board column on its own", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await enterDemoWorkspace(page, baseURL);
  await page.goto("/board");

  const column = page.locator("[data-board-column]").filter({
    has: page.getByRole("heading", { level: 2, name: "In Progress" }),
  });
  const list = column.locator("[class*='overflow-y-auto']");
  await expect(list).toBeVisible();
  const pageScroll = await page.evaluate(() => window.scrollY);
  await column.locator('[draggable="true"]').first().hover();
  await page.mouse.wheel(0, 400);
  await expect
    .poll(() => list.evaluate((element) => element.scrollTop))
    .toBeGreaterThan(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(pageScroll);
  await expect(
    page.getByRole("searchbox", { name: "Search In Progress tasks" }),
  ).toBeInViewport();
});

test("turns a collapsed board column into a drag landing lane", async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await enterDemoWorkspace(page, baseURL);
  await page.goto("/board");

  const doneColumn = page.locator("section").filter({
    has: page.getByRole("heading", { level: 2, name: "Done" }),
  });
  const inProgressColumn = page.locator("section").filter({
    has: page.getByRole("heading", { level: 2, name: "In Progress" }),
  });

  await doneColumn.getByRole("button", { name: "Collapse “Done”" }).click();
  await expect(
    doneColumn.getByRole("button", { name: "Expand “Done”" }),
  ).toBeVisible();

  await expect(
    doneColumn.getByRole("button", { name: /^Open / }).first(),
  ).toBeHidden();
  await expect(
    doneColumn.getByRole("searchbox", { name: "Search Done tasks" }),
  ).toBeVisible();
  // Picking up a card turns a collapsed status into a drop target.
  await inProgressColumn
    .locator('[draggable="true"]')
    .first()
    .evaluate((card) => {
      card.dispatchEvent(
        new DragEvent("dragstart", {
          bubbles: true,
          dataTransfer: new DataTransfer(),
        }),
      );
    });
  await expect(
    doneColumn.getByText("Drop in Done", { exact: true }),
  ).toBeVisible();
  await inProgressColumn
    .locator('[draggable="true"]')
    .first()
    .evaluate((card) => {
      card.dispatchEvent(new DragEvent("dragend", { bubbles: true }));
    });
  await expect(
    doneColumn.getByText("Drop in Done", { exact: true }),
  ).toBeHidden();

  await doneColumn.getByRole("button", { name: "Expand “Done”" }).click();
  await expect(
    doneColumn.getByRole("button", { name: /^Open / }).first(),
  ).toBeVisible();
});

test("puts a column-wide task drop at the top", async ({ page, baseURL }) => {
  await enterDemoWorkspace(page, baseURL);
  await page.goto("/board");

  const todoColumn = page.locator("section").filter({
    has: page.getByRole("heading", { level: 2, name: "Todo" }),
  });
  await expect(
    todoColumn.getByRole("button", {
      name: "Open Publish onboarding checklist",
    }),
  ).toBeVisible();

  await page.evaluate(() => {
    const source = document
      .querySelector('[aria-label="Open Confirm launch venue"]')
      ?.closest<HTMLElement>('[draggable="true"]');
    if (!source) throw new Error("Board drag source missing");
    const dataTransfer = new DataTransfer();
    source.dispatchEvent(
      new DragEvent("dragstart", { bubbles: true, dataTransfer }),
    );
    dataTransfer.setData("text/task-id", "1");
    Reflect.set(window, "boardDragTransfer", dataTransfer);
  });

  const firstTodoCard = todoColumn.locator('[draggable="true"]').first();
  await firstTodoCard.evaluate((card) => {
    const bounds = card.getBoundingClientRect();
    card.dispatchEvent(
      new DragEvent("dragover", {
        bubbles: true,
        clientY: bounds.bottom - 1,
        dataTransfer: Reflect.get(window, "boardDragTransfer") as DataTransfer,
      }),
    );
  });

  await todoColumn.evaluate((destination) => {
    destination.dispatchEvent(
      new DragEvent("dragover", {
        bubbles: true,
        dataTransfer: Reflect.get(window, "boardDragTransfer") as DataTransfer,
      }),
    );
  });

  await todoColumn.evaluate((destination) => {
    destination.dispatchEvent(
      new DragEvent("drop", {
        bubbles: true,
        dataTransfer: Reflect.get(window, "boardDragTransfer") as DataTransfer,
      }),
    );
  });

  await expect(
    todoColumn.getByRole("button", { name: "Open Confirm launch venue" }),
  ).toBeVisible();
  await expect(
    todoColumn
      .locator('[draggable="true"]')
      .first()
      .getByRole("button", { name: /^Open / }),
  ).toHaveAccessibleName("Open Confirm launch venue");
});

test("expands a collapsed board column when its search begins", async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await enterDemoWorkspace(page, baseURL);
  await page.goto("/board");

  const doneColumn = page.locator("section").filter({
    has: page.getByRole("heading", { level: 2, name: "Done" }),
  });
  await doneColumn.getByRole("button", { name: "Collapse “Done”" }).click();

  await doneColumn
    .getByRole("searchbox", { name: "Search Done tasks" })
    .fill("launch");

  await expect(
    doneColumn.getByRole("button", { name: "Collapse “Done”" }),
  ).toBeVisible();
  await expect(doneColumn).not.toHaveAttribute("data-collapsed", "");
});

test.describe("mobile workspace navigation", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("slides the drawer closed after a left swipe", async ({
    page,
    baseURL,
  }) => {
    await enterDemoWorkspace(page, baseURL);
    await page.getByRole("button", { name: "Open navigation" }).click();
    const drawer = page.getByRole("dialog");
    const panel = drawer.locator("[data-mobile-sidebar-panel]");
    await expect.poll(async () => (await panel.boundingBox())?.x).toBe(0);
    const bounds = (await panel.boundingBox())!;
    const client = await page.context().newCDPSession(page);
    const swipe = async (distance: number) => {
      const y = bounds.y + 170;
      const startX = bounds.x + 220;
      await client.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: startX, y }],
      });
      for (let step = 1; step <= 6; step++) {
        await client.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x: startX - (distance * step) / 6, y }],
        });
      }
      await client.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    };

    await swipe(45);
    await expect.poll(async () => (await panel.boundingBox())?.x).toBe(0);

    await swipe(125);
    await expect(drawer).toHaveCount(0);
    await expect(page).toHaveURL(/\/$/);
  });

  test("keeps the workspace shell mounted after using the drawer", async ({
    page,
    baseURL,
  }) => {
    await enterDemoWorkspace(page, baseURL);
    await expect(page.locator("[data-workspace-shell]")).toHaveCount(1);
    await page.evaluate(() => {
      Object.assign(window, {
        mobileWorkspaceShellBeforeNavigation: document.querySelector(
          "[data-workspace-shell]",
        ),
      });
    });

    await page.getByRole("button", { name: "Open navigation" }).click();
    const drawer = page.getByRole("dialog");
    await expect(
      drawer.getByRole("button", { name: "Close navigation" }),
    ).toBeVisible();
    await drawer.getByRole("link", { name: "Notes" }).click();

    await expect(page).toHaveURL(/\/notes$/);
    expect(
      await page.evaluate(
        () =>
          Reflect.get(window, "mobileWorkspaceShellBeforeNavigation") ===
          document.querySelector("[data-workspace-shell]"),
      ),
    ).toBe(true);
    await expect(
      page.getByRole("button", { name: "Open navigation" }),
    ).toBeVisible();
    await expect(
      page.getByRole("tooltip", { name: "Open navigation" }),
    ).not.toBeVisible();
  });
});

/**
 * Archived work used to be a mode of the board, which meant a full row of
 * status lanes where only the ones that close work could ever hold a card.
 * It is a record now: a list, grouped by the month work closed.
 */
test("reads the archive as a record rather than a board", async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 1920, height: 900 });
  await enterDemoWorkspace(page, baseURL);
  await page.goto("/board");

  const layout = page.getByRole("group", { name: "Task layout" });
  const status = page.getByRole("group", { name: "Task status" });
  await expect(layout).toBeVisible();
  await status.getByRole("button", { name: "Archive" }).click();

  // No board, and no board switch to get back to one.
  await expect(page.locator("[data-board-scroller]")).toHaveCount(0);
  await expect(layout).toHaveCount(0);
  const rows = page.locator("table table tbody > tr");
  await expect(
    rows.filter({ hasText: "Send customer interview thank-yous" }),
  ).toBeVisible();
  await expect(
    rows.filter({ hasText: "Print branded lanyards for every attendee" }),
  ).toBeVisible();
  const header = page.locator("table").first().locator(":scope > thead");
  const closedHeader = header.getByRole("columnheader", { name: "Closed" });
  await expect(closedHeader).toHaveAttribute("aria-sort", "descending");
  const months = page
    .locator("table")
    .first()
    .locator(":scope > tbody > tr > th[scope='colgroup']");
  const newestFirst = await months.allTextContents();
  await closedHeader.getByRole("button").click();
  await expect(closedHeader).toHaveAttribute("aria-sort", "ascending");
  await expect(page).toHaveURL(/sort=closed-asc/);
  await expect(months).toHaveText([...newestFirst].reverse());
  await closedHeader.getByRole("button").click();
  await expect(closedHeader).toHaveAttribute("aria-sort", "descending");
  await expect(months).toHaveText(newestFirst);

  await status.getByRole("button", { name: "Active" }).click();
  await expect(page.locator("[data-board-scroller]")).toBeVisible();
});

test("switches layout, assignee and status from the mobile project menu", async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await enterDemoWorkspace(page, baseURL);
  await page.goto("/board?project=Website%20Refresh");

  const scopeActions = page.getByRole("button", { name: "Project options" });
  await scopeActions.click();
  const scopeMenu = page.getByRole("menu");
  await expect(
    scopeMenu.getByRole("menuitem", { name: /favorites/ }),
  ).toBeVisible();
  await expect(
    scopeMenu.getByRole("menuitem", { name: "Project details" }),
  ).toHaveAttribute("href", /\/projects\//);
  const menuStatus = scopeMenu.getByRole("group", { name: "Task status" });
  await menuStatus.getByRole("button", { name: "Archive" }).click();
  await expect(
    scopeMenu.getByRole("group", { name: "Task layout" }),
  ).toHaveCount(0);
  await expect(
    page.getByText("Archived", { exact: true }).first(),
  ).toBeVisible();
  await menuStatus.getByRole("button", { name: "Active" }).click();
  await expect(
    scopeMenu.getByRole("group", { name: "Task layout" }),
  ).toBeVisible();
  // Flipping a switch leaves the menu open, so the new state is visible.
  const menuLayout = scopeMenu.getByRole("group", { name: "Task layout" });
  await menuLayout.getByRole("button", { name: "List" }).click();
  await expect(page.locator("[data-board-scroller]")).toBeHidden();
  await expect(
    menuLayout.getByRole("button", { name: "List" }),
  ).toHaveAttribute("aria-pressed", "true");
  // Assignee drives the same handler it did from the toolbar.
  const menuAssignee = scopeMenu.getByRole("group", { name: "Task assignee" });
  await menuAssignee.getByRole("button", { name: "Mine" }).click();
  await expect(page).toHaveURL(/assignee=/);
  await expect(
    menuAssignee.getByRole("button", { name: "Mine" }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");

  await scopeActions.click();
  await page
    .getByRole("menu")
    .getByRole("menuitem", { name: "Edit project" })
    .click();
  // The dialog's outer node is a zero-size positioning wrapper, so assert on
  // the panel heading that actually renders.
  await expect(
    page.getByRole("dialog").getByRole("heading").first(),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("remembers collapsed board columns and sidebar sections after a reload", async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await enterDemoWorkspace(page, baseURL);
  await page.goto("/board");
  await page.waitForLoadState("networkidle");

  await page.getByRole("button", { name: "Collapse “In Progress”" }).click();
  const expandColumn = page.getByRole("button", {
    name: "Expand “In Progress”",
  });
  await expect(expandColumn).toBeVisible();
  const categories = page
    .locator("[data-workspace-sidebar]")
    .getByRole("button", { name: "Categories", exact: true });
  await expect(categories).toHaveAttribute("aria-expanded", "false");
  await categories.click();
  await expect(categories).toHaveAttribute("aria-expanded", "true");

  await page.reload();
  await page.waitForLoadState("networkidle");
  await expect(expandColumn).toBeVisible();
  await expect(categories).toHaveAttribute("aria-expanded", "true");

  await expandColumn.click();
  await expect(
    page.getByRole("button", { name: "Collapse “In Progress”" }),
  ).toBeVisible();
});
