import { test, expect } from "@playwright/test";

test("removed Rytoberfest route returns 404", async ({ request }) => {
  const response = await request.get("/rytoberfest");
  expect(response.status()).toBe(404);
});

test("missing pages offer a way back to meetups", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("bryanCheck", "true"));
  const response = await page.goto("/missing-ryan-page");
  expect(response?.status()).toBe(404);
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(
    "Wrong turn.Right Ryans.",
  );
  await expect(
    main.getByRole("link", { name: "Meetup home", exact: true }),
  ).toHaveAttribute("href", "/");
  await expect(
    main.getByRole("link", { name: "Contact Ryan Meetup", exact: true }),
  ).toHaveAttribute("href", "/contact");
  await main.getByRole("link", { name: "Find a meetup", exact: true }).click();
  await expect(page).toHaveURL(/\/events$/);
  await expect(
    page.getByRole("heading", { name: /Wrong turn\.\s*Right Ryans\./ }),
  ).toHaveCount(0);
});

const contentRoutes = [
  { path: "/" },
  { path: "/about" },
  { path: "/awards" },
  { path: "/ryd" },
  { path: "/charity" },
  { path: "/chapters" },
  { path: "/contact" },
  { path: "/contribute" },
  { path: "/donate" },
  { path: "/events" },
  { path: "/flyers" },
  { path: "/gallery" },
  { path: "/goodbye", expectText: "Goodbye, Bryan." },
  { path: "/map" },
  { path: "/press" },
  { path: "/rsvp", expectText: "Ryan Meetup returns to California" },
  { path: "/sponsors" },
  { path: "/sponsors/partnerships" },
];

const redirectRoutes = [
  { path: "/ryd/verify", location: "https://forms.gle/Zyv93AV4okJ6jsUo6" },
  { path: "/cards", location: "/ryd" },
  { path: "/cards/verify", location: "/ryd/verify" },
  { path: "/partnerships", location: "/sponsors/partnerships" },
  {
    path: "/chapters/pilot",
    location:
      "https://docs.google.com/document/d/1iJb9DYWPmT8mWeUMw3Da9qCpyPRtDPkfP5w6F4HapqA/edit?tab=t.0",
  },
  { path: "/discord", location: "https://discord.gg/8rPPQMtZCp" },
  {
    path: "/guidelines",
    location:
      "https://docs.google.com/document/d/1P6fcP5mrHKMhzQ5lckbxo94JMEoHIogvLKhZ3wks8Z8/edit?tab=t.0#heading=h.l91gr6ixwskv",
  },
  { path: "/chapter-lead", location: "https://form.typeform.com/to/TZkv7rua" },
  {
    path: "/hockey",
    location: "https://partiful.com/e/P5vBoqdijeznyyCOVfTp?",
  },
  { path: "/join", location: "https://partiful.com/u/sJG4HpH0wS3ZA3YkzaL5" },
  { path: "/merch", location: "https://store.ryanmeetup.com/" },
  { path: "/newsletter", location: "https://ryanmeetup.kit.com/49a74eff6b" },
  {
    path: "/ryanday",
    location: "https://partiful.com/e/52AEebHoL4MkLoQbPKaE?c=oV8JR0Ko",
  },
  { path: "/ryanday/join", location: "https://meet.google.com/smt-ubsk-aeo" },
  {
    path: "/wild",
    location:
      "https://seatgeek.com/minnesota-wild-tickets/2-15-2027-saint-paul-minnesota-grand-casino-arena/nhl/18369618?sgo_ac=RYAN&quantity=1",
  },
  {
    path: "/whatsapp",
    location: "https://chat.whatsapp.com/LeI37a2AlMk0OmMfhXPNvq",
  },
];

test.describe("content pages", () => {
  for (const route of contentRoutes) {
    test(`${route.path} loads`, async ({ page }) => {
      const response = await page.goto(route.path);
      expect(response?.ok()).toBeTruthy();

      await expect(page).toHaveTitle(/Ryan Meetup/);

      if (route.expectText) {
        await expect(page.getByText(route.expectText)).toBeVisible();
        return;
      }

      await expect(page.getByRole("main")).toBeVisible();
    });
  }
});

test.describe("page metadata", () => {
  test("pages pass a short title and the layout adds the site name", async ({
    page,
  }) => {
    await page.goto("/contact");
    await expect(page).toHaveTitle("Contact Us | Ryan Meetup");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      "https://ryanmeetup.com/contact",
    );
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      "content",
      "Contact Us",
    );
    await expect(
      page.locator('meta[property="og:image"]').first(),
    ).toHaveAttribute("content", /^https:\/\/ryanmeetup\.com\//);
  });

  test("the home page title is not repeated by the template", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(
      "Ryan Meetup | Events for People Named Ryan",
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      "https://ryanmeetup.com",
    );
  });

  test("a missing page has no canonical address", async ({ page }) => {
    await page.goto("/missing-ryan-page");
    await expect(page).toHaveTitle("Page not found | Ryan Meetup");
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/,
    );
  });
});

test.describe("redirect pages", () => {
  for (const route of redirectRoutes) {
    test(`${route.path} redirects`, async ({ request }) => {
      const response = await request.get(route.path, { maxRedirects: 0 });
      expect([301, 302, 307, 308]).toContain(response.status());
      expect(response.headers().location).toBe(route.location);
    });
  }
});
