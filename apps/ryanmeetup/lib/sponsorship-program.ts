export const monthlyBackerTiers = [
  {
    slug: "community-backer",
    name: "Community Backer",
    price: 100,
    rank: 1,
    summary:
      "A low-commitment way for local and Ryan-owned businesses to show their support.",
    deliverables: [
      "Standard logo in the Monthly Backers grid, linked to your website",
      "Short company description beneath your roster logo",
      "Inclusion in the annual sponsor thank-you recap",
      "Annual visibility summary with Monthly Backers roster click totals",
    ],
  },
  {
    slug: "operations-partner",
    name: "Operations Partner",
    price: 250,
    rank: 2,
    summary:
      "Consistent multi-channel visibility that helps keep Ryan Meetup running.",
    deliverables: [
      "Everything in Community Backer",
      "Larger logo in the Monthly Backers grid, linked to your website",
      "One grouped Instagram Stories recognition per quarter",
      "One rotating sponsor spotlight per quarter in a social roundup",
      "Logo in applicable event-recap content",
      "Quarterly visibility summary covering roster clicks and Stories fulfillment",
    ],
  },
  {
    slug: "sustaining-partner",
    name: "Sustaining Partner",
    price: 500,
    rank: 3,
    summary:
      "Our highest recurring visibility level, including an agreed real-world presence.",
    deliverables: [
      "Everything in Operations Partner",
      "Larger linked logo in the first row of the Monthly Backers grid",
      "Logo on agreed physical signage at one National Event while you are a backer",
      "Verbal sponsor thank-you at that National Event",
      "Inclusion in that National Event's recap graphics or video credits",
      "One agreed on-site activation or product integration at that National Event, subject to venue and production requirements",
      "Limited category exclusivity while you are a backer, when agreed in writing and available",
    ],
  },
] as const;

export type MonthlyBackerTier = (typeof monthlyBackerTiers)[number];
export type MonthlyBackerTierSlug = MonthlyBackerTier["slug"];

export const collaborationTypes = [
  {
    slug: "event-sponsorship",
    name: "Event Sponsorship",
    shortName: "Event sponsorship",
    focus: "Community & in-person",
    description:
      "Anchor a Ryan Meetup event with boots-on-the-ground engagement, physical visibility, and the content that comes out of it.",
    bestFor: "Brands that want to show up where Ryans gather",
    typicallyIncludes: [
      "A named presence at a national event or a local chapter meetup",
      "On-site signage, giveaways, or a product moment built into the night",
      "Inclusion in the recap photos, video, and social coverage",
      "A verbal thank-you to the room from the Ryan running the event",
    ],
  },
  {
    slug: "custom-event",
    name: "Custom Brand Event",
    shortName: "Custom event",
    focus: "Made for you",
    description:
      "An in-person event we design with you around your launch, venue, or season, then fill with Ryans.",
    bestFor: "Brands and agencies that want their own moment",
    typicallyIncludes: [
      "A concept and name written for your brand",
      "Ryan recruitment through our social channels and local chapters",
      "Run of show planned with your team, venue, and production partners",
      "A story built for press and social before the doors open",
    ],
  },
  {
    slug: "brand-collaboration",
    name: "Custom Brand Collaboration",
    shortName: "Custom collaboration",
    focus: "Built together",
    description:
      "A campaign, video, or product that uses the Ryans without needing an event. Bring a brief or a blank page.",
    bestFor: "Campaigns, content, and product tie-ins",
    typicallyIncludes: [
      "A format invented for the campaign—a challenge, a series, a one-off spectacle",
      "Creative scoped with your team before anything gets priced",
      "Content and press built around the idea instead of bolted onto it",
      "Timing and market chosen to fit the brand's calendar",
    ],
  },
  {
    slug: "not-sure",
    name: "Not Sure Yet",
    shortName: "Not sure yet",
    focus: "Find the fit",
    description:
      "Share the outcome you want and we will determine which format gets you there.",
    bestFor: "Teams that know their goal but not the format",
    typicallyIncludes: [
      "A short call to talk through the outcome you are after",
      "A recommendation on which format fits the goal",
      "A scoped proposal once the direction is clear",
    ],
  },
] as const;

/** The formats we present up front; "not sure yet" is an intake choice only. */
export const scopedCollaborationTypes = collaborationTypes.filter(
  (type) => type.slug !== "not-sure",
);

export type CollaborationType = (typeof collaborationTypes)[number];
export type CollaborationTypeSlug = CollaborationType["slug"];

export const getMonthlyBackerTier = (slug?: string) =>
  monthlyBackerTiers.find((tier) => tier.slug === slug);

export const getMonthlyBackerTierRank = (slug?: string) =>
  getMonthlyBackerTier(slug)?.rank ?? 0;

export const SPONSORSHIP_INBOX = "ryan@ryanmeetup.com";
export const MONTHLY_BACKERS_ANCHOR = "/sponsors/partnerships#monthly-backers";
