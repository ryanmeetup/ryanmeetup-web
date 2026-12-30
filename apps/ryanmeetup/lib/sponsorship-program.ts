/** The one recurring option. Brand work is priced per project instead. */
export const monthlyBacker = {
  name: "Monthly Backer",
  price: 250,
  summary:
    "Not planning a campaign? Local and Ryan-owned businesses can keep Ryan Meetup running and get steady visibility in return.",
  deliverables: [
    "Your logo and a short description on our Sponsors page, linked to your website",
    "One grouped Instagram Stories recognition per quarter",
    "One sponsor spotlight per quarter in a social roundup",
    "Your logo in applicable event-recap content",
    "Inclusion in the annual sponsor thank-you recap",
    "A quarterly summary of logo clicks and Stories",
  ],
  // Three months, so every backer stays long enough for one round of the
  // quarterly perks.
  minimumTerm: "Three-month minimum, then month to month.",
  terms:
    "Billed monthly through Stripe. After three months, cancel anytime with 30 days' notice by email. Your logo stays up through your last paid month. Payments aren't refundable, but if we can't deliver a perk, we'll make it up or credit you.",
} as const;

export const collaborationTypes = [
  {
    slug: "event-sponsorship",
    name: "Event Sponsorship",
    shortName: "Event sponsorship",
    focus: "Community & in-person",
    description:
      "Anchor a Ryan Meetup event with boots-on-the-ground engagement, physical visibility, and the content that comes out of it.",
    bestFor: "Brands that want to show up where Ryans gather",
    /** The case study on the Partnerships page that shows this format. */
    exampleSlug: "colorado-rockies",
    typicallyIncludes: [
      "A named presence at a national event or a local chapter meetup",
      "On-site signage, giveaways, or a product moment built into the night",
      "A place in the recap photos, video, social posts, and RyanMeetup.com event page",
      "A verbal thank-you to the room from the Ryan running the event",
    ],
  },
  {
    slug: "custom-event",
    name: "Brand Activation",
    shortName: "Brand activation",
    focus: "Made for you",
    description:
      "A party, pop-up, or stunt we design with you around your launch, venue, or season, then fill with Ryans.",
    bestFor: "Brands and agencies that want their own moment",
    exampleSlug: "fanatics",
    typicallyIncludes: [
      "A concept and name written for your brand",
      "Ryan recruitment through our social channels and local chapters",
      "Run of show planned with your team, venue, and production partners",
      "A story built for press, social, and RyanMeetup.com before the doors open",
    ],
  },
  {
    slug: "brand-collaboration",
    name: "Brand Collaboration",
    shortName: "Brand collaboration",
    focus: "Built together",
    description:
      "A campaign, video, or product that uses the Ryans without needing an event. Bring a brief or a blank page.",
    bestFor: "Campaigns, content, and product tie-ins",
    exampleSlug: "mint-mobile",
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

/** What the intake offers for budget; "not sure" keeps the field honest. */
export const budgetRanges = [
  "Under $25k",
  "$25k to $50k",
  "$50k to $100k",
  "$100k or more",
  "Not sure yet",
] as const;

export const SPONSORSHIP_INBOX = "ryan@ryanmeetup.com";
export const MONTHLY_BACKERS_ANCHOR = "/sponsors/partnerships#monthly-backers";
