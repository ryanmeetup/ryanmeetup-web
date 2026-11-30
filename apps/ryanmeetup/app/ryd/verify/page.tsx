import { createRedirectPage } from "@/utils/redirect";

const { metadata, RedirectPage } = createRedirectPage({
  url: "https://forms.gle/Zyv93AV4okJ6jsUo6",
  metadata: {
    title: "Card verification",
    description: "Verify your Ryan Meetup card.",
    canonical: "/ryd/verify",
    image: {
      url: "/group-photos/ryankickoff.png",
      width: 1600,
      height: 800,
    },
  },
});

export { metadata };
export default RedirectPage;
