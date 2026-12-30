import {
  Breadcrumbs,
  Button,
  Card,
  Divider,
  Heading,
  IconBadge,
  MetaLabel,
  Text,
} from "@ryanmeetup/ui";
import NextLink from "next/link";
import { permanentRedirect } from "next/navigation";
import { BiMailSend as Send } from "react-icons/bi";
import {
  FaCamera as Photos,
  FaChartLine as Reach,
  FaComments as Feedback,
  FaEnvelope as Inbox,
  FaHandshake as Partner,
  FaHeart as Community,
  FaInfoCircle as Details,
  FaListOl as Steps,
  FaLock as Privacy,
  FaMicrophoneSlash as Pitch,
  FaStar as Praise,
  FaTrophy as PastWork,
  FaUsers as Attendance,
} from "react-icons/fa";
import { GoSponsorTiers as SponsorsIcon } from "react-icons/go";

import { Layout } from "@/components/navigation";
import {
  CaseStudies,
  CollaborationFormats,
  PartnershipInquiryForm,
  PartnershipSectionNav,
  ReachSnapshot,
} from "@/components/sponsors";
import { fetchReachCounts } from "@/lib/reach";
import { MONTHLY_BACKERS_ANCHOR } from "@/lib/sponsorship-program";
import { buildPageMetadata } from "@/utils/metadata";

export const partnershipMetadata = buildPageMetadata({
  title: "Brand Collaborations & Event Sponsorships",
  description:
    "Sponsor a Ryan Meetup event, create your own, or build a campaign with a community that fills ballparks and malls with people named Ryan.",
  canonical: "/sponsors/partnerships",
  image: {
    url: "/meta/sponsors.jpg",
    width: 1534,
    height: 763,
  },
  keywords: [
    "ryan meetup brand collaboration",
    "ryan meetup partnerships",
    "ryan meetup event sponsorship",
    "event sponsor",
    "brand activation",
    "experiential marketing",
    "community event sponsorship",
  ],
});

const breadcrumbIconStyle = "mr-2 fill-black h-4 w-4 shrink-0 dark:fill-white";

const nextSteps = [
  {
    title: "Tell us the goal",
    body: "Send the form below. We'll reply within about a week.",
  },
  {
    title: "Scope the fit",
    body: "We shape the idea with your team or agency, then send deliverables and a price.",
  },
  {
    title: "Confirm it",
    body: "We agree on the scope, schedule, payment, and what to measure.",
  },
  {
    title: "Bring it to life",
    body: "We bring the Ryans and run the plan with your team.",
  },
] as const;

const recapReport = [
  { icon: <Attendance className="h-4 w-4" />, label: "Attendance" },
  { icon: <Reach className="h-4 w-4" />, label: "Views and reach" },
  { icon: <Photos className="h-4 w-4" />, label: "Photos, video, press" },
  { icon: <Feedback className="h-4 w-4" />, label: "Ryan feedback" },
] as const;

const partnershipBoundaries = [
  {
    icon: <Inbox className="h-4 w-4" />,
    title: "No inbox takeovers",
    body: "We don't sell sponsor email blasts.",
  },
  {
    icon: <Privacy className="h-4 w-4" />,
    title: "No paid access to Ryans",
    body: "Member lists and contact details are never for sale.",
  },
  {
    icon: <Pitch className="h-4 w-4" />,
    title: "No unfiltered sales pitches",
    body: "We don't hand over the mic, the feed, or the agenda.",
  },
  {
    icon: <Praise className="h-4 w-4" />,
    title: "No pay-to-praise coverage",
    body: "We only say nice things we believe.",
  },
] as const;

const pageSections = [
  {
    id: "past-work",
    label: "Past brand work",
    icon: <PastWork className="h-4 w-4" />,
  },
  {
    id: "audience",
    label: "Audience",
    icon: <Attendance className="h-4 w-4" />,
  },
  {
    id: "collaboration-formats",
    label: "Ways to partner",
    icon: <Partner className="h-4 w-4" />,
  },
  {
    id: "how-it-works",
    label: "How it works",
    icon: <Steps className="h-4 w-4" />,
  },
  {
    id: "community-first",
    label: "Community first",
    icon: <Community className="h-4 w-4" />,
  },
  {
    id: "partnership-intake",
    label: "Inquiry form",
    icon: <Send className="h-4 w-4" />,
  },
];

