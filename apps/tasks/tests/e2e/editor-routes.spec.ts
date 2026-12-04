import { expect, type Page } from "@playwright/test";
import { test } from "./test";
import {
  DEMO_PREVIEW_COOKIE,
  DEMO_PREVIEW_VALUE,
} from "../../lib/demo-preview";
import { taskPath } from "../../lib/tasks/task-key";

/** See `docs/MOBILE_EDITOR_SURFACES.md`. */
const editedTask = taskPath({ task_number: 5 });

const editorRoutes: { name: string; href: string }[] = [
  { name: "new contact", href: "/contacts/new" },
  {
    name: "edit contact",
    href: "/contacts/the-lantern-room/edit",
  },
  { name: "new task", href: "/task/new" },
  { name: "edit task", href: `${editedTask}/edit` },
  { name: "new project", href: "/projects/new" },
  {
    name: "edit project",
    href: "/projects/website-refresh/edit",
  },
  { name: "new category", href: "/categories/new" },
  {
    name: "edit category",
    href: "/categories/operations/edit",
  },
  {
    name: "new calendar event",
    href: "/calendar/event/new",
  },
  {
    name: "edit calendar event",
    href: "/calendar/event/demo-away/edit",
  },
  {
    name: "edit note",
    href: "/notes/note-launch-retro/edit",
  },
];

async function enterDemoWorkspace(page: Page, baseURL: string | undefined) {
  await page.context().addCookies([
    {
      name: DEMO_PREVIEW_COOKIE,
      value: DEMO_PREVIEW_VALUE,
      url: baseURL ?? "http://127.0.0.1:3100",
    },
  ]);
}

for (const route of editorRoutes) {
  test(`${route.name} opens an editor at its own address`, async ({
    page,
    baseURL,
  }) => {
    await enterDemoWorkspace(page, baseURL);
    // A phone is the viewport these routes exist for.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(route.href);
    await page.waitForLoadState("networkidle");

    const form = page.getByRole("main");
    await expect(form.getByRole("textbox").first()).toBeEditable();
    await expect(form.getByRole("button", { name: "Cancel" })).toBeVisible();
  });
}

test("a note opens as its own page and edits in place", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);
  await page.goto("/notes");
  await page.waitForLoadState("networkidle");

  await page
    .getByRole("link", { name: "Launch retro takeaways", exact: true })
    .click();
  await expect(page).toHaveURL(/\/notes\/note-launch-retro$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Launch retro takeaways" }),
  ).toBeVisible();
  // Editing stays on the page, and the address follows so a reload keeps the mode.
  await page.getByRole("button", { name: "Edit note" }).click();
  await expect(page).toHaveURL(/\/notes\/note-launch-retro\/edit$/);
  await expect(page.getByLabel("Note title")).toHaveValue(
    "Launch retro takeaways",
  );
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page).toHaveURL(/\/notes\/note-launch-retro$/);
});

test("Back from a saved note shows the saved title in the list", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByLabel("Username").fill("member@example.com");
  await page.getByLabel(/^Password/).fill("correct-horse-battery");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.locator("[data-workspace-shell]")).toBeVisible();
  await page.goto("/notes");
  await page.getByRole("link", { name: /^Stored note/ }).click();
  await page.getByRole("button", { name: "Edit note", exact: true }).click();
  const title = `Stored note ${Date.now()}`;
  await page.getByLabel("Note title").fill(title);
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: title, exact: true }),
  ).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("link", { name: title })).toBeVisible();

  // The list's own Edit opens the edit page, which saves back to the note.
  await page.getByRole("button", { name: /^More actions for “Stored/ }).click();
  await page.getByRole("menuitem", { name: "Edit note" }).click();
  await expect(page).toHaveURL(/\/edit$/);
  await page.getByLabel("Note title").fill(`${title} again`);
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: `${title} again` }),
  ).toBeVisible();
  await page.goBack();
  await expect(
    page.getByRole("link", { name: `${title} again` }),
  ).toBeVisible();

  // An access preview follows the reader into the note.
  await page.goto("/notes?viewAsUser=Test+Member");
  await page.waitForLoadState("networkidle");
  await page.getByRole("link", { name: /^Stored note/ }).click();
  await expect(page).toHaveURL(/\/notes\/[^/?]+\?viewAsUser=/);
  await expect(
    page.getByRole("heading", { level: 1, name: /^Stored note/ }),
  ).toBeVisible();
});

