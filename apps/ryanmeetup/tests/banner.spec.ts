import { expect, test } from "@playwright/test";
import { getLiveBanner } from "../lib/banners";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("bryanCheck", "true"));
});

test.describe("before the page's scripts run", () => {
  test.use({ javaScriptEnabled: false });

  // A banner added later pushes the page down, and a click made at that moment
  // lands on the wrong thing.
  test("a live banner is already in place", async ({ page }) => {
    const live = getLiveBanner();
    test.skip(!live, "No banner is live");
    if (!live) return;
    await page.goto("/about");
    await expect(
      page.getByRole("complementary", { name: live.ariaLabel, exact: true }),
    ).toBeVisible();
  });
});

test("St. Ryan's Day 4 announcement expires after the event", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2027-03-20T17:00:00-05:00"));
  await page.goto("/");
  await expect(page.getByRole("main")).toBeVisible();
  await expect(
    page.getByRole("complementary", { name: "St. Ryan's Day 4", exact: true }),
  ).toHaveCount(0);
});
