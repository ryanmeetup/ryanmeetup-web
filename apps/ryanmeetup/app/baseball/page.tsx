// Components
import { Layout } from "@/components/navigation";
import {
  AnchorNav,
  Button,
  Divider,
  EmptyState,
  SectionHeader,
  sitePaddingX,
} from "@ryanmeetup/ui";
import { buildContactHref } from "@ryanmeetup/contact/topics";
import { FaBaseballBall } from "react-icons/fa";
import { FaShirt } from "react-icons/fa6";
import { FiGift, FiHelpCircle, FiMap, FiMessageCircle } from "react-icons/fi";
import {
  BaseballHero,
  ClassicFaqs,
  MerchStrip,
  NightIncludes,
  TeamFinder,
  TeamLogoMarquee,
} from "@/components/baseball";

// Types
import type { BaseballTeam, FrequentlyAskedQuestion } from "@/lib/types";
import type { MerchCollection } from "@/actions/fetchShopify";
import type { MerchPlaceholder } from "@/components/baseball";

// Utilities
import { fetchBaseballTeams, fetchFAQs } from "@/actions/fetchContent";
import { fetchMerchCollection } from "@/actions/fetchShopify";
import {
  getBaseballFixtures,
  getBaseballMerchFixture,
} from "@/lib/test-fixtures/baseball";
import { getSeasonRange } from "@/utils/baseball";
import { buildPageMetadata } from "@/utils/metadata";
import { STORE_URL } from "@/lib/store";

const MERCH_COLLECTION_HANDLE = "baseball-classic";

// Reserved tiles shown until the `baseball-classic` Shopify collection has
// products; real products replace them automatically. Point each `href` at a
// product page (`${STORE_URL}/products/<handle>`) once it exists. They go to
// the store home for now because the collection page 404s until it's created.
const MERCH_PLACEHOLDERS: MerchPlaceholder[] = [1, 2, 3, 4].map((slot) => ({
  id: `merch-slot-${slot}`,
  title: "Classic merch",
  href: STORE_URL,
}));

// Unlisted until launch: reachable by URL, but noindexed and left out of the
// sitemap and navigation. To launch, drop `robots` here, add "/baseball" to
// app/sitemap.ts and tests/pages.spec.ts, and link it from the nav.
export const metadata = buildPageMetadata({
  title: "Ryan Baseball Classic",
  description:
    "Find a Ryan Baseball Classic game near you, get tickets, and gear up with Classic merch.",
  canonical: "/baseball",
  image: {
    url: "/meta/baseball.png",
    width: 944,
    height: 521,
    alt: "Map of Ryan Baseball Classic teams across the United States and Canada",
  },
  keywords: ["ryan baseball classic", "ryan meetup baseball", "ryan night"],
  robots: {
    index: false,
    follow: false,
  },
});

const loadTeams = async (): Promise<BaseballTeam[]> => {
  if (process.env.E2E_TESTS === "true") return getBaseballFixtures();

  try {
    return (await fetchBaseballTeams()) as unknown as BaseballTeam[];
  } catch (error) {
    // Until the `baseballTeam` content type exists, Contentful rejects the
    // query; show the "coming soon" state rather than failing the page.
    console.error("Unable to load Baseball Classic teams", error);
    return [];
  }
};

const loadMerch = async (): Promise<MerchCollection | null> => {
  if (process.env.E2E_TESTS === "true") return getBaseballMerchFixture();
  return fetchMerchCollection(MERCH_COLLECTION_HANDLE);
};

const loadFaqs = async (): Promise<FrequentlyAskedQuestion[]> => {
  const faqs = (await fetchFAQs()) as unknown as FrequentlyAskedQuestion[];
  const order = (faq: FrequentlyAskedQuestion) =>
    faq.loadOrder ?? Number.MAX_SAFE_INTEGER;

  return faqs
    .filter((faq) => faq.type === "baseball")
    .sort((a, b) => order(a) - order(b));
};

const BaseballPage = async () => {
  const [teams, merch, faqs] = await Promise.all([
    loadTeams(),
    loadMerch(),
    loadFaqs(),
  ]);
  const hasFaqs = faqs.length > 0;
  const iconStyle = "h-5 w-5";
  const anchors = [
    {
      icon: <FaBaseballBall className={iconStyle} aria-hidden />,
      href: "#find",
      tooltip: "Find your game",
    },
    ...(teams.length > 0
      ? [
          {
            icon: <FiMap className={iconStyle} aria-hidden />,
            href: "#map",
            tooltip: "Team map",
          },
        ]
      : []),
    {
      icon: <FiGift className={iconStyle} aria-hidden />,
      href: "#includes",
      tooltip: "Night details",
    },
    {
      icon: <FaShirt className={iconStyle} aria-hidden />,
      href: "#merch",
      tooltip: "Classic merch",
    },
    ...(hasFaqs
      ? [
          {
            icon: <FiHelpCircle className={iconStyle} aria-hidden />,
            href: "#faq",
            tooltip: "FAQ",
          },
        ]
      : []),
    {
      icon: <FiMessageCircle className={iconStyle} aria-hidden />,
      href: "#questions",
      tooltip: "Questions",
    },
  ];

  return (
    // Full-bleed like the home page, so the team logos can run edge to edge;
    // every other section brings its own layout padding.
    <Layout fullscreen>
      <AnchorNav items={anchors} />

      <div className="space-y-8 pt-8">
        <div className={sitePaddingX}>
          <BaseballHero
            teams={teams}
            hasMap={teams.length > 0}
            hasFaqs={hasFaqs}
            seasonRange={getSeasonRange(teams)}
          />
        </div>
        <TeamLogoMarquee teams={teams} />
      </div>

      <div className={`space-y-12 pt-12 pb-8 ${sitePaddingX}`}>
        {teams.length > 0 ? (
          <TeamFinder teams={teams} />
        ) : (
          <section id="find" className="scroll-mt-28 space-y-6">
            <SectionHeader title="Find your Ryan Meetup" />
            <EmptyState message="Teams are still warming up. Check back soon." />
          </section>
        )}

        <NightIncludes />

        <MerchStrip
          collection={merch}
          fallbackHref={STORE_URL}
          placeholders={MERCH_PLACEHOLDERS}
        />

        {hasFaqs && <ClassicFaqs faqs={faqs} />}

        <Divider margins="lg" />

        <section
          id="questions"
          className="flex scroll-mt-28 flex-col items-center gap-4 text-center"
        >
          <SectionHeader
            align="center"
            title="Got a question?"
            description="Tickets, outings for a group of Ryans, or partnering as a baseball team: send it our way and one of our Ryans will get back to you."
          />
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Button.Link
              href="/contact?topic=baseball-classic"
              size="md"
              fullWidth
              className="sm:w-auto"
            >
              Ryans: ask a question
            </Button.Link>
            <Button.Link
              href={buildContactHref("baseball-classic", {
                detail: "team-partner",
                source: "baseball",
              })}
              variant="secondary"
              size="md"
              fullWidth
              className="sm:w-auto"
            >
              Teams: get involved
            </Button.Link>
          </div>
        </section>
      </div>
    </Layout>
  );
};

export default BaseballPage;
