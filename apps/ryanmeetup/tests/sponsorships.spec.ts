import { expect, test } from "@playwright/test";
import { clickUntil } from "./support/click-until";

test.describe("sponsorship program", () => {
  test("sponsors hands prospects to partnerships", async ({ page }) => {
    await page.goto("/sponsors");

    await expect(
      page.getByRole("link", { name: "See past work and our reach" }),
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

  test("partnerships shows past brand work and links to the full brand list", async ({
    page,
  }) => {
    await page.goto("/sponsors/partnerships");
    const pastWork = page.locator("#past-work");
    await expect(
      pastWork.getByRole("img", { name: "Mall of America", exact: true }),
    ).toBeVisible();
    await expect(
      pastWork.getByRole("link", { name: /every brand/ }),
    ).toHaveAttribute("href", "/sponsors");
  });

  test("each way to partner links to a past example on the page", async ({
    page,
  }) => {
    await page.goto("/sponsors/partnerships");
    for (const [brand, slug] of [
      ["Colorado Rockies", "colorado-rockies"],
      ["Fanatics", "fanatics"],
      ["Mint Mobile", "mint-mobile"],
    ]) {
      await clickUntil(
        page
          .locator("#collaboration-formats")
          .getByRole("link", { name: new RegExp(brand) }),
        () => expect(page).toHaveURL(new RegExp(`#case-study-${slug}$`)),
      );
      await expect(page.locator(`#case-study-${slug}`)).toBeInViewport();
    }
  });

  test("the page menu jumps to a section and marks where you are", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/sponsors/partnerships");
    const link = page
      .getByRole("navigation", { name: "On this page" })
      .getByRole("link", { name: "How it works" });
    await clickUntil(link, () => expect(page).toHaveURL(/#how-it-works$/));
    await expect(link).toHaveAttribute("aria-current", "location");

    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(link).not.toHaveAttribute("aria-current", "location");
  });

  test("the monthly offer leads to a prefilled contact form", async ({
    page,
  }) => {
    await page.goto("/sponsors/partnerships");
    await clickUntil(page.getByRole("link", { name: /monthly backing/ }), () =>
      expect(page).toHaveURL(/\/sponsors#monthly-backers$/),
    );
    await page
      .locator("#monthly-backers")
      .getByRole("link", { name: "Become a Monthly Backer", exact: true })
      .click();

    await expect(page).toHaveURL(/detail=monthly-backer/);
    await expect(page.getByLabel("Subject")).toHaveValue(
      "Sponsorship Inquiry: Become a Monthly Backer",
    );
    await expect(page.getByLabel("Message")).toHaveValue(/\$250\/month/);
  });

  test("the contact page points brands to the partnership form", async ({
    page,
  }) => {
    await page.goto("/contact?topic=sponsorship");
    await page.getByRole("link", { name: "Use our partnership form" }).click();
    await expect(page).toHaveURL(
      /\/sponsors\/partnerships#partnership-intake$/,
    );
    await expect(page.getByLabel("Brand or agency")).toBeVisible();
  });

  test("the inquiry form can be cleared", async ({ page }) => {
    await page.goto("/sponsors/partnerships#partnership-intake");
    const brand = page.getByLabel("Brand or agency");
    await brand.fill("Ryan & Sons");
    await page.getByRole("button", { name: /Budget range/ }).click();
    await page.getByRole("option", { name: "$50k to $100k" }).click();

    await page.getByRole("button", { name: "Clear form" }).click();
    await expect(brand).toHaveValue("");
    await expect(
      page.getByRole("button", { name: /Budget range/ }),
    ).not.toContainText("$50k to $100k");
  });

  test("clearing the contact form also empties what a link filled in", async ({
    page,
  }) => {
    await page.goto("/contact?topic=sponsorship&detail=monthly-backer");
    const subject = page.getByLabel("Subject");
    await expect(subject).toHaveValue(/Monthly Backer/);
    await page.getByLabel("First Name").focus();

    await page.getByRole("button", { name: "Clear form" }).click();
    await expect(subject).toHaveValue("");
    await expect(page.getByLabel("Message")).toHaveValue("");
    await expect(
      page.getByRole("button", { name: /What kind of partnership/ }),
    ).toHaveCount(0);

    // Picking a reason again still fills the subject in.
    await page.getByRole("button", { name: /What can we help with/ }).click();
    await page.getByRole("option", { name: "Press & Media" }).click();
    await expect(subject).toHaveValue("Press Inquiry");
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

    await page.getByRole("button", { name: /Budget range/ }).click();
    await page.getByRole("option", { name: "$50k to $100k" }).click();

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
