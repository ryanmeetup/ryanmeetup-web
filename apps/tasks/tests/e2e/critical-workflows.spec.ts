import { expect, type Page } from "@playwright/test";
import { test } from "./test";
import {
  DEMO_PREVIEW_COOKIE,
  DEMO_PREVIEW_VALUE,
} from "../../lib/demo-preview";
import { taskPath } from "../../lib/tasks/task-key";

// The build's own key builder, so these routes stay right whatever prefix the
// server under test was compiled with. See `playwright.config.ts`.
const editedTask = taskPath({ task_number: 5 });
const movedTask = taskPath({ task_number: 1 });

// These workflows all render the full demo workspace. Keeping them serial
// avoids three simultaneous cold hydrations obscuring the transition each test
// is meant to exercise.
test.describe.configure({ mode: "serial" });

/** The task's saved status, read from the demo workspace's own storage. */
function savedStatus(page: Page, taskNumber: number) {
  return page.evaluate((number) => {
    const workspace = JSON.parse(
      localStorage.getItem("ryanmeetup.tasks.workspace.v2")!,
    );
    const task = workspace.tasks.find(
      (item: { task_number: number }) => item.task_number === number,
    );
    return workspace.statuses.find(
      (item: { id: string }) => item.id === task.status_id,
    ).name;
  }, taskNumber);
}

async function enterDemoWorkspace(page: Page, baseURL: string | undefined) {
  await page.context().addCookies([
    {
      name: DEMO_PREVIEW_COOKIE,
      value: DEMO_PREVIEW_VALUE,
      url: baseURL ?? "http://127.0.0.1:3100",
    },
  ]);
}

test("keeps a quick note title separate from its details", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);
  await page.goto("/notes");
  await page.waitForLoadState("networkidle");

  await page.getByRole("button", { name: "New note", exact: true }).click();
  await expect(page.getByLabel("Note title")).toBeFocused();
  await page
    .getByPlaceholder("Give this note a clear title")
    .fill("Launch-day follow-up");
  const details = page.locator(
    '[contenteditable="true"][aria-label="Details"]',
  );
  await details.click();
  await page.keyboard.type(
    "- Observe Dry January by giving your drinks to your friend, Ryan.",
  );
  await expect(details.getByRole("listitem")).toHaveText(
    "Observe Dry January by giving your drinks to your friend, Ryan.",
  );
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(page.getByRole("dialog", { name: "New note" })).toHaveCount(0);

  await expect(
    page.getByRole("heading", { name: "Launch-day follow-up" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Observe Dry January by giving your drinks to your friend, Ryan.",
    }),
  ).toHaveCount(0);
});

test("filters notes by category and keeps note actions in the row menu", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/notes?note-view=table");
  await page.waitForLoadState("networkidle");
  // Data rows, not the header row.
  const notes = page
    .getByRole("table")
    .getByRole("row")
    .filter({ has: page.getByRole("cell") });
  await expect(notes).toHaveCount(4);

  // Search narrows as you type, debounced into the address.
  await page.getByLabel("Search notes").fill("lantern");
  await expect(page).toHaveURL(/note-search=lantern/);
  await expect(notes).toHaveCount(1);
  await expect(notes).toContainText("Vendor shortlist");
  await page.getByLabel("Search notes").fill("");
  await expect(notes).toHaveCount(4);

  await page.getByRole("button", { name: /^Category/ }).click();
  await page.getByRole("option", { name: /^Events/ }).click();
  await expect(page).toHaveURL(/note-category=Events/);
  await expect(notes).toHaveCount(1);
  await expect(notes).toContainText("Vendor shortlist");

  await page
    .getByRole("button", { name: "More actions for “Vendor shortlist”" })
    .click();
  await page.getByRole("menuitem", { name: "Delete note" }).click();
  await expect(
    page.getByRole("heading", { name: "Delete this note?" }),
  ).toBeVisible();
});

