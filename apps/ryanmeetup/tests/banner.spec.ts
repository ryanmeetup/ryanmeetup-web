import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("bryanCheck", "true"));
});

test("homepage announces St. Ryan's Day IV with an RSVP link", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2026-12-30T12:00:00-05:00"));
  await page.goto("/");

  const banner = page.getByRole("complementary", {
    name: "St. Ryan's Day IV",
    exact: true,
  });
  await expect(banner).toBeVisible();
  await expect(
    banner.getByRole("link", { name: "Count me in", exact: true }),
  ).toHaveAttribute("href", "/rsvp");
});

test("St. Ryan's Day IV announcement expires after the event", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2027-03-20T17:00:00-05:00"));
  await page.goto("/");
  await expect(page.getByRole("main")).toBeVisible();
  await expect(
    page.getByRole("complementary", { name: "St. Ryan's Day IV", exact: true }),
  ).toHaveCount(0);
});
