import { createImage } from "./images";

/**
 * The test Contentful space: entry fields per content type, shaped the way the
 * SDK delivers them. Linked assets arrive resolved, Date fields arrive as ISO
 * strings, and only fields the content type defines appear. Names are plainly
 * fixtures, so none of this can be mistaken for a real event, sponsor or claim.
 */

const day = 86_400_000;
/** An ISO date `days` from now, so upcoming and past stay upcoming and past. */
const fromToday = (days: number) =>
  new Date(Date.now() + days * day).toISOString().slice(0, 10);
/** "9/25/2026": how editors write article and gallery dates. */
const slashDate = (iso: string) => {
  const [year, month, dayOfMonth] = iso.split("-").map(Number);
  return `${month}/${dayOfMonth}/${year}`;
};
/** "Sat, Dec 5, 2026 @ 6:00 PM EST": how editors write an event's time. */
const eventTime = (iso: string) =>
  `${new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  })} @ 6:00 PM EST`;

const upcoming = fromToday(21);
const past = fromToday(-60);
const chapterPast = fromToday(-90);

type Fields = Record<string, unknown>;

const cmsEntries: Record<string, Fields[]> = {
  event: [
    {
      coverImage: createImage("upcoming-event.png"),
      title: "Fixture Ryan Meetup",
      description: "An upcoming test meetup for every Ryan.",
      href: "https://example.com/events/fixture-ryan-meetup",
      date: upcoming,
      dateTime: eventTime(upcoming),
      city: "New York, NY",
      venue: "Fixture Hall",
      chapter: ["Main"],
    },
    {
      coverImage: createImage("past-event.png"),
      title: "Past Fixture Meetup",
      description: "A test meetup that already happened.",
      href: "https://example.com/events/past-fixture-meetup",
      date: past,
      dateTime: eventTime(past),
      city: "New York, NY",
      venue: "Fixture Hall",
      chapter: ["Main"],
    },
    {
      coverImage: createImage("chapter-event.png"),
      title: "Fixture Chapter Social",
      description: "A test chapter event.",
      href: "https://example.com/events/fixture-chapter-social",
      date: chapterPast,
      dateTime: eventTime(chapterPast),
      city: "Chicago, IL",
      venue: "Fixture Tavern",
      chapter: ["Chicago"],
    },
  ],
  faq: [
    {
      question: "Who can come to a fixture meetup?",
      answer: "Anyone named Ryan who can pass the **test**.",
      type: "home",
      loadOrder: 1,
    },
    {
      question: "Is this a chapter-only fixture question?",
      answer: "Yes, and the home page should not show it.",
      type: "chapter",
    },
    {
      question: "Does my fixture ticket include a nametag?",
      answer: "Every fixture ticket does.",
      type: "baseball",
    },
  ],
  article: [
    {
      title: "Fixture Outlet Covers the Ryans",
      author: "Fixture Reporter",
      outlet: "Fixture Outlet",
      href: "https://example.com/press/fixture-outlet",
      publishDate: fromToday(-14),
      publishedOn: slashDate(fromToday(-14)),
      thumbnail: createImage("article.png"),
    },
    {
      // Thumbnail is optional in the content type.
      title: "Second Fixture Feature",
      author: "Another Reporter",
      outlet: "Fixture Weekly",
      href: "https://example.com/press/fixture-weekly",
      publishDate: fromToday(-200),
      publishedOn: slashDate(fromToday(-200)),
    },
  ],
  gallery: [
    {
      title: "Fixture Gallery Night",
      date: past,
      eventDate: slashDate(past),
      bgImage: createImage("gallery.png"),
      photoUrl: "https://example.com/photos/fixture-gallery-night",
      credits: ["Fixture Photographer"],
    },
  ],
  sponsor: [
    {
      name: "Fixture Sponsor Co.",
      darkModeImage: createImage("sponsor-dark.png"),
      lightModeImage: createImage("sponsor-light.png"),
      href: "https://example.com/sponsors/fixture-sponsor",
      active: true,
      partnershipType: "Recurring Sponsor",
      backerTier: "operations-partner",
      backerDescription: "Keeps fixture meetups stocked.",
    },
    {
      // A recurring backer whose support has ended.
      name: "Lapsed Fixture Backer",
      darkModeImage: createImage("lapsed-dark.png"),
      lightModeImage: createImage("lapsed-light.png"),
      href: "https://example.com/sponsors/lapsed-fixture-backer",
      active: false,
      partnershipType: "Recurring Sponsor",
    },
    {
      name: "Retired Fixture Brand",
      darkModeImage: createImage("retired-dark.png"),
      lightModeImage: createImage("retired-light.png"),
      href: "https://example.com/sponsors/retired-fixture-brand",
      active: false,
      partnershipType: "Featured Brand Partner",
    },
  ],
  outlets: [
    {
      title: "Fixture Outlet",
      href: "https://example.com/outlets/fixture-outlet",
      darkModeImage: createImage("outlet-dark.png"),
      lightModeImage: createImage("outlet-light.png"),
    },
  ],
  testimony: [
    {
      lastName: "Fixture",
      headshot: createImage("headshot.png"),
      quote: "Best fixture I have ever attended.",
      location: "Testville, NY",
    },
  ],
  charitableEfforts: [
    {
      title: "Fixture Food Drive",
      amount: "$1,250",
      href: "https://example.com/charity/fixture-food-drive",
      avatars: [createImage("donor.png")],
      hrefs: ["https://example.com/donors/fixture-donor"],
    },
    {
      title: "Fixture Book Fund",
      amount: "$500",
      href: "https://example.com/charity/fixture-book-fund",
    },
  ],
  flyer: [
    {
      title: "Fixture Meetup Flyer",
      date: past,
      src: createImage("flyer.png"),
    },
  ],
  chapter: [
    {
      city: "Chicago",
      slug: "chicago",
      state: "IL",
      coverImage: createImage("chicago.png"),
      whatsAppLink: "https://example.com/whatsapp/chicago",
      chapterLeads: ["Ryan Fixture"],
      instagram: "https://example.com/instagram/chicago",
      active: true,
    },
    {
      city: "Testopolis",
      slug: "testopolis",
      state: "TX",
      coverImage: createImage("testopolis.png"),
      instagram: "https://example.com/instagram/testopolis",
      active: false,
    },
  ],
};

export { cmsEntries };
