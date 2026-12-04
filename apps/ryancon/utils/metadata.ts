import { createPageMetadataBuilder } from "@ryanmeetup/metadata";
import type { PageMetadataImage } from "@ryanmeetup/metadata";

const SITE_NAME = "RyanCon";
const SITE_URL = "https://www.ryancon.org";
const SITE_DESCRIPTION =
  "A world record breaking event organized by Ryans, for Ryans. Brought to you by the Ryan Meetup.";

const DEFAULT_IMAGE: PageMetadataImage = {
  url: "/group-photos/rockies.jpg",
  width: 3490,
  height: 2328,
  alt: "Ryan Meetup group photo",
};

const buildPageMetadata = createPageMetadataBuilder({
  siteName: SITE_NAME,
  siteUrl: SITE_URL,
});

export {
  buildPageMetadata,
  DEFAULT_IMAGE,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
};
