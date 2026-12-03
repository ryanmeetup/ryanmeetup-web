import { expect, test } from "@playwright/test";
import {
  DEMO_PREVIEW_COOKIE,
  DEMO_PREVIEW_VALUE,
} from "../../lib/demo-preview";

test("mobile columns leave a visible cue for horizontal scrolling", async ({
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
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/board");
  const board = page.locator("[data-board-scroller]");
  const first = board.locator("[data-board-column]").nth(0);
  const next = board.locator("[data-board-column]").nth(1);
  await expect(
    first.getByRole("heading", { name: "Backlog", exact: true }),
  ).toBeVisible();

  for (const width of [320, 375, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    await board.evaluate((element) => {
      element.scrollLeft = 0;
      element.scrollIntoView({ block: "start" });
    });
    await expect(first).toBeInViewport();
    await expect
      .poll(async () => {
        const [boardBox, firstBox, nextBox] = await Promise.all([
          board.boundingBox(),
          first.boundingBox(),
          next.boundingBox(),
        ]);
        if (!boardBox || !firstBox || !nextBox) return false;
        const right = boardBox.x + boardBox.width;
        return (
          firstBox.width > boardBox.width * 0.7 &&
          firstBox.x >= boardBox.x &&
          firstBox.x + firstBox.width <= right &&
          nextBox.x < right &&
          nextBox.x + nextBox.width > right
        );
      })
      .toBe(true);

    for (const dark of [true, false]) {
      await page.evaluate(
        (enabled) => document.documentElement.classList.toggle("dark", enabled),
        dark,
      );
      await board.screenshot({
        animations: "disabled",
        path: testInfo.outputPath(
          `board-${width}-${dark ? "dark" : "light"}.png`,
        ),
      });
    }

    await next.evaluate((element) =>
      element.scrollIntoView({ block: "nearest", inline: "start" }),
    );
    await expect(
      next.getByRole("heading", { name: "Todo", exact: true }),
    ).toBeInViewport({ ratio: 1 });
    await expect
      .poll(async () => {
        const [boardBox, nextBox] = await Promise.all([
          board.boundingBox(),
          next.boundingBox(),
        ]);
        return (
          !!boardBox &&
          !!nextBox &&
          nextBox.x >= boardBox.x &&
          nextBox.x + nextBox.width <= boardBox.x + boardBox.width
        );
      })
      .toBe(true);
    await expect
      .poll(() => board.evaluate((element) => element.scrollLeft))
      .toBeGreaterThan(0);
  }
});
