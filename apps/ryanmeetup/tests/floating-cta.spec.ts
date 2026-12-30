import { expect, test } from "@playwright/test";

const ctaName = "RSVP to St. Ryan's Day 4";

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-30T12:00:00-05:00") });
  await page.addInitScript(() => localStorage.setItem("bryanCheck", "true"));
});

test("floating CTA stays dismissed after reloading", async ({ page }) => {
  await page.goto("/");
  const cta = page.getByRole("complementary", { name: ctaName, exact: true });
  await expect(cta).toBeVisible();
  await page.getByRole("button", { name: "Dismiss", exact: true }).click();
  await expect(cta).toHaveCount(0);
  await page.reload();
  await expect(
    page.getByRole("complementary", { name: "St. Ryan's Day 4", exact: true }),
  ).toBeVisible();
  await expect(cta).toHaveCount(0);
});

test("floating CTA expires after St. Ryan's Day 4", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2027-03-20T17:00:00-05:00"));
  await page.goto("/");
  await expect(page.getByRole("main")).toBeVisible();
  await expect(
    page.getByRole("complementary", { name: ctaName, exact: true }),
  ).toHaveCount(0);
});

test("banner and floating CTA disappear together at expiry without reloading", async ({
  page,
}) => {
  await page.clock.pauseAt(new Date("2027-03-20T16:59:59-05:00"));
  await page.goto("/contact");
  const cta = page.getByRole("complementary", { name: ctaName, exact: true });
  const banner = page.getByRole("complementary", {
    name: "St. Ryan's Day 4",
    exact: true,
  });
  await expect(cta).toBeVisible();
  await expect(banner).toBeVisible();

  await page.clock.runFor(999);
  await expect(cta).toBeVisible();
  await expect(banner).toBeVisible();

  await page.clock.runFor(1);
  await expect(cta).toHaveCount(0);
  await expect(banner).toHaveCount(0);
});
