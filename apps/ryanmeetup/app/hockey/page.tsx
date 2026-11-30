import { createRedirectPage } from "@/utils/redirect";

const { metadata, RedirectPage } = createRedirectPage({
  url: "https://partiful.com/e/P5vBoqdijeznyyCOVfTp?",
  metadata: {
    title: "Minnesota Wild meetup",
    description: "RSVP for the Minnesota Wild meetup on Partiful.",
    canonical: "/hockey",
    image: {
      url: "/group-photos/ryankickoff.png",
      width: 1600,
      height: 800,
    },
  },
});

export { metadata };
export default RedirectPage;
