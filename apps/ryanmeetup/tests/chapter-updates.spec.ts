import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("bryanCheck", "true"));
});

test("an active chapter's page offers its weekly email", async ({ page }) => {
  await page.goto("/chapters/new-york");
  const form = page.locator("form").filter({ has: page.getByLabel("Email") });

  await expect(form.getByRole("button", { name: /Chapters/ })).toHaveText(
    /New York/,
  );

  await form.getByLabel("Email").fill("ryan@localhost");
  await form.getByRole("button", { name: "Follow" }).click();
  await expect(form.getByRole("alert")).toContainText(
    "That email doesn't look right.",
  );
});