test("an unknown note has no page", async ({ page, baseURL }) => {
  await enterDemoWorkspace(page, baseURL);
  // The workspace's loading boundary streams first, so the not-found page
  // arrives as content rather than a 404 status.
  await page.goto("/notes/not-a-note");
  await expect(page.getByText("Wrong turn.", { exact: false })).toBeVisible();
});

test("reorders category tags and accepts more than 20", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/categories/operations/edit");
  await page.waitForLoadState("networkidle");

  const tags = page.locator("[data-tag-value]");
  await expect(tags).toHaveText(["Chicago", "New York", "Los Angeles"]);

  const chicagoHandle = page.getByRole("button", {
    name: "Drag to reorder “Chicago”",
  });
  // dnd-kit's keyboard sensor listens for arrows only a tick after Space picks
  // a tag up, so an arrow pressed straight away is dropped. Press until its
  // live region confirms Chicago is over New York, never moving it twice.
  const overNewYork = page
    .locator('[id^="DndLiveRegion"]')
    .filter({ hasText: "Chicago was moved over droppable area New York" });
  await chicagoHandle.press("Space");
  await expect(async () => {
    if ((await overNewYork.count()) === 0) {
      await chicagoHandle.press("ArrowRight");
    }
    await expect(overNewYork).toHaveCount(1, { timeout: 1000 });
  }).toPass();
  await chicagoHandle.press("Space");
  await expect(tags).toHaveText(["New York", "Chicago", "Los Angeles"]);

  const tagInput = page.getByLabel("Tags");
  for (let index = 1; index <= 18; index += 1) {
    await tagInput.fill(`Extra ${index}`);
    await tagInput.press("Enter");
  }
  await expect(tags).toHaveCount(21);
  await expect(tagInput).toBeEnabled();
  await expect(page.getByText("21/20", { exact: false })).toHaveCount(0);
});

test("returns from new task through browser history without a from parameter", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/board?view=list");
  await page.waitForLoadState("networkidle");

  // On a phone the header's + is a menu of everything this person can create.
  await page.getByRole("button", { name: "Create new" }).click();
  await expect(
    page.getByRole("menuitem", { name: "New project" }),
  ).toHaveAttribute("href", /^\/projects\/new\?from=/);
  await expect(
    page.getByRole("menuitem", { name: "New category" }),
  ).toHaveAttribute("href", /^\/categories\/new\?from=/);
  const newTask = page.getByRole("menuitem", { name: "New task" });
  await expect(newTask).toHaveAttribute("href", "/task/new");
  await newTask.click();
  await expect(page).toHaveURL(/\/task\/new$/);

  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page).toHaveURL(/\/board\?view=list$/);
});

test("creates projects and categories from the header's New menu on desktop", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/board");
  await page.waitForLoadState("networkidle");

  const trigger = page.getByRole("button", { name: "Create new" });
  await trigger.click();
  for (const name of ["New task", "New project", "New category"])
    await expect(page.getByRole("menuitem", { name })).toBeVisible();
  // From `sm` up the default preference opens the dialog, not the route.
  await page.getByRole("menuitem", { name: "New project" }).click();
  await expect(
    page
      .getByRole("dialog", { name: "New project" })
      .getByRole("heading", { name: "New Project" }),
  ).toBeVisible();
});

test("offers every create option on pages without their own create dialogs", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const path of ["/notes", "/contacts", "/calendar", "/changelog"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Create new" }).click();
    for (const name of ["New task", "New project", "New category"])
      await expect(page.getByRole("menuitem", { name })).toBeVisible();
    await page.keyboard.press("Escape");
  }

  await page.getByRole("button", { name: "Create new" }).click();
  await page.getByRole("menuitem", { name: "New project" }).click();
  // Assert on the heading, not the dialog: Headless UI's dialog root only
  // holds fixed-position children, so its own box is empty and Playwright
  // reports it hidden even while the dialog is open.
  await expect(
    page
      .getByRole("dialog", { name: "New project" })
      .getByRole("heading", { name: "New Project" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Create new" }).click();
  await page.getByRole("menuitem", { name: "New category" }).click();
  await expect(
    page
      .getByRole("dialog", { name: "New category" })
      .getByRole("heading", { name: "New Category" }),
  ).toBeVisible();
});

test("returns a directly opened new task page to the board", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/task/new");
  await page.waitForLoadState("networkidle");

  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page).toHaveURL(/\/board$/);
});