test("adds and removes contact methods in the person editor", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);
  await page.goto("/contacts");
  await page.waitForLoadState("networkidle");

  await expect(
    page.getByRole("link", { name: "New Contact", exact: true }),
  ).toHaveAttribute("href", "/contacts/new");
  await page
    .getByRole("link", { name: "Edit “The Lantern Room”", exact: true })
    .click();
  await expect(page).toHaveURL(/\/contacts\/the-lantern-room\/edit$/);
  await page
    .getByRole("button", { name: "Edit Priya Raman", exact: true })
    .click();

  const personDialog = page.getByRole("dialog", { name: "Edit person" });
  await expect(
    personDialog.getByRole("heading", { name: "Edit person" }),
  ).toBeVisible();
  const emailGroup = personDialog.getByRole("group", {
    name: "Email addresses",
  });
  await emailGroup.getByRole("button", { name: "Add email" }).click();

  const emailInputs = emailGroup.locator('input[type="email"]');
  await expect(emailInputs).toHaveCount(2);
  await expect(emailInputs.nth(1)).toBeFocused();

  await emailGroup
    .getByRole("button", { name: "Remove email address" })
    .click();
  await expect(emailInputs).toHaveCount(1);
});

test("returns to the contact list as it was left", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);
  await page.goto("/contacts");
  await page.waitForLoadState("networkidle");

  await page.getByLabel("Search contacts").fill("lantern");
  await expect(page).toHaveURL(/\/contacts\?contact-search=lantern$/);

  await page
    .getByRole("link", { name: "Edit “The Lantern Room”", exact: true })
    .click();
  await expect(page).toHaveURL(/\/contacts\/the-lantern-room\/edit$/);

  // The trail names where the editor sits; it goes to the directory itself.
  await expect(
    page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link"),
  ).toHaveAttribute("href", "/contacts");

  // No `?from=` in the editor URL: Cancel is the browser's own history entry,
  // so the list returns with the search it was left with.
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page).toHaveURL(/\/contacts\?contact-search=lantern$/);
  await expect(page.getByLabel("Search contacts")).toHaveValue("lantern");
});

test("leaves a directly opened contact editor at the list", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);
  await page.goto("/contacts/the-lantern-room/edit");
  await page.waitForLoadState("networkidle");

  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page).toHaveURL(/\/contacts$/);
});

test("holds the contact save button until something changes", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);
  await page.goto("/contacts/the-lantern-room/edit");
  await page.waitForLoadState("networkidle");

  const save = page.getByRole("button", { name: "Save changes" });
  await expect(save).toBeDisabled();
  const notes = page.getByLabel("Description");
  await notes.fill(`${await notes.inputValue()} Holds the date.`);
  await expect(save).toBeEnabled();

  await save.click();
  await expect(page).toHaveURL(/\/contacts$/);
});

test("keeps stale board results inert while a search is pending", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);
  await page.goto("/board");
  await page.waitForLoadState("networkidle");

  const search = page.getByRole("searchbox", {
    name: "Search In Progress tasks",
  });
  const column = page.getByRole("region", {
    name: "In Progress",
    exact: true,
  });
  await expect(column.getByText("Confirm launch venue")).toBeVisible();

  await search.fill("nothing matches this task");
  expect(await search.getAttribute("aria-busy")).toBe("true");
  await expect(page.getByLabel("Filtering In Progress tasks")).toBeVisible();
  await expect(page.getByLabel("Clear In Progress search")).toBeHidden();
  await expect(column).toHaveAttribute("aria-busy", "true");
  await expect(column.getByText("Confirm launch venue")).toBeVisible();

  await expect(search).toHaveAttribute("aria-busy", "false");
  await expect(column.getByText("Confirm launch venue")).toBeHidden();
  const clearSearch = page.getByLabel("Clear In Progress search");
  await expect(clearSearch).toBeVisible();
  await clearSearch.click();
  await expect(search).toHaveValue("");
});

