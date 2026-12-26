// Utilities
import { createRedirectPage } from "@/utils/redirect";

const { metadata, RedirectPage } = createRedirectPage({
  url: "https://partiful.com/e/TUGe50sNhsnpu0BHpu8P?c=322xezRr",
  metadata: {
    title: "RSVP to St. Ryan's Day 4",
    description:
      "RSVP to St. Ryan's Day 4 in Nashville, Tennessee on March 20, 2027.",
    canonical: "/srd",
    image: {
      url: "/group-photos/stryan2.jpg",
      width: 1437,
      height: 958,
    },
    keywords: [
      "st ryans day",
      "st ryans day 4",
      "ryan meetup st ryans day",
      "ryan meetup nashville",
      "ryan meetup tennessee",
      "ryan meetup march 2027",
    ],
  },
});

export { metadata };
export default RedirectPage;
