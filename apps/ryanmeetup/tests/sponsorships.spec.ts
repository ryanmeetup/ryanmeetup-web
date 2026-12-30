import { expect, test } from "@playwright/test";

test.describe("sponsorship program", () => {
  test("sponsors hands prospects to partnerships", async ({ page }) => {
    await page.goto("/sponsors");

    await expect(
      page.getByRole("link", { name: "See past work and formats" }),
    ).toHaveAttribute("href", "/sponsors/partnerships");
  });

  test("a brand contact is never asked to certify they are not a Bryan, but other visitors are", async ({
    page,
  }) => {
    const check = page.getByText("I certify my name is not Bryan or Brian.");

    await page.goto("/sponsors/partnerships");
    await expect(
      page.getByRole("button", { name: "Send collaboration inquiry" }),
    ).toBeEnabled();
    await expect(check).toBeHidden();

    await page.goto("/events");
    await expect(check).toBeVisible();
  });

  test("partnerships shows past brand partners", async ({ page }) => {
    await page.goto("/sponsors/partnerships");
    await expect(
      page
        .locator("#brand-partners")
        .getByRole("img", { name: "Retired Fixture Brand" })
        .first(),
    ).toBeAttached();
  });

  test("each tier CTA opens the contact form prefilled with that tier", async ({
    page,
  }) => {
    await page.goto("/sponsors/partnerships");

    const cta = page.getByRole("link", {
      name: "Back the Operations Partner tier",
    });
    await cta.click();

    await expect(page).toHaveURL(/topic=sponsorship/);
    await expect(page).toHaveURL(/detail=monthly-backer/);
    await expect(page.getByLabel("Subject")).toHaveValue(
      "Sponsorship Inquiry: Operations Partner ($250/month)",
    );
    await expect(page.getByLabel("Message")).toHaveValue(
      /Monthly Backer at the Operations Partner \(\$250\/month\) tier\./,
    );
  });

  test("visitors who have not picked a tier still get the generic intake", async ({
    page,
  }) => {
    await page.goto("/sponsors/partnerships");

    const cta = page.getByRole("link", { name: "Ask a Ryan" });
    await expect(cta).toHaveAttribute(
      "href",
      "/contact?topic=sponsorship&detail=monthly-backer&source=partnerships",
    );
    await cta.click();

    await expect(page.getByLabel("Subject")).toHaveValue(
      "Sponsorship Inquiry: Become a Monthly Backer",
    );
    await expect(page.getByLabel("Message")).toHaveValue(
      /Tier I'm considering \(\$100 \/ \$250 \/ \$500\):/,
    );
  });

  test("the intake requires a work email and a goal", async ({ page }) => {
    await page.goto("/sponsors/partnerships#partnership-intake");

    await expect(page.getByLabel("Work email")).toHaveAttribute("required", "");
    await expect(
      page.getByLabel("What do you want to accomplish?"),
    ).toHaveAttribute("required", "");
  });

  test("collaboration inquiries can be submitted", async ({ page }) => {
    await page.goto("/sponsors/partnerships#partnership-intake");

    await page
      .getByRole("button", { name: /What are you interested in/ })
      .click();
    await page.getByRole("option", { name: "Event Sponsorship" }).click();

    await page.getByLabel("Brand or agency").fill("Ryan & Sons");
    await page.getByLabel("First name").fill("Ryan");
    await page.getByLabel("Last name").fill("Tester");
    await page.getByLabel("Work email").fill("ryan@example.com");
    await page
      .getByLabel("What do you want to accomplish?")
      .fill("Create a memorable community event for local Ryans.");
    await page
      .getByRole("button", { name: "Send collaboration inquiry" })
      .click();

    await expect(page.getByText("Inquiry sent!")).toBeVisible();
    // Every toast can be closed rather than left to time out over the page.
    await page.getByRole("button", { name: "Dismiss notification" }).click();
    await expect(page.getByText("Inquiry sent!")).toBeHidden();
  });
});