const PartnershipsPage = async () => {
  const reach = await fetchReachCounts();

  return (
    <Layout className="space-y-12">
      <div data-smooth-anchors className="xl:flex xl:gap-10">
        <aside
          // Repeats links from the main column, so phones go straight to it.
          className="hidden xl:block xl:w-69 xl:shrink-0"
          aria-label="Page menu"
        >
          <div className="space-y-4 xl:sticky xl:top-24 xl:max-h-[calc(100vh-7rem)] xl:overflow-y-auto">
            <Card variant="soft" size="md" className="space-y-5">
              <MetaLabel as="p" className="px-3 pt-1">
                On this page
              </MetaLabel>
              <PartnershipSectionNav sections={pageSections} />

              <div className="space-y-3 border-t border-black/10 pt-5 dark:border-white/10">
                <Button.Link
                  href="#partnership-intake"
                  leftIcon={<Send className="h-4 w-4" />}
                  variant="primary"
                  size="md"
                  fullWidth
                  newTab={false}
                >
                  Start a partnership
                </Button.Link>
                <Text className="text-sm text-black/70 dark:text-white/70">
                  Tell us a bit about your idea. We&apos;ll reply within about a
                  week.
                </Text>
              </div>
            </Card>
          </div>
        </aside>

        <div className="min-w-0 xl:flex-1">
          <Breadcrumbs
            className="mb-1"
            crumbs={[
              {
                icon: <SponsorsIcon className={breadcrumbIconStyle} />,
                href: "/sponsors",
                title: "Sponsors",
              },
              {
                icon: <Details className={breadcrumbIconStyle} />,
                href: "/sponsors/partnerships",
                title: "Sponsorship Details",
              },
            ]}
          />

          <div className="grid grid-cols-1 gap-8 sm:gap-10">
            <section
              className="space-y-5"
              aria-labelledby="partnerships-heading"
            >
              <div className="space-y-3">
                <Heading
                  id="partnerships-heading"
                  className="title text-4xl leading-[0.95] sm:text-5xl lg:text-6xl"
                  size="h1"
                >
                  Work with Ryan Meetup
                </Heading>
                <Text className="text-lg text-black/70 dark:text-white/70">
                  Ryan Meetup is a community of people named Ryan, with chapters
                  across the US and Canada. We get hundreds of them to show up
                  in one place, and the cameras tend to follow. Sponsor an
                  event, have us build one around your brand, or put the Ryans
                  in your next campaign.
                </Text>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Button.Link
                  href="#past-work"
                  leftIcon={<PastWork className="h-4 w-4" />}
                  variant="secondary"
                  size="md"
                  fullWidth
                  newTab={false}
                >
                  See past work
                </Button.Link>
                <Button.Link
                  href="#partnership-intake"
                  leftIcon={<Send className="h-4 w-4" />}
                  variant="primary"
                  size="md"
                  fullWidth
                  newTab={false}
                >
                  Start a partnership
                </Button.Link>
              </div>
            </section>

            <Divider margins="sm" />

            <CaseStudies />

            <Divider margins="sm" />

            <section
              id="audience"
              className="scroll-mt-28 space-y-6"
              aria-labelledby="proof-heading"
            >
              <div className="space-y-3">
                <Heading
                  id="proof-heading"
                  className="title text-3xl sm:text-4xl lg:text-5xl"
                  size="h2"
                >
                  The audience you reach
                </Heading>
              </div>
              <ReachSnapshot {...reach} />
            </section>

            <Divider margins="sm" />

            <section
              id="collaboration-formats"
              className="@container scroll-mt-28 space-y-6"
              aria-labelledby="collaboration-formats-heading"
            >
              <div className="space-y-3">
                <Heading
                  id="collaboration-formats-heading"
                  className="title text-3xl sm:text-4xl lg:text-5xl"
                  size="h2"
                >
                  Ways to partner
                </Heading>
                <Text className="text-base text-black/70 dark:text-white/70">
                  Our calendar runs from chapter happy hours to national
                  takeovers. See what is already{" "}
                  <NextLink
                    className="underline underline-offset-4"
                    href="/events"
                  >
                    announced
                  </NextLink>
                  , and ask us about what is not.
                </Text>
              </div>

              <CollaborationFormats />

              <Text className="text-sm text-black/70 dark:text-white/70">
                Not sure which one fits? Pick &ldquo;Not sure yet&rdquo; in the{" "}
                <a
                  className="underline underline-offset-4"
                  href="#partnership-intake"
                >
                  form below
                </a>{" "}
                and we will work it out with you.
              </Text>
            </section>

            <Divider margins="sm" />

            <section
              id="how-it-works"
              className="@container scroll-mt-28 space-y-6"
              aria-labelledby="next-steps-heading"
            >
              <Heading
                id="next-steps-heading"
                className="title text-3xl sm:text-4xl lg:text-5xl"
                size="h2"
              >
                How it works
              </Heading>
              {/* One path: down the side on phones, across once four fit. */}
              <ol className="@min-[40rem]:grid @min-[40rem]:grid-cols-4">
                {nextSteps.map((step, index) => (
                  <li
                    key={step.title}
                    className="group relative flex gap-4 pb-6 last:pb-0 @min-[40rem]:block @min-[40rem]:pr-5 @min-[40rem]:pb-0 @min-[40rem]:last:pr-0"
                  >
                    <span
                      aria-hidden
                      className="absolute top-10 bottom-0 left-5 w-px bg-black/20 group-last:hidden @min-[40rem]:top-5 @min-[40rem]:right-0 @min-[40rem]:bottom-auto @min-[40rem]:left-10 @min-[40rem]:h-px @min-[40rem]:w-auto dark:bg-white/20"
                    />
                    <IconBadge aria-hidden>{index + 1}</IconBadge>
                    <div className="space-y-1 pt-1.5 @min-[40rem]:pt-4">
                      <Heading className="title text-lg" size="h3">
                        {step.title}
                      </Heading>
                      <Text className="text-sm leading-6 text-black/70 dark:text-white/70">
                        {step.body}
                      </Text>
                    </div>
                  </li>
                ))}
              </ol>

              <Card variant="solid" size="lg" className="space-y-4">
                <div className="space-y-1">
                  <Heading className="title text-2xl" size="h3">
                    You always get a recap report
                  </Heading>
                  <Text className="text-sm text-black/70 dark:text-white/70">
                    Ready to forward to your team or client.
                  </Text>
                </div>
                <ul className="flex flex-wrap gap-x-6 gap-y-3">
                  {recapReport.map((item) => (
                    <li
                      key={item.label}
                      className="flex items-center gap-2 text-sm font-semibold text-black dark:text-white"
                    >
                      <span
                        aria-hidden
                        className="shrink-0 text-black/70 dark:text-white/70"
                      >
                        {item.icon}
                      </span>
                      {item.label}
                    </li>
                  ))}
                </ul>
              </Card>
            </section>

            <Divider margins="sm" />

            <section
              id="community-first"
              className="@container scroll-mt-28 space-y-6"
              aria-labelledby="community-first-heading"
            >
              <div className="space-y-3">
                <Heading
                  id="community-first-heading"
                  className="title text-3xl sm:text-4xl lg:text-5xl"
                  size="h2"
                >
                  Community first
                </Heading>
                <Text className="text-base text-black/70 dark:text-white/70">
                  Every collaboration has to add to the Ryan experience, not
                  interrupt it.
                </Text>
              </div>
              <ul className="grid gap-x-6 gap-y-5 @lg:grid-cols-2">
                {partnershipBoundaries.map((boundary) => (
                  <li key={boundary.title} className="flex items-start gap-3">
                    <span
                      aria-hidden
                      className="mt-1 shrink-0 text-black/70 dark:text-white/70"
                    >
                      {boundary.icon}
                    </span>
                    <div>
                      <p className="text-sm leading-6 font-semibold text-black dark:text-white">
                        {boundary.title}
                      </p>
                      <Text className="text-sm leading-6 text-black/70 dark:text-white/70">
                        {boundary.body}
                      </Text>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <Divider margins="sm" />

            <section
              id="partnership-intake"
              className="scroll-mt-28 space-y-6"
              aria-labelledby="partnership-intake-heading"
            >
              <div className="space-y-3">
                <Heading
                  id="partnership-intake-heading"
                  className="title text-3xl sm:text-4xl lg:text-5xl"
                  size="h2"
                >
                  Start a partnership
                </Heading>
                <Text className="text-base text-black/70 dark:text-white/70">
                  Brands and agencies both welcome. If your client is
                  confidential, just say so. We price each project once we know
                  its scope.
                </Text>
              </div>

              <Card variant="solid" size="lg">
                <PartnershipInquiryForm />
              </Card>

              {/* Older links to the monthly offer still land here. */}
              <p
                id="monthly-backers"
                className="scroll-mt-28 text-sm text-black/70 dark:text-white/70"
              >
                Not planning a campaign? Local and Ryan-owned businesses can
                support the community year-round.{" "}
                <NextLink
                  className="underline underline-offset-4"
                  href={MONTHLY_BACKERS_ANCHOR}
                >
                  Learn how monthly backing works
                </NextLink>
                .
              </p>
            </section>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export { PartnershipsPage };

const LegacyPartnershipsRedirect = () => {
  permanentRedirect("/sponsors/partnerships");
};

export default LegacyPartnershipsRedirect;
