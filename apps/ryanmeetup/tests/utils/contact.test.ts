import { expect, test } from "@playwright/test";

import { buildContactHref, contactHrefs, contactTopics } from "@/utils/contact";
import { monthlyBacker } from "@/lib/sponsorship-program";

const findTopic = (value: string) =>
  contactTopics.find((topic) => topic.value === value);

test.describe("contact topics", () => {
  test("topic and detail slugs are unique", () => {
    const values = contactTopics.map((topic) => topic.value);
    expect(new Set(values).size).toBe(values.length);

    for (const topic of contactTopics) {
      const details = topic.detail?.options.map((option) => option.value) ?? [];
      expect(new Set(details).size).toBe(details.length);
    }
  });

  test("every topic can seed a subject and route somewhere", () => {
    for (const topic of contactTopics) {
      expect(topic.subject).not.toBe("");
      expect(topic.routeTo).toMatch(/@/);
    }
  });

  test("buildContactHref encodes topic, detail, and source", () => {
    expect(buildContactHref("chapters")).toBe("/contact?topic=chapters");
    expect(
      buildContactHref("chapters", {
        detail: "chapter-question",
        source: "chapter:San Diego",
      }),
    ).toBe(
      "/contact?topic=chapters&detail=chapter-question&source=chapter%3ASan+Diego",
    );
  });

  test("prebuilt CTA links point at real topics and details", () => {
    for (const href of Object.values(contactHrefs)) {
      // Some CTAs email a partner directly (RY-D order help goes to the
      // fulfillment inbox); only contact-form links carry topics.
      if (href.startsWith("mailto:")) continue;
      const params = new URLSearchParams(href.split("?")[1]);
      const topic = findTopic(params.get("topic") ?? "");
      expect(topic, `unknown topic in ${href}`).toBeTruthy();

      const detail = params.get("detail");
      if (detail) {
        const options = topic?.detail?.options ?? [];
        expect(
          options.some((option) => option.value === detail),
          `unknown detail in ${href}`,
        ).toBe(true);
      }
    }
  });

  test("sponsorship CTA links keep topic, detail, and source synchronized", () => {
    expect(contactHrefs.monthlyBacker).toBe(
      "/contact?topic=sponsorship&detail=monthly-backer&source=sponsors",
    );
    expect(contactHrefs.partnershipsMonthlyBacker).toBe(
      "/contact?topic=sponsorship&detail=monthly-backer&source=partnerships",
    );
    expect(contactHrefs.eventSponsorship).toBe(
      "/contact?topic=sponsorship&detail=event-sponsorship&source=partnerships",
    );
    expect(contactHrefs.brandCollaboration).toBe(
      "/contact?topic=sponsorship&detail=brand-collaboration&source=partnerships",
    );
  });

  test("join-the-team roles route chapter leads and ask about specific roles", () => {
    const options = findTopic("join-team")?.detail?.options ?? [];
    const option = (value: string) =>
      options.find((candidate) => candidate.value === value);

    expect(option("chapter-lead")?.routeTo).toBe("chapters@ryanmeetup.com");
    expect(option("core-team")).toBeTruthy();
    expect(option("other-help")?.followUp?.label).toBe(
      "What role do you have in mind?",
    );
    expect(options.filter((candidate) => candidate.followUp)).toHaveLength(1);
  });

  test("every map request asks for the place it is about", () => {
    const options = findTopic("map")?.detail?.options ?? [];

    expect(options.map((option) => option.value)).toEqual([
      "add-city",
      "add-business",
      "correct-listing",
      "remove-listing",
    ]);
    // The follow-up is a required field, so no map request can be sent
    // without a city, business, or pin named in it.
    for (const option of options) {
      expect(option.followUp?.label).toBeTruthy();
    }
  });

  test("Monthly Backer inquiries mention the current price", () => {
    const option = findTopic("sponsorship")?.detail?.options.find(
      (candidate) => candidate.value === "monthly-backer",
    );

    expect(option?.message).toContain(`$${monthlyBacker.price}/month`);
  });
});
