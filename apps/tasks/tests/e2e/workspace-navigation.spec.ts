import { expect, type Locator, type Page } from "@playwright/test";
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

/**
 * Playwright's mouse drag doesn't drive HTML5 drag and drop, so dispatch the
 * same events a browser would: pick the task up, then drop it on the target.
 */
async function dragTaskOnto(
  page: Page,
  title: string,
  taskId: string,
  target: Locator,
) {
  const transfer = await page.evaluateHandle(() => new DataTransfer());
  await page
    .getByRole("button", { name: `Open ${title}`, exact: true })
    .dispatchEvent("dragstart", { dataTransfer: transfer });
  await transfer.evaluate(
    (data, id) => data.setData("text/task-id", id),
    taskId,
  );
  await target.dispatchEvent("dragover", { dataTransfer: transfer });
  await target.dispatchEvent("drop", { dataTransfer: transfer });
}

test("workspace chrome persists across page navigation", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);

  const sidebar = page.locator("[data-workspace-sidebar]");
  await expect(sidebar).toBeVisible();

  await sidebar.getByRole("link", { name: "Notes" }).click();
  await expect(page).toHaveURL(/\/notes$/);
  await expect(
    page.getByRole("heading", { level: 1 }).filter({ hasText: "Notes" }),
  ).toBeVisible();
  await expect(sidebar).toBeVisible();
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

test("drops a task onto a collapsed board column", async ({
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
  await dragTaskOnto(page, "Confirm launch venue", "1", doneColumn);

  await doneColumn.getByRole("button", { name: "Expand “Done”" }).click();
  await expect(
    doneColumn.getByRole("button", { name: "Open Confirm launch venue" }),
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

  await dragTaskOnto(page, "Confirm launch venue", "1", todoColumn);

  await expect(
    todoColumn.getByRole("button", { name: "Open Confirm launch venue" }),
  ).toBeVisible();
  await expect(
    todoColumn.getByRole("button", { name: /^Open / }).first(),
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
    doneColumn.getByRole("button", { name: /^Open / }).first(),
  ).toBeVisible();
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
    const notes = drawer.getByRole("link", { name: "Notes" });
    await expect(notes).toBeInViewport({ ratio: 1 });
    const bounds = (await drawer
      .locator("[data-mobile-sidebar-panel]")
      .boundingBox())!;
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

    // A short swipe springs back; the drawer stays open and usable.
    await swipe(45);
    await expect(notes).toBeInViewport({ ratio: 1 });

    await swipe(125);
    await expect(drawer).toHaveCount(0);
    await expect(page).toHaveURL(/\/$/);
  });

  test("navigates from the drawer and closes it", async ({ page, baseURL }) => {
    await enterDemoWorkspace(page, baseURL);
    await page.getByRole("button", { name: "Open navigation" }).click();
    const drawer = page.getByRole("dialog");
    await expect(
      drawer.getByRole("button", { name: "Close navigation" }),
    ).toBeVisible();
    await drawer.getByRole("link", { name: "Notes" }).click();

    await expect(page).toHaveURL(/\/notes$/);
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
test("lists archived work by month and sorts it by close date", async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 1920, height: 900 });
  await enterDemoWorkspace(page, baseURL);
  await page.goto("/board");

  const status = page.getByRole("group", { name: "Task status" });
  await status.getByRole("button", { name: "Archive" }).click();

  for (const title of [
    "Send customer interview thank-yous",
    "Print branded lanyards for every attendee",
  ]) {
    await expect(page.getByText(title).filter({ visible: true })).toBeVisible();
  }
  const closedHeader = page
    .getByRole("columnheader", { name: "Closed", exact: true })
    .filter({ has: page.getByRole("button") })
    .filter({ visible: true });
  await expect(closedHeader).toHaveAttribute("aria-sort", "descending");
  // Archived work is grouped by the month it closed.
  const months = page.locator("th[scope='colgroup']");
  const newestFirst = await months.allTextContents();
  await closedHeader.getByRole("button").click();
  await expect(closedHeader).toHaveAttribute("aria-sort", "ascending");
  await expect(page).toHaveURL(/sort=closed-asc/);
  await expect(months).toHaveText([...newestFirst].reverse());
  await closedHeader.getByRole("button").click();
  await expect(closedHeader).toHaveAttribute("aria-sort", "descending");
  await expect(months).toHaveText(newestFirst);

  await status.getByRole("button", { name: "Active" }).click();
  await expect(
    page.getByRole("button", { name: "Open Confirm launch venue" }),
  ).toBeVisible();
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
    page.getByText("Archived", { exact: true }).first(),
  ).toBeVisible();
  await menuStatus.getByRole("button", { name: "Active" }).click();
  // Flipping a switch leaves the menu open, so the new state is visible.
  const menuLayout = scopeMenu.getByRole("group", { name: "Task layout" });
  await menuLayout.getByRole("button", { name: "List" }).click();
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
