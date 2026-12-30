// Components
import { Layout } from "@/components/navigation";
import { Landing, FAQ, TestimonyContainer } from "@/components/home";
import { Divider, Heading, sitePaddingX } from "@ryanmeetup/ui";
import { SponsorCarousel } from "@/components/sponsors";
import { EventsPreview } from "@/components/events";
import {
  FaHandshakeSimple as Handshake,
  FaRegNewspaper as Press,
} from "react-icons/fa6";
import { BiParty as Party } from "react-icons/bi";
import {
  MdGroups as Community,
  MdVolunteerActivism as Heart,
} from "react-icons/md";
import { Button } from "@ryanmeetup/ui";
import { GoSponsorTiers as SponsorIcon } from "react-icons/go";
import { ryanMeetupSameAs } from "@ryanmeetup/brand/socials";

// Types
import type {
  FrequentlyAskedQuestion,
  RyanChapter,
  RyanEvent,
  Sponsor,
  Testimonial,
  Charity,
} from "@/lib/types";
import type { Metadata } from "next";
import { buildPageMetadata, SITE_URL } from "@/utils/metadata";

// Utilities
import {
  fetchFAQs,
  fetchSponsors,
  fetchTestimonies,
  fetchChapters,
  fetchEvents,
  fetchArticles,
  fetchDonations,
} from "@/actions/fetchContent";
import { formatCount } from "@/utils/stats";

export const metadata = {
  ...buildPageMetadata({
    title: "Ryan Meetup | Events for People Named Ryan",
    description:
      "Ryan Meetup is a community and meetup series for people named Ryan. Find upcoming Ryan events, join local chapters, and RSVP today.",
    canonical: "/",
    image: {
      url: "/group-photos/rockies.jpg",
      width: 3490,
      height: 2328,
    },
  }),
  // The site name already leads; the layout's template would repeat it.
  title: { absolute: "Ryan Meetup | Events for People Named Ryan" },
} satisfies Metadata;

const HomePage = async () => {
  const faqs = (await fetchFAQs()) as FrequentlyAskedQuestion[];
  const sponsors = (await fetchSponsors()) as Sponsor[];
  const testimonies = (await fetchTestimonies()) as Testimonial[];
  const chapters = (await fetchChapters()) as (RyanChapter & {
    active?: boolean;
  })[];
  const events = (await fetchEvents()) as RyanEvent[];
  const articles = await fetchArticles();
  const donations = (await fetchDonations()) as Charity[];

  const homeFaqs = faqs.filter((faq) => faq.type === "home");
  const activeChapters = chapters.filter((chapter) => chapter.active);
  const mainEvents = events.filter((event) => event.chapter.includes("Main"));

  const totalRaised = donations.reduce((sum, item) => {
    const amount = parseFloat(item.amount.replace(/[^0-9.-]+/g, ""));
    return sum + amount;
  }, 0);

  const formatDollars = (value: number) => {
    if (value >= 1000) {
      return `$${Math.floor(value / 1000)}k+`;
    }
    if (value >= 100) {
      return `$${Math.floor(value / 10) * 10}+`;
    }
    if (value >= 20) {
      return `$${Math.floor(value / 5) * 5}+`;
    }
    return `$${Math.floor(value)}+`;
  };

  const formatCountNoPlus = (value: number) =>
    formatCount(value).replace(/\+$/, "");

  const stats = [
    {
      value: formatCountNoPlus(activeChapters.length),
      label: "Active chapters",
      icon: (
        <Community className="h-5 w-5 sm:h-6 sm:w-6 md:h-5 md:w-5 lg:h-4 lg:w-4 xl:h-7 xl:w-7" />
      ),
      href: "/chapters",
    },
    {
      value: formatCount(mainEvents.length),
      label: "Events hosted",
      icon: (
        <Party className="h-5 w-5 sm:h-6 sm:w-6 md:h-5 md:w-5 lg:h-4 lg:w-4 xl:h-7 xl:w-7" />
      ),
      href: "/events",
    },
    {
      value: formatCount(articles.length),
      label: "Press features",
      icon: (
        <Press className="h-5 w-5 sm:h-6 sm:w-6 md:h-5 md:w-5 lg:h-4 lg:w-4 xl:h-7 xl:w-7" />
      ),
      href: "/press",
    },
    {
      value: formatDollars(totalRaised),
      label: "Raised for charity",
      icon: (
        <Heart className="h-5 w-5 sm:h-6 sm:w-6 md:h-5 md:w-5 lg:h-4 lg:w-4 xl:h-7 xl:w-7" />
      ),
      href: "/charity",
    },
  ];

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: "Ryan Meetup",
        url: SITE_URL,
        logo: `${SITE_URL}/meta/sponsors.jpg`,
        sameAs: ryanMeetupSameAs,
      },
      {
        "@type": "WebSite",
        name: "Ryan Meetup",
        url: SITE_URL,
      },
      {
        "@type": "FAQPage",
        mainEntity: homeFaqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      },
    ],
  };

  return (
    <Layout fullscreen>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <section className="mb-12">
        <div className={`py-8 ${sitePaddingX}`}>
          <Landing stats={stats} />

          <Divider margins="xl" />

          <EventsPreview events={events as RyanEvent[]} />
          <Divider margins="xl" />

          <Heading className="title text-center text-4xl" size="h2">
            We&apos;re supported by Ryans at:
          </Heading>
        </div>

        <SponsorCarousel sponsors={sponsors} />
        <div
          className={`mt-12 flex flex-col items-center justify-center gap-3 sm:flex-row ${sitePaddingX}`}
        >
          <Button.Link
            href="/sponsors"
            variant="secondary"
            size="sm"
            className="w-full"
            newTab={false}
            leftIcon={<SponsorIcon className="h-4 w-4" />}
          >
            View all sponsors
          </Button.Link>
          <Button.Link
            href="/sponsors/partnerships"
            variant="primary"
            size="sm"
            className="w-full"
            newTab={false}
            leftIcon={<Handshake className="h-4 w-4" />}
          >
            Partner with us
          </Button.Link>
        </div>

        <div className={`${sitePaddingX}`}>
          <Divider margins="xl" />

          <TestimonyContainer testimonies={testimonies} />

          <Divider margins="xl" />

          <FAQ showTitle columns={2} data={homeFaqs} toggleable />
        </div>
      </section>
    </Layout>
  );
};

export default HomePage;
