import { createRedirectPage } from "@/utils/redirect";

const { metadata, RedirectPage } = createRedirectPage({
  url: "https://seatgeek.com/minnesota-wild-tickets/2-15-2027-saint-paul-minnesota-grand-casino-arena/nhl/18369618?sgo_ac=RYAN&quantity=1",
  metadata: {
    title: "Minnesota Wild tickets",
    description: "Get Minnesota Wild tickets on SeatGeek.",
    canonical: "/wild",
    image: {
      url: "/group-photos/ryankickoff.png",
      width: 1600,
      height: 800,
    },
  },
});

export { metadata };
export default RedirectPage;
