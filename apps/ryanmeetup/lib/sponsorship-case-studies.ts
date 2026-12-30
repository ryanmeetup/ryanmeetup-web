/**
 * Past brand work shown on the Partnerships page. Every number here has to
 * match the linked coverage: use the count the outlet reported, and call a
 * record self-proclaimed unless Guinness World Records verified it.
 * We found no coverage of Copa del Ryan or Happy Ryday to You, so their
 * turnout is Ryan Meetup's own count.
 */
export type SponsorshipCaseStudy = {
  slug: string;
  brand: string;
  /**
   * The brand's dark-background logo with its blank margins trimmed off, so
   * every logo lines up in its photo. Sizes are the file's own.
   */
  logo: { src: string; width: number; height: number };
  title: string;
  location: string;
  date: string;
  /** The headline turnout, short enough to read at a glance. */
  turnout: string;
  /** One short paragraph: what happened and what the brand and Ryans did. */
  summary: string;
  image: { src: string; alt: string };
  /** Coverage, or the event's photos when there is none. */
  links: {
    kind: "press" | "video" | "photos";
    label: string;
    href: string;
  }[];
};

export const sponsorshipCaseStudies: SponsorshipCaseStudy[] = [
  {
    slug: "mall-of-america",
    brand: "Mall of America",
    logo: {
      src: "/logos/case-studies/mall-of-america.png",
      width: 400,
      height: 226,
    },
    title: "Ryde the Ryan Coaster",
    location: "Bloomington, MN",
    date: "July 2026",
    turnout: "1,000 Ryans",
    summary:
      "Ryans filled the Mall of America rotunda, renamed the “Rytunda,” then rode the Ryan Coaster together, free, for a self-proclaimed world record.",
    image: {
      src: "/group-photos/ryancoaster.jpeg",
      alt: "Hundreds of Ryans cheering in the Mall of America rotunda",
    },
    links: [
      {
        kind: "press",
        label: "FOX 9",
        href: "https://www.fox9.com/news/mall-america-hosts-1000-ryans-self-proclaimed-roller-coaster-world-record",
      },
      {
        kind: "press",
        label: "USA Today",
        href: "https://www.usatoday.com/story/news/nation/2026/06/03/ryan-mall-of-america-record-attempt/90386761007/",
      },
      {
        kind: "press",
        label: "Star Tribune",
        href: "https://www.startribune.com/look-out-minnesota-the-ryans-are-here/601871868",
      },
    ],
  },
  {
    slug: "fanatics",
    brand: "Fanatics",
    logo: {
      src: "/logos/case-studies/fanatics.png",
      width: 518,
      height: 111,
    },
    title: "Copa del Ryan",
    location: "Brooklyn, NY",
    date: "June 2026",
    turnout: "About 250 Ryans",
    summary:
      "Lamine Yamal went viral for telling a fan his name was “Ryan,” so we partnered with Fanatics on an all-Ryan World Cup watch party, with matching No. 19 Spain jerseys and content from the whole night.",
    image: {
      src: "/group-photos/copadelryan.jpeg",
      alt: "A Brooklyn bar packed with Ryans in matching orange Spain jerseys, one with RYAN on the back",
    },
    links: [
      {
        kind: "photos",
        label: "Event photos",
        href: "https://photos.app.goo.gl/coKe8fXdo2Ect7i29",
      },
    ],
  },
  {
    slug: "mint-mobile",
    brand: "Mint Mobile",
    logo: {
      src: "/logos/case-studies/mint-mobile.png",
      width: 507,
      height: 95,
    },
    title: "Happy Ryday to You",
    location: "New York, NY",
    date: "October 2024",
    turnout: "About 100 Ryans",
    summary:
      "We partnered with Mint Mobile to wish “Ryan” a happy birthday. Nobody told us they meant Ryan Reynolds, so on very short notice we threw a party for every Ryan we could find with the same birthday.",
    image: {
      src: "/group-photos/mintmobile.jpeg",
      alt: "Ryans in party hats and “Happy Ryday to You” shirts under a banner reading “Happy Birthday Ryan, from the Ryans”",
    },
    links: [
      {
        kind: "video",
        label: "Mint Mobile's TikTok",
        href: "https://www.tiktok.com/@mintmobile/video/7429008647381912875",
      },
    ],
  },
  {
    slug: "colorado-rockies",
    brand: "Colorado Rockies",
    logo: {
      src: "/logos/case-studies/colorado-rockies.png",
      width: 398,
      height: 281,
    },
    title: "Ryans @ Rockies",
    location: "Denver, CO",
    date: "June 2025",
    turnout: "About 600 Ryans",
    summary:
      "The Rockies gave the Ryans a ceremonial first pitch and a spot on the scoreboard. Their own Ryan McMahon gave them a home run.",
    image: {
      src: "/group-photos/rockies.jpg",
      alt: "Ryans in the Coors Field stands, four with R-Y-A-N painted across their chests",
    },
    links: [
      {
        kind: "press",
        label: "ESPN",
        href: "https://www.espn.com/mlb/story/_/id/45587300/colorado-rockies-ryan-record-meetup-coors-field",
      },
      {
        kind: "press",
        label: "OutKick",
        href: "https://www.outkick.com/sports/rockies-players-named-ryan-shine-front-600-other-ryans-ryan-night-coors-field",
      },
      {
        kind: "video",
        label: "SportsCenter",
        href: "https://www.youtube.com/watch?v=rIf6rpq8Ob4",
      },
    ],
  },
  {
    slug: "minnesota-twins",
    brand: "Minnesota Twins",
    logo: {
      src: "/logos/case-studies/minnesota-twins.png",
      width: 237,
      height: 237,
    },
    title: "Ryan Baseball Classic",
    location: "Minneapolis, MN",
    date: "July 2026",
    turnout: "Hundreds of Ryans",
    summary:
      "Ryans took over Target Field for a Ryan Baseball Classic game day, with a pregame party and an on-field Ryan parade.",
    image: {
      src: "/group-photos/rbc.jpeg",
      alt: "Ryans in the Target Field stands holding Let's Go Ryan signs",
    },
    links: [
      {
        kind: "press",
        label: "KVRR News",
        href: "https://www.kvrr.com/sports/hundreds-of-ryans-take-over-target-field-for-twins-ryan-baseball-classic/article_caf37a49-9022-4dc3-b9e4-3016335bcde8.html",
      },
    ],
  },
];
