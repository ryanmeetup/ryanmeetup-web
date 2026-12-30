// Components
import { Layout } from "@/components/navigation";
import { Blurb, Divider, Text } from "@ryanmeetup/ui";
import { MonthlyBackerOption, SponsorSection } from "@/components/sponsors";
import { PartnershipPerks } from "@ryanmeetup/sponsors";
import type { PartnershipPerk } from "@ryanmeetup/sponsors";
import { BiMailSend as Send } from "react-icons/bi";
import {
  FaBullhorn as Megaphone,
  FaCalendarAlt as Calendar,
  FaHandHoldingHeart as Backing,
  FaNewspaper as Press,
  FaRegLightbulb as Idea,
  FaVideo as Video,
} from "react-icons/fa";
import { GoSponsorTiers as SponsorDetails } from "react-icons/go";

// Types
import { Sponsor } from "@/lib/types";
import { monthlyBacker } from "@/lib/sponsorship-program";
import { buildPageMetadata } from "@/utils/metadata";

const partnershipPerks: PartnershipPerk[] = [
  {
    label: "Event sponsorship",
    icon: <Calendar className="h-4 w-4" />,
    text: "Signage, giveaways, or a product moment at a national event or a local chapter meetup.",
  },
  {
    label: "Custom brand activations",
    icon: <Megaphone className="h-4 w-4" />,
    text: "A party, pop-up, or stunt designed around your launch, venue, or season, and filled with Ryans.",
  },
  {
    label: "Brand collaborations",
    icon: <Idea className="h-4 w-4" />,
    text: "Campaigns, content, and products built with your team or your agency.",
  },
  {
    label: "Social and recap content",
    icon: <Video className="h-4 w-4" />,
    text: "A place in the photos, video, and Instagram or TikTok coverage that come out of the work.",
  },
  {
    label: "Press",
    icon: <Press className="h-4 w-4" />,
    text: "Media-story support when the idea has a strong public angle.",
  },
  {
    label: "Monthly backing",
    icon: <Backing className="h-4 w-4" />,
    text: `Year-round recognition for businesses that want to support the community, for $${monthlyBacker.price} a month.`,
  },
];

// Utilities
import { fetchSponsors } from "@/actions/fetchContent";

export async function generateMetadata() {
  const sponsors = await fetchSponsors();

  return buildPageMetadata({
    title: "Sponsors",
    description:
      "Meet the brands and community supporters helping Ryan Meetup bring Ryans together online and in person.",
    canonical: "/sponsors",
    image: {
      url: "/meta/sponsors.jpg",
      width: 1534,
      height: 763,
    },
    keywords: [
      "ryan meetup",
      ...sponsors.map(
        (sponsor) => (sponsor.name as string)?.toLowerCase() || "",
      ),
      "ryan meetup sponsors",
      "ryan meetup sponsorship",
      "ryan meetup partners",
      "monthly backers",
      "brand collaboration",
      "event sponsorship",
      "recurring sponsorship",
    ],
  });
}

// Breaks before the name, never inside it.
const headline = (
  <span className="block leading-[0.95]">
    Partner with <span className="whitespace-nowrap">Ryan Meetup</span>
  </span>
);

const SponsorsPage = async () => {
  const sponsors = (await fetchSponsors()) as Sponsor[];

  const recurringSponsors = sponsors.filter(
    (sponsor) =>
      sponsor.partnershipType === "Recurring Sponsor" && sponsor.active,
  );
  const featuredBrandPartners = sponsors.filter(
    (sponsor) => sponsor.partnershipType === "Featured Brand Partner",
  );
  const communitySponsors = sponsors.filter(
    (sponsor) => sponsor.partnershipType === "Community Supporter",
  );

  return (
    <Layout className="grid grid-cols-1 gap-10 pb-10">
      <Blurb
        fullHeadline="Partner with Ryan Meetup"
        smallHeadline="Partner with Ryan Meetup"
        fullHeadlineNode={headline}
        smallHeadlineNode={headline}
      >
        <div className="space-y-6">
          <Text className="mx-0 text-lg text-black/70 lg:mx-32 dark:text-white/70">
            Ryan Meetup is a community of people named Ryan, with chapters
            across the US and Canada. We fill ballparks, malls, and bars with
            people named Ryan, and the internet and the news tend to show up
            too. Brands sponsor our events, build their own with us, or back the
            community every month.
          </Text>
          <PartnershipPerks
            perks={partnershipPerks}
            intro="Ways to work with us"
            details={{
              href: "/sponsors/partnerships",
              label: "See past work and our reach",
              icon: <SponsorDetails className="h-4 w-4" />,
            }}
            contact={{
              href: "/sponsors/partnerships#partnership-intake",
              label: "Start a partnership",
              icon: <Send className="h-4 w-4" />,
            }}
          />
        </div>
      </Blurb>

      <Divider margins="sm" />

      <SponsorSection
        id="major-brand-collaborations"
        title="Major Brand Collaborations"
        description="Brands we have worked with on notable campaigns, activations, and shared Ryan moments."
        sponsors={featuredBrandPartners}
        sponsorSize="featured"
        emptyMessage="Major brand collaborations will appear here as sponsor entries are updated in Contentful."
      />

      <Divider margins="sm" />

      <SponsorSection
        id="current-monthly-backers"
        title="Current Monthly Backers"
        description="The businesses providing ongoing support for Ryan Meetup operations, events, and community growth."
        sponsors={recurringSponsors}
        kicker={false}
        showOpenSpot
      />

      <MonthlyBackerOption />

      <Divider margins="sm" />

      <SponsorSection
        id="community-event-supporters"
        title="Community & Event Supporters"
        description="Brands and supporters who contributed through event support, in-kind donations, introductions, or other meaningful help."
        sponsors={communitySponsors}
        sponsorSize="compact"
        emptyMessage="Community supporters will appear here as sponsor entries are updated in Contentful."
      />
    </Layout>
  );
};

export default SponsorsPage;