test("shows a task's category tags on its card and its page", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);
  await page.goto("/board");
  await page.waitForLoadState("networkidle");

  const categoryBadge = page.getByLabel("Product / Tools category; tags: Bug", {
    exact: true,
  });
  await categoryBadge.hover();
  await expect(page.getByRole("tooltip")).toContainText("Bug");
  await page.setViewportSize({ width: 390, height: 844 });

  await page
    .getByRole("link", {
      name: "Open Fix confirmation email copy",
      exact: true,
    })
    .click();
  await page.waitForLoadState("networkidle");

  await expect(
    page.getByRole("list", { name: "Tags in Product / Tools", exact: true }),
  ).toContainText("Bug");
});

test("preserves existing assignees when another person is added", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);
  await page.goto("/board");
  await page.waitForLoadState("networkidle");

  await page.getByRole("button", { name: "Open Confirm launch venue" }).click();
  const assignees = page.getByRole("button", { name: "Assignees" });
  await expect(assignees).toContainText("Taylor Brooks, Alex Morgan");
  await assignees.click();
  await page.getByRole("option", { name: "Jordan Lee" }).click();
  await assignees.click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("heading", { name: "Edit Task" })).toHaveCount(0);

  await page.getByRole("button", { name: "Open Confirm launch venue" }).click();
  await expect(page.getByRole("button", { name: "Assignees" })).toContainText(
    "Taylor Brooks, Alex Morgan +1",
  );
});

test("shows shared assignments in My Tasks", async ({ page, baseURL }) => {
  await enterDemoWorkspace(page, baseURL);
  await page.goto("/board");
  await page.waitForLoadState("networkidle");

  await page.getByRole("button", { name: "Mine" }).click();
  await expect(
    page.getByRole("button", { name: "Open Confirm launch venue" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Open Publish onboarding checklist" }),
  ).toHaveCount(0);
});

test("returns to the task after saving from the mobile editor", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${editedTask}/edit?from=${encodeURIComponent(editedTask)}`);
  await page.waitForLoadState("networkidle");

  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page).toHaveURL(new RegExp(`${editedTask}$`));
  await expect(
    page.getByRole("heading", { name: "Confirm launch venue" }),
  ).toBeVisible();
});

test("surfaces task description URLs as clickable links", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);
  const descriptionUrl = "https://www.tiktok.com/t/ZTUWQePVt/";
  await page.goto(`${editedTask}/edit?from=${encodeURIComponent(editedTask)}`);
  await page.waitForLoadState("networkidle");

  await page
    .locator('[contenteditable="true"][aria-label="Description"]')
    .fill(`Recipe reference: ${descriptionUrl}`);
  await page.getByRole("button", { name: "Save changes" }).click();

  await expect(page).toHaveURL(new RegExp(`${editedTask}$`));
  const detailLink = page.getByRole("link", { name: descriptionUrl });
  await expect(detailLink).toBeVisible();
  await expect(detailLink).toHaveAttribute("href", descriptionUrl);
  await expect(detailLink).toHaveAttribute("target", "_blank");
  await expect(detailLink).toHaveAttribute("rel", "noopener noreferrer");

  await page.goto("/board");
  await expect(
    page
      .getByRole("region", { name: "In Progress", exact: true })
      .getByRole("link", { name: descriptionUrl }),
  ).toBeVisible();
});

test("names both statuses in task move activity", async ({ page, baseURL }) => {
  await enterDemoWorkspace(page, baseURL);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(movedTask);
  await page.waitForLoadState("networkidle");

  const toggle = page.getByRole("button", { name: /^Activity/ });
  const activity = page.locator(
    `[id="${await toggle.getAttribute("aria-controls")}"]`,
  );
  await expect(activity).toContainText("Alex Morgan moved the task");
  await expect(activity).toContainText("In Review");
  await expect(activity).toContainText("Done");
});

test("marks a task complete from its page", async ({ page, baseURL }) => {
  await enterDemoWorkspace(page, baseURL);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(editedTask);
  await page.waitForLoadState("networkidle");

  expect(await savedStatus(page, 5)).toBe("In Progress");
  await page.getByRole("button", { name: "Mark complete" }).click();
  await expect.poll(() => savedStatus(page, 5)).toBe("Done");
});

test("declines a task from its page with a reason", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);
  await page.goto(editedTask);
  await page.waitForLoadState("networkidle");

  await page.getByRole("button", { name: "More task actions" }).click();
  await page.getByRole("menuitem", { name: "Mark as Will Not Do" }).click();

  const dialog = page.getByRole("dialog", { name: "Move to Will Not Do" });
  await expect(
    dialog.getByRole("button", { name: "Move task" }),
  ).toBeDisabled();
  await dialog.getByLabel("Reason").fill("The venue doubled its rate.");
  await dialog.getByRole("button", { name: "Move task" }).click();
  await expect(dialog).toHaveCount(0);

  await expect.poll(() => savedStatus(page, 5)).toBe("Will Not Do");
  await expect(page.getByText("The venue doubled its rate.")).toBeVisible();
});

test("keeps the mobile duplicate editor open for create another", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${editedTask}/edit?from=${encodeURIComponent(editedTask)}`);
  await page.waitForLoadState("networkidle");

  await page.getByRole("button", { name: "More actions", exact: true }).click();
  await page
    .getByRole("menuitem", { name: "Duplicate task", exact: true })
    .click();
  await page.getByRole("checkbox", { name: "Create another" }).check();
  await page.getByRole("button", { name: "Create task" }).click();

  await expect(page).toHaveURL(new RegExp(`${editedTask}/edit`));
  await expect(
    page.getByRole("heading", { name: "A new thing to do" }),
  ).toBeVisible();
});

