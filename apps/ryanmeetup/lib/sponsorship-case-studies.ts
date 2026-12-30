/**
 * Past brand work shown on the Partnerships page. Every number here has to
 * match the linked coverage: use the count the outlet reported, and call a
 * record self-proclaimed unless Guinness World Records verified it.
 * We found no coverage of Copa del Ryan or Happy Ryday to You, so their
 * turnout is Ryan Meetup's own count.
 */
export type SponsorshipCaseStudy = {
  slug: string;
  /** Reads after "with", so include "the" where it belongs. */
  brand: string;
  title: string;
  where: string;
  /** The headline turnout, short enough to read at a glance. */
  turnout: string;
  summary: string;
  brandRole: string;
  image: { src: string; alt: string };
  /** Coverage, or the event's photos when there is none. */
  links: { label: string; href: string }[];
};

export const sponsorshipCaseStudies: SponsorshipCaseStudy[] = [
  {
    slug: "mall-of-america",
    brand: "Mall of America",
    title: "Ryde the Ryan Coaster",
    where: "Bloomington, MN, July 2026",
    turnout: "1,000 Ryans",
    summary:
      "Ryans filled the Mall of America rotunda, then rode a roller coaster together for a self-proclaimed world record.",
    brandRole:
      "The rotunda became the “Rytunda,” the Pepsi Orange Streak became the Ryan Coaster, and every Ryan rode free.",
    image: {
      src: "/group-photos/ryancoaster.jpeg",
      alt: "Hundreds of Ryans cheering in the Mall of America rotunda",
    },
    links: [
      {
        label: "FOX 9",
        href: "https://www.fox9.com/news/mall-america-hosts-1000-ryans-self-proclaimed-roller-coaster-world-record",
      },
      {
        label: "USA Today",
        href: "https://www.usatoday.com/story/news/nation/2026/06/03/ryan-mall-of-america-record-attempt/90386761007/",
      },
      {
        label: "Star Tribune",
        href: "https://www.startribune.com/look-out-minnesota-the-ryans-are-here/601871868",
      },
    ],
  },
  {
    slug: "fanatics",
    brand: "Fanatics",
    title: "Copa del Ryan",
    where: "Brooklyn, NY, June 2026",
    turnout: "About 250 Ryans",
    summary:
      "When soccer star Lamine Yamal went viral for telling a fan his name was “Ryan,” we turned the joke into an all-Ryan World Cup watch party.",
    brandRole:
      "We partnered with Fanatics to throw the party, put Ryans in matching No. 19 Spain jerseys and make content around the whole night.",
    image: {
      src: "/group-photos/copadelryan.jpeg",
      alt: "A Brooklyn bar packed with Ryans in matching orange Spain jerseys, one with RYAN on the back",
    },
    links: [
      {
        label: "Event photos",
        href: "https://photos.app.goo.gl/coKe8fXdo2Ect7i29",
      },
    ],
  },
  {
    slug: "mint-mobile",
    brand: "Mint Mobile",
    title: "Happy Ryday to You",
    where: "New York, NY, October 2024",
    turnout: "About 100 Ryans",
    summary:
      "Mint Mobile and Ryan Meetup set out to wish “Ryan” a happy birthday on October 23. Nobody told us they meant Ryan Reynolds, so we threw a party for every Ryan we could find with the same birthday.",
    brandRole:
      "On very short notice, we filled a Ryan-named bar together, with co-branded shirts, cake, gifts and a cardboard Reynolds, then turned the night into a video for Mint Mobile's TikTok.",
    image: {
      src: "/group-photos/mintmobile.jpeg",
      alt: "Ryans in party hats and “Happy Ryday to You” shirts under a banner reading “Happy Birthday Ryan, from the Ryans”",
    },
    links: [
      {
        label: "Mint Mobile's TikTok",
        href: "https://www.tiktok.com/@mintmobile/video/7429008647381912875",
      },
    ],
  },
  {
    slug: "colorado-rockies",
    brand: "the Colorado Rockies",
    title: "Ryans @ Rockies",
    where: "Denver, CO, June 2025",
    turnout: "About 600 Ryans",
    summary:
      "Ryans met at a Denver bar, walked to Coors Field together and watched the Rockies' own Ryan McMahon hit a home run.",
    brandRole:
      "The Rockies invited the group, gave it a ceremonial first pitch and put the Ryans on the scoreboard.",
    image: {
      src: "/group-photos/rockies.jpg",
      alt: "Ryans in the Coors Field stands, four with R-Y-A-N painted across their chests",
    },
    links: [
      {
        label: "ESPN",
        href: "https://www.espn.com/mlb/story/_/id/45587300/colorado-rockies-ryan-record-meetup-coors-field",
      },
      {
        label: "OutKick",
        href: "https://www.outkick.com/sports/rockies-players-named-ryan-shine-front-600-other-ryans-ryan-night-coors-field",
      },
      {
        label: "SportsCenter",
        href: "https://www.youtube.com/watch?v=rIf6rpq8Ob4",
      },
    ],
  },
  {
    slug: "minnesota-twins",
    brand: "the Minnesota Twins",
    title: "Ryan Baseball Classic",
    where: "Minneapolis, MN, July 2026",
    turnout: "Hundreds of Ryans",
    summary:
      "The day after the Ryan Coaster, Ryans took over Target Field, starting with a pregame party at Cowboy Jack's.",
    brandRole:
      "The Twins hosted a Ryan Baseball Classic game day with an on-field Ryan parade.",
    image: {
      src: "/group-photos/rbc.jpeg",
      alt: "Ryans in the Target Field stands holding Let's Go Ryan signs",
    },
    links: [
      {
        label: "KVRR News",
        href: "https://www.kvrr.com/sports/hundreds-of-ryans-take-over-target-field-for-twins-ryan-baseball-classic/article_caf37a49-9022-4dc3-b9e4-3016335bcde8.html",
      },
    ],
  },
];
