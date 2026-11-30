import { expect, test } from "@playwright/test";

// These pages read Contentful through the fixture space in
// lib/test-fixtures/cms.ts. Each test checks what a visitor should see for
// that known content, so a rendering regression fails here instead of being
// hidden by whatever the live space happens to hold.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("bryanCheck", "true"));
});

test("the home page shows home FAQs, testimonies, and stats from the CMS", async ({
  page,
}) => {
  await page.goto("/");
  const main = page.getByRole("main");
  await expect(
    main.getByText("Who can come to a fixture meetup?"),
  ).toBeVisible();
  await expect(
    main.getByText("Is this a chapter-only fixture question?"),
  ).toHaveCount(0);
  await expect(
    main.getByText("Best fixture I have ever attended."),
  ).toBeAttached();
  // $1,250 and $500 raised.
  await expect(main.getByText("$1k+", { exact: true })).toBeVisible();
  // The recurring sponsor's Contentful backerTier names its spotlight.
  await expect(
    main.getByText("Operations Partner", { exact: true }),
  ).toBeVisible();
});

test("the press page lists every article", async ({ page }) => {
  await page.goto("/press");
  const main = page.getByRole("main");
  await expect(main.getByText("Fixture Outlet Covers the Ryans")).toBeVisible();
  await expect(main.getByText("Second Fixture Feature")).toBeVisible();
});

test("the gallery links each event's photos", async ({ page }) => {
  await page.goto("/gallery");
  await expect(
    page.getByRole("main").getByText("Fixture Gallery Night"),
  ).toBeVisible();
});

test("the flyers page shows event flyers", async ({ page }) => {
  await page.goto("/flyers");
  await expect(
    page.getByRole("main").getByRole("img", { name: "Fixture Meetup Flyer" }),
  ).toBeVisible();
});

test("the charity page lists each effort and its amount", async ({ page }) => {
  await page.goto("/charity");
  const main = page.getByRole("main");
  await expect(main.getByText("Fixture Food Drive")).toBeVisible();
  await expect(main.getByText("$1,250")).toBeVisible();
  await expect(main.getByText("Fixture Book Fund")).toBeVisible();
});

test("monthly backers list only active recurring sponsors, while past brand collaborations stay", async ({
  page,
}) => {
  await page.goto("/sponsors");
  const backers = page.locator("#current-monthly-backers");
  await expect(
    backers.getByRole("img", { name: "Fixture Sponsor Co." }).first(),
  ).toBeAttached();
  await expect(
    page.getByRole("main").getByRole("img", { name: "Lapsed Fixture Backer" }),
  ).toHaveCount(0);
  await expect(
    page
      .locator("#major-brand-collaborations")
      .getByRole("img", { name: "Retired Fixture Brand" })
      .first(),
  ).toBeAttached();
});