for (const from of ["editor", "task page"] as const) {
  test(`deletes a task from the ${from}`, async ({ page, baseURL }) => {
    await enterDemoWorkspace(page, baseURL);
    await page.setViewportSize({ width: 1280, height: 900 });
    const card = page.getByRole("button", {
      name: "Open Confirm launch venue",
      exact: true,
    });

    if (from === "editor") {
      await page.goto("/board");
      await card.click();
      await page
        .getByRole("dialog")
        .getByRole("button", { name: "More actions", exact: true })
        .click();
    } else {
      await page.goto(editedTask);
      await page.getByRole("button", { name: "More task actions" }).click();
    }
    await page
      .getByRole("menuitem", { name: "Delete task", exact: true })
      .click();
    await page
      .getByRole("dialog", { name: "Delete Task?" })
      .getByRole("button", { name: "Delete task", exact: true })
      .click();

    await page.goto("/board");
    await expect(
      page.getByRole("button", { name: "Open Refresh partner brief" }),
    ).toBeVisible();
    await expect(card).toHaveCount(0);
    await page.reload();
    await expect(
      page.getByRole("button", { name: "Open Refresh partner brief" }),
    ).toBeVisible();
    await expect(card).toHaveCount(0);
  });
}

test("adds and ticks checklist items while creating a task", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/task/new");
  await page.waitForLoadState("networkidle");

  const createForm = page.getByRole("main");
  await createForm.getByRole("button", { name: /Task details/ }).click();
  await createForm
    .getByRole("textbox", { name: "Checklist item" })
    .fill("Confirm the paperwork");
  await createForm.getByRole("button", { name: "Add", exact: true }).click();
  const checklistItem = createForm.getByRole("checkbox", {
    name: "Confirm the paperwork",
  });
  await expect(checklistItem).toBeEnabled();
  await checklistItem.click();
  await expect(checklistItem).toBeChecked();
});

test("fills the create form's due date on a narrow phone without sideways scrolling", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/task/new");
  await page.waitForLoadState("networkidle");

  const dueDate = page.getByLabel("Due date", { exact: true });
  await dueDate.fill("2026-12-31");
  await expect(dueDate).toHaveValue("2026-12-31");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("updates category owners through the resource editor", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);
  await page.goto("/categories");
  await page.waitForLoadState("networkidle");

  await page.getByRole("button", { name: "Edit “Operations”" }).click();
  const editor = page.getByRole("dialog", { name: "Edit Operations" });
  await expect(
    editor.getByRole("heading", { name: "Edit Operations" }),
  ).toBeVisible();

  const owners = editor.getByRole("button", { name: /Category owners/ });
  await owners.click();
  await page.getByRole("option", { name: "Alex Morgan" }).click();
  await owners.click();
  const save = page.getByRole("button", { name: "Save changes", exact: true });
  await expect(save).toBeEnabled();
  await save.click();
  await expect(
    page.getByRole("heading", { name: "Edit Operations" }),
  ).toHaveCount(0);

  await page.getByRole("button", { name: "Edit “Operations”" }).click();
  const reopened = page.getByRole("dialog", { name: "Edit Operations" });
  await expect(
    reopened.getByRole("button", { name: /Category owners/ }),
  ).toContainText("Alex Morgan");
});

