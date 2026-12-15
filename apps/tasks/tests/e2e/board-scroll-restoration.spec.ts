import { expect, type Locator } from "@playwright/test";
import { test } from "./test";
import {
  DEMO_PREVIEW_COOKIE,
  DEMO_PREVIEW_VALUE,
} from "../../lib/demo-preview";

function position(board: Locator) {
  return board.evaluate((element) => ({
    left: element.scrollLeft,
    columns: Array.from(
      element.querySelectorAll<HTMLElement>("[data-board-column-scroller]"),
      (list) => list.scrollTop,
    ),
  }));
}

for (const width of [390, 1280]) {
  test(`returns to the same board column and task-list positions at ${width}px`, async ({
    page,
    baseURL,
  }) => {
    await page.context().addCookies([
      {
        name: DEMO_PREVIEW_COOKIE,
        value: DEMO_PREVIEW_VALUE,
        url: baseURL ?? "http://127.0.0.1:3100",
      },
    ]);
    await page.setViewportSize({ width, height: 600 });
    await page.goto("/board");
    await page.waitForLoadState("networkidle");
    const board = page.locator("[data-board-scroller]");
    await page
      .getByRole("button", { name: "Collapse “Done”", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Collapse “Backlog”", exact: true })
      .click();
    const expectCollapsedColumns = async () => {
      await expect(
        page.getByRole("button", { name: "Expand “Done”", exact: true }),
      ).toHaveAttribute("aria-expanded", "false");
      await expect(
        page.getByRole("button", { name: "Expand “Backlog”", exact: true }),
      ).toHaveAttribute("aria-expanded", "false");
      await expect(
        page.getByRole("button", {
          name: "Collapse “In Progress”",
          exact: true,
        }),
      ).toHaveAttribute("aria-expanded", "true");
    };
    const progress = page.locator('[data-board-column="progress"]');
    const open = progress.getByRole("link", {
      name:
        width < 640
          ? "Open Collect vendor insurance certificates"
          : "Go to Collect vendor insurance certificates details",
      exact: true,
    });
    await open.scrollIntoViewIfNeeded();
    await progress.evaluate((column) => {
      const board = column.closest<HTMLElement>("[data-board-scroller]")!;
      const padding = Number.parseFloat(
        getComputedStyle(board).scrollPaddingLeft,
      );
      board.scrollLeft +=
        column.getBoundingClientRect().left -
        board.getBoundingClientRect().left -
        padding;
    });
    await page
      .locator('[data-board-column="todo"] [data-board-column-scroller]')
      .evaluate((list) => {
        list.scrollTop = 100;
      });
    // Click the visible part, as a person would. Locator.click() centers a
    // full-card link and can scroll a tall, partly visible card before clicking.
    const clickTask = async () => {
      const bounds = (await open.boundingBox())!;
      const list = (await progress
        .locator("[data-board-column-scroller]")
        .boundingBox())!;
      const top = Math.max(bounds.y, list.y);
      const bottom = Math.min(
        bounds.y + bounds.height,
        list.y + list.height,
        600,
      );
      await page.mouse.click(bounds.x + bounds.width / 2, (top + bottom) / 2);
    };
    const before = await position(board);
    expect(before.left).toBeGreaterThan(0);
    expect(before.columns.filter((top) => top > 0)).toHaveLength(2);

    await clickTask();
    await expect(
      page.getByRole("heading", {
        name: "Collect vendor insurance certificates",
        level: 1,
      }),
    ).toBeVisible();
    const taskUrl = page.url();
    await page.goBack();
    await expect.poll(() => position(board)).toEqual(before);
    await expectCollapsedColumns();
    await page.goForward();
    await expect(page).toHaveURL(taskUrl);
    await page.goBack();
    await expect.poll(() => position(board)).toEqual(before);
    await expectCollapsedColumns();

    // Returning through the task's Board breadcrumb also keeps the last
    // unfiltered board position, rather than starting at the first column.
    await clickTask();
    await page
      .getByRole("navigation", { name: "Breadcrumb" })
      .getByRole("link", { name: "Board", exact: true })
      .click();
    await expect.poll(() => position(board)).toEqual(before);
    await expectCollapsedColumns();

    // An explicitly expanded column must stay expanded on the next return,
    // while the other collapsed column keeps its own choice.
    await page
      .getByRole("button", { name: "Expand “Done”", exact: true })
      .click();
    await open.scrollIntoViewIfNeeded();
    await clickTask();
    await expect(
      page.getByRole("heading", {
        name: "Collect vendor insurance certificates",
        level: 1,
      }),
    ).toBeVisible();
    await page.goBack();
    await expect(
      page.getByRole("button", { name: "Collapse “Done”", exact: true }),
    ).toHaveAttribute("aria-expanded", "true");
    await expect(
      page.getByRole("button", { name: "Expand “Backlog”", exact: true }),
    ).toHaveAttribute("aria-expanded", "false");

    // Restoration must hand control back to a person scrolling again.
    const resumedPosition = await position(board);
    await board.hover({ position: { x: 120, y: 50 } });
    await page.mouse.wheel(400, 0);
    await expect
      .poll(async () => (await position(board)).left)
      .toBeGreaterThan(resumedPosition.left + 100);

    await page.reload();
    await expect(
      page.getByRole("button", { name: "Collapse “Done”", exact: true }),
    ).toHaveAttribute("aria-expanded", "true");
    await expect(
      page.getByRole("button", { name: "Expand “Backlog”", exact: true }),
    ).toHaveAttribute("aria-expanded", "false");
  });
}
