import { expect } from "@playwright/test";
import { test } from "./test";
import {
  DEMO_PREVIEW_COOKIE,
  DEMO_PREVIEW_VALUE,
} from "../../lib/demo-preview";

test("board search uses the available width before truncating", async ({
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
  const search = page.getByRole("searchbox", { name: "Search Backlog tasks" });
  await expect(search).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  for (const width of [390, 1024, 1280, 1536]) {
    await page.setViewportSize({ width, height: 900 });
    // Give the field just enough space for its placeholder and normal padding.
    // Reserving room for an absent spinner or clear button would truncate it.
    const measurement = await search.evaluate((element) => {
      const input = element as HTMLInputElement;
      const styles = getComputedStyle(input);
      const text = document.createElement("span");
      text.textContent = input.placeholder;
      text.style.font = getComputedStyle(input, "::placeholder").font;
      text.style.position = "absolute";
      text.style.visibility = "hidden";
      text.style.whiteSpace = "pre";
      input.parentElement!.append(text);
      const placeholderWidth = text.getBoundingClientRect().width;
      text.remove();
      input.style.width = `${Math.ceil(
        placeholderWidth +
          parseFloat(styles.paddingLeft) +
          parseFloat(styles.borderLeftWidth) +
          parseFloat(styles.borderRightWidth) +
          16,
      )}px`;
      return {
        placeholderWidth,
        availableWidth:
          input.getBoundingClientRect().width -
          parseFloat(styles.borderLeftWidth) -
          parseFloat(styles.borderRightWidth) -
          parseFloat(styles.paddingLeft) -
          parseFloat(styles.paddingRight),
      };
    });
    expect(
      measurement.availableWidth,
      JSON.stringify({ width, measurement }),
    ).toBeGreaterThanOrEqual(measurement.placeholderWidth);
    for (const dark of [false, true]) {
      await page.evaluate(
        (enabled) => document.documentElement.classList.toggle("dark", enabled),
        dark,
      );
      await search.screenshot({
        animations: "disabled",
        path: testInfo.outputPath(
          `search-${width}-${dark ? "dark" : "light"}.png`,
        ),
      });
    }
  }

  await search.fill("venue");
  await expect(search).toHaveAttribute("aria-busy", "true");
  await expect(page.getByLabel("Filtering Backlog tasks")).toBeVisible();
  await expect(search).toHaveAttribute("aria-busy", "false");
  await page.getByRole("button", { name: "Clear Backlog search" }).click();
  await expect(search).toHaveValue("");
});