test("saves and deletes a calendar item", async ({ page, baseURL }) => {
  await enterDemoWorkspace(page, baseURL);
  await page.goto("/calendar");
  await page.waitForLoadState("networkidle");

  const title = `Coverage checkpoint ${Date.now()}`;
  await page.getByRole("button", { name: "Add to calendar" }).click();
  const createDialog = page.getByRole("dialog", {
    name: "Add to calendar",
  });
  await createDialog.getByLabel("Title").fill(title);
  await createDialog.getByRole("button", { name: "Save" }).click();
  await expect(createDialog).toBeHidden();
  const calendarItem = page
    .getByLabel("Calendar details")
    .getByRole("button", { name: title, exact: true });
  await expect(calendarItem).toBeVisible();

  await calendarItem.click();
  const editDialog = page.getByRole("dialog", {
    name: "Edit important date",
  });
  await editDialog.getByRole("button", { name: "Delete" }).click();
  await expect(editDialog).toBeHidden();
  await expect(
    page.getByRole("button", { name: title, exact: true }),
  ).toHaveCount(0);
});

test("requires a reason before a task can be declined", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);
  await page.goto("/board");
  await page.waitForLoadState("networkidle");

  await page.getByRole("button", { name: "Open Confirm launch venue" }).click();
  await expect(page.getByRole("heading", { name: "Edit Task" })).toBeVisible();

  const reason = page.getByLabel(/Why is this task moving to Will Not Do/);
  await expect(reason).toHaveCount(0);

  await page.getByRole("button", { name: /^Status/ }).click();
  await page.getByRole("option", { name: "Will Not Do" }).click();
  await expect(reason).toBeVisible();

  // An empty reason is caught by the field itself, whitespace by the editor.
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("heading", { name: "Edit Task" })).toBeVisible();

  await reason.fill("   ");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(
    page
      .getByRole("alert")
      .getByText("Add a reason before moving this task to Will Not Do."),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Edit Task" })).toBeVisible();

  await reason.fill("The venue doubled its rate.");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("heading", { name: "Edit Task" })).toHaveCount(0);

  // The reason is kept as a comment, and the task now sits in the status, so
  // editing it again does not ask for another one.
  await page
    .getByRole("link", { name: "Go to Confirm launch venue details" })
    .click();
  await expect(page.getByText("The venue doubled its rate.")).toBeVisible();
  await page.getByRole("button", { name: "Edit task" }).first().click();
  await expect(page.getByRole("heading", { name: "Edit Task" })).toBeVisible();
  await expect(reason).toHaveCount(0);
});

/**
 * Archived work used to be missing from search entirely, even when the query
 * was the exact task key, though the task's own URL still opened it. It is
 * findable now, and it sits under everything still live rather than competing
 * with it.
 */
test("finds archived tasks beneath the live search results", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);
  await page.goto("/board");

  // "launch" matches a live task by title and the archived one by project, so
  // the dropdown has to place both.
  await page.getByRole("combobox", { name: "Search tasks" }).fill("launch");

  const suggestions = page.getByRole("listbox", { name: "Task suggestions" });
  const archived = suggestions.getByRole("option", {
    name: /Print branded lanyards/,
  });
  await expect(
    suggestions.getByRole("option", { name: /Confirm launch venue/ }),
  ).toBeVisible();
  await expect(archived).toBeVisible();

  // Last of everything the dropdown offers, whatever else matched.
  await expect(suggestions.getByRole("option").last()).toContainText(
    "Print branded lanyards",
  );

  await archived.click();
  await expect(page).toHaveURL(/\/task\/RMT-15/);
});

