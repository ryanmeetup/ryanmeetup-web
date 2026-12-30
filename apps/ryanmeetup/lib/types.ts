// Types
import type { ReactNode } from "react";

// #region Contentful Types
// Field types below mirror the live Contentful content types (space
// w9mi0d3x7ytr, master). Fields the content type marks optional are optional
// here, and Date fields are the ISO strings the SDK delivers. Change a type only
// alongside its content type, and keep lib/test-fixtures/cms.ts in step.

type ContentfulFile = {
  contentType: string;
  details: {
    image: {
      height: number;
      width: number;
    };
    size: number;
  };
  fileName: string;
  url: string;
};

/** A linked asset as the SDK resolves it. */
type ContentfulImage = {
  sys?: { id: string };
  fields: {
    title: string;
    description?: string;
    file: ContentfulFile;
  };
};
// #endregion

// #region Ryan Meetup Types
/** Contentful `event`. */
type RyanEvent = {
  coverImage: ContentfulImage;
  description: string;
  href: string;
  title: string;
  /** ISO date, e.g. "2026-12-05". */
  date: string;
  /** Editors' display string, e.g. "Sat, Dec 5, 2026 @ 6:00 PM MST". */
  dateTime: string;
  city: string;
  venue: string;
  chapter: string[];
};

/** Contentful `faq`. */
type FrequentlyAskedQuestion = {
  question: string;
  answer: string;
  type: "home" | "chapter" | "baseball";
  loadOrder?: number;
};

/** Contentful `article`. */
type Article = {
  title: string;
  author: string;
  outlet: string;
  href: string;
  /** ISO date. */
  publishDate: string;
  /** Editors' display date, e.g. "9/25/2026". */
  publishedOn: string;
  thumbnail?: ContentfulImage;
};

/** Contentful `gallery`. */
type MediaEvent = {
  title: string;
  /** ISO date. */
  date?: string;
  /** Editors' display date, e.g. "9/12/2026". */
  eventDate: string;
  bgImage: ContentfulImage;
  photoUrl: string;
  credits?: string[];
};

/** Contentful `locations`. */
type Location = {
  locationName: string;
  coordinates: {
    lat: number;
    lon: number;
  };
  city: string;
  locationType:
    | "Ryan Hub"
    | "Event Location"
    | "Ryan-Owned Business"
    | "Ryan-Named Business"
    | "Chapter";
  eventName?: string;
  /** ISO date. */
  eventDate?: string;
  image?: ContentfulImage;
};

/** Contentful `farthest`. */
type TravelingRyan = {
  fullName: string;
  headshot: ContentfulImage;
  traveledTo: string;
  traveledFrom: string;
  milesTraveled: number;
  event: string;
  /** ISO date. */
  date: string;
  eventDate: string;
  instagram?: string;
};

/** Contentful `champion`. */
type ChampionRyan = {
  fullName: string;
  fullName2?: string;
  headshot: ContentfulImage;
  event: string;
  /** ISO date. */
  date: string;
  eventDate: string;
  instagram?: string;
  instagram2?: string;
  title: string;
  location: string;
};

/** Contentful `leaderboard`. */
type RepeatRyan = {
  // The Contentful entry id, which is the only thing telling two Ryans with
  // the same name apart.
  id: string;
  fullName: string;
  headshot: ContentfulImage;
  basedIn: string;
  eventsAttended: string[];
};

/** A downloadable Ryan Meetup flyer bundled with the site, not from Contentful. */
type Flyer = {
  title: string;
  src: string;
};

/** Contentful `flyer`. */
type EventFlyer = {
  title: string;
  /** ISO date. */
  date: string;
  src: ContentfulImage;
};

/** Contentful `chapter`. */
type RyanChapter = {
  city: string;
  slug: string;
  state: string;
  coverImage: ContentfulImage;
  avatar?: ContentfulImage;
  whatsAppLink?: string;
  chapterLeads?: string[];
  instagram: string;
  active: boolean;
  seoImage?: ContentfulImage;
};

/** Contentful `sponsor`. */
type Sponsor = {
  name: string;
  href: string;
  active: boolean;
  partnershipType?:
    "Recurring Sponsor" | "Featured Brand Partner" | "Community Supporter";
  /** Left over from the three-tier program; nothing reads it now. */
  backerTier?: "community-backer" | "operations-partner" | "sustaining-partner";
  backerDescription?: string;
  darkModeImage?: ContentfulImage;
  lightModeImage?: ContentfulImage;
};

/** Contentful `outlets`. */
type Outlet = {
  title: string;
  href: string;
  darkModeImage: ContentfulImage;
  lightModeImage: ContentfulImage;
};

/** Contentful `testimony`. */
type Testimonial = {
  lastName: string;
  headshot?: ContentfulImage;
  quote: string;
  location: string;
};
// #endregion

type Route = {
  icon: ReactNode;
  text: string;
  href: string;
  description?: string;
};

type ContactFormFields = {
  firstName: string;
  lastName: string;
  email: string;
  topic: string;
  detail: string;
  subject: string;
  message: string;
};

/**
 * One host team in the Ryan Baseball Classic (Contentful `baseballTeam`).
 * Each team hosts a single Ryan night. `servesStates` and `servesCities` list
 * the places without a team of their own that this one covers, so a Vermont
 * Ryan filtering by state still finds the closest game.
 */
type BaseballTeam = {
  name: string;
  slug: string;
  logo: ContentfulImage;
  city: string;
  /** Two-letter postal abbreviation, e.g. "NH". */
  state: string;
  venue?: string;
  coordinates: {
    lat: number;
    lon: number;
  };
  /** ISO date, e.g. "2027-06-12". */
  gameDate: string;
  ticketUrl: string;
  servesStates?: string[];
  servesCities?: string[];
};

type Charity = {
  title: string;
  amount: string;
  href: string;
  avatars?: ContentfulImage[];
  hrefs?: string[];
};

export type {
  RyanEvent,
  TravelingRyan,
  ChampionRyan,
  RepeatRyan,
  FrequentlyAskedQuestion,
  Article,
  MediaEvent,
  Location,
  ContentfulImage,
  Route,
  Flyer,
  ContactFormFields,
  RyanChapter,
  Sponsor,
  Outlet,
  Testimonial,
  Charity,
  EventFlyer,
  BaseballTeam,
};