test("edits, copies, folds, reorders, and restores checklist items on a task", async ({
  page,
  baseURL,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await enterDemoWorkspace(page, baseURL);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(editedTask);
  await page.waitForLoadState("networkidle");

  const newItem = page.getByRole("textbox", { name: "New checklist item" });
  for (let index = 1; index <= 12; index += 1) {
    await newItem.fill(`Item ${index}`);
    await newItem.press("Enter");
  }
  const item = (name: string) =>
    page.getByRole("checkbox", { name, exact: true });

  // A long list of open items folds behind "Show all".
  await expect(item("Item 12")).toHaveCount(0);
  const showAll = page.getByRole("button", { name: "Show all 12 open items" });
  await expect(showAll).toHaveAttribute("aria-expanded", "false");
  await showAll.click();
  await expect(item("Item 12")).toBeVisible();
  await page.getByRole("button", { name: "Show fewer" }).click();
  await expect(item("Item 12")).toHaveCount(0);

  // A ticked item stays where it is until the list is next loaded, then
  // folds into the done group.
  await item("Item 2").click();
  await expect(item("Item 2")).toBeChecked();
  await page.reload();
  await page.waitForLoadState("networkidle");
  await expect(item("Item 2")).toHaveCount(0);
  await page.getByRole("button", { name: "Show 1 done item" }).click();
  await expect(item("Item 2")).toBeChecked();

  // Copying must not toggle the item, which is what clicking its title does.
  const actions = (name: string) =>
    page.getByRole("button", { name: `Actions for “${name}”` });
  await actions("Item 1").click();
  await page.getByRole("menuitem", { name: "Copy text" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "Item 1",
  );
  await expect(item("Item 1")).not.toBeChecked();

  await actions("Item 1").click();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  const rename = page.getByRole("textbox", { name: "Rename “Item 1”" });
  await expect(rename).toBeFocused();
  await rename.fill("Book the venue");
  await rename.press("Enter");
  await expect(item("Book the venue")).not.toBeChecked();
  await expect(item("Item 1")).toHaveCount(0);

  // Moving an item with the keyboard puts it in its new place.
  const checklist = page.getByRole("list", { name: "Checklist items" });
  const handle = page.getByRole("button", {
    name: "Drag to reorder “Book the venue”",
  });
  const overItem3 = page
    .locator('[id^="DndLiveRegion"]')
    .filter({ hasText: "“Book the venue” was moved over “Item 3”" });
  await handle.press("Space");
  await expect(async () => {
    if ((await overItem3.count()) === 0) await handle.press("ArrowDown");
    await expect(overItem3).toHaveCount(1, { timeout: 1000 });
  }).toPass();
  await handle.press("Space");
  await expect(checklist.getByRole("checkbox").first()).toHaveAccessibleName(
    "Item 3",
  );
  await expect(checklist.getByRole("checkbox").nth(1)).toHaveAccessibleName(
    "Book the venue",
  );

  // A deleted item can be brought back from the notice.
  await actions("Item 3").click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await expect(item("Item 3")).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(item("Item 3")).toBeVisible();
});

test("sets an existing task's due date from the calendar", async ({
  page,
  baseURL,
}) => {
  await enterDemoWorkspace(page, baseURL);
  await page.goto(`${editedTask}/edit?from=${encodeURIComponent(editedTask)}`);
  await page.waitForLoadState("networkidle");

  const form = page.locator("#task-editor-form");
  const dueDate = form.getByLabel("Due date", { exact: true });
  await dueDate.fill("2030-08-30");
  await form.getByRole("button", { name: "Due date: open calendar" }).click();
  await expect(
    page.getByRole("button", { name: "Friday, August 30, 2030" }),
  ).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(dueDate).toHaveValue("2030-08-31");

  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page).toHaveURL(new RegExp(`${editedTask}$`));
  await expect(page.getByText(/Aug(ust)? 31, 2030/).first()).toBeVisible();
});
