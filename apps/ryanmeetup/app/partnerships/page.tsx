import {
  Breadcrumbs,
  Button,
  Card,
  DisclosureCard,
  Divider,
  Heading,
  IconBadge,
  MetaLabel,
  Text,
} from "@ryanmeetup/ui";
import NextLink from "next/link";
import { permanentRedirect } from "next/navigation";
import type { ReactNode } from "react";
import { BiMailSend as Send } from "react-icons/bi";
import {
  FaBullhorn as Megaphone,
  FaCalendarAlt as Calendar,
  FaCamera as Photos,
  FaChartLine as Reach,
  FaComments as Feedback,
  FaEnvelope as Inbox,
  FaGlobeAmericas as Website,
  FaHandHoldingHeart as Backing,
  FaHandshake as Partner,
  FaHeart as Community,
  FaInfoCircle as Details,
  FaInstagram as Instagram,
  FaListOl as Steps,
  FaLock as Privacy,
  FaMapMarkedAlt as Local,
  FaMicrophoneSlash as Pitch,
  FaNewspaper as Press,
  FaRegLightbulb as Idea,
  FaStar as Praise,
  FaTrophy as PastWork,
  FaTshirt as Signage,
  FaUsers as Attendance,
  FaVideo as Video,
} from "react-icons/fa";
import { GoSponsorTiers as SponsorsIcon } from "react-icons/go";

import { fetchSponsors } from "@/actions/fetchContent";
import { Layout } from "@/components/navigation";
import {
  CaseStudies,
  MonthlyBackerOption,
  PartnershipInquiryForm,
  PartnershipSectionNav,
  ReachSnapshot,
} from "@/components/sponsors";
import {
  scopedCollaborationTypes,
  SPONSORSHIP_INBOX,
} from "@/lib/sponsorship-program";
import type { CollaborationTypeSlug } from "@/lib/sponsorship-program";
import { fetchReachCounts } from "@/lib/reach";
import type { Sponsor } from "@/lib/types";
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

const collaborationIcons: Record<CollaborationTypeSlug, ReactNode> = {
  "event-sponsorship": <Calendar className="h-4 w-4" />,
  "custom-event": <Megaphone className="h-4 w-4" />,
  "brand-collaboration": <Idea className="h-4 w-4" />,
  "not-sure": <Details className="h-4 w-4" />,
};

const inclusions = [
  { icon: <Signage className="h-4 w-4" />, label: "Signage and giveaways" },
  { icon: <Local className="h-4 w-4" />, label: "Local chapter tie-ins" },
  { icon: <Video className="h-4 w-4" />, label: "Recap video and photos" },
  { icon: <Instagram className="h-4 w-4" />, label: "Instagram and TikTok" },
  { icon: <Press className="h-4 w-4" />, label: "Press outreach" },
  { icon: <Website className="h-4 w-4" />, label: "RyanMeetup.com feature" },
] as const;

const nextSteps = [
  {
    title: "Tell us the goal",
    body: "Send the form below. Ryan replies within about a week.",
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
    body: "Member lists, contact details, and Discord are off the table.",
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
    label: "The audience you reach",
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
  {
    id: "monthly-backers",
    label: "Monthly backing",
    icon: <Backing className="h-4 w-4" />,
  },
];

/** Icon-and-label pairs for lists that need no explaining. */
const IconList = ({
  items,
  className,
}: {
  items: readonly { icon: ReactNode; label: string }[];
  className: string;
}) => (
  <ul className={`grid gap-x-4 gap-y-4 ${className}`}>
    {items.map((item) => (
      <li
        key={item.label}
        className="flex items-center gap-3 text-sm font-semibold text-black dark:text-white"
      >
        <IconBadge>{item.icon}</IconBadge>
        {item.label}
      </li>
    ))}
  </ul>
);

const PartnershipsPage = async () => {
  const [allSponsors, reach] = await Promise.all([
    fetchSponsors(),
    fetchReachCounts(),
  ]);
  const sponsors = allSponsors as unknown as Sponsor[];
  const currentBackers = sponsors
    .filter(
      (sponsor) =>
        sponsor.partnershipType === "Recurring Sponsor" && sponsor.active,
    )
    .map((sponsor) => sponsor.name);

  return (
    <Layout className="space-y-12">
      <div className="flex flex-wrap gap-y-8">
        <aside
          // Repeats links from the main column, so phones go straight to it.
          className="hidden xl:block xl:w-4/12 xl:pr-6"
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
                  Ryan replies within about a week. Prefer email? Write to{" "}
                  <a
                    className="underline underline-offset-4"
                    href={`mailto:${SPONSORSHIP_INBOX}`}
                  >
                    {SPONSORSHIP_INBOX}
                  </a>
                  .
                </Text>
              </div>
            </Card>
          </div>
        </aside>

        <div className="w-full xl:w-8/12 xl:pl-6">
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
                <Text className="text-sm text-black/70 dark:text-white/70">
                  “No Bryans allowed” is our running joke. Brand contacts of any
                  name are welcome.
                </Text>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button.Link
                  href="#partnership-intake"
                  leftIcon={<Send className="h-4 w-4" />}
                  variant="primary"
                  size="md"
                  newTab={false}
                  className="w-full sm:w-auto"
                >
                  Start a partnership
                </Button.Link>
                <Button.Link
                  href="#past-work"
                  variant="secondary"
                  size="md"
                  newTab={false}
                  className="w-full sm:w-auto"
                >
                  See past work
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

              <ul className="grid gap-4 @4xl:grid-cols-3">
                {scopedCollaborationTypes.map((type) => (
                  <li key={type.slug}>
                    <Card variant="soft" size="md" className="h-full space-y-3">
                      <div className="flex items-center gap-3">
                        <IconBadge>{collaborationIcons[type.slug]}</IconBadge>
                        <Heading className="title text-xl" size="h3">
                          {type.name}
                        </Heading>
                      </div>
                      <Text className="text-sm leading-6 text-black/70 dark:text-white/70">
                        {type.description}
                      </Text>
                      <DisclosureCard
                        className="border-t border-black/10 pt-3 dark:border-white/10"
                        buttonClassName="flex w-full items-center justify-between gap-4 rounded text-left text-sm font-semibold text-black focus-visible:ring-2 focus-visible:ring-black/40 focus-visible:outline-none dark:text-white dark:focus-visible:ring-white/40"
                        panelClassName="pt-3"
                        iconClassName="h-3 w-3"
                        summary="What it typically includes"
                      >
                        <ul className="space-y-2">
                          {type.typicallyIncludes.map((item) => (
                            <li
                              key={item}
                              className="flex items-start gap-3 text-sm leading-6 text-black/70 dark:text-white/70"
                            >
                              <span
                                aria-hidden
                                className="mt-2 h-2 w-2 shrink-0 rounded-full bg-black/65 dark:bg-white/65"
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </DisclosureCard>
                    </Card>
                  </li>
                ))}
              </ul>

              <Card variant="solid" size="lg" className="space-y-5">
                <Heading className="title text-2xl" size="h3">
                  Mix in what fits
                </Heading>
                <IconList
                  items={inclusions}
                  className="@lg:grid-cols-2 @4xl:grid-cols-3"
                />
              </Card>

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
              <ol className="grid gap-4 @lg:grid-cols-2">
                {nextSteps.map((step, index) => (
                  <li key={step.title}>
                    <Card
                      variant="soft"
                      size="md"
                      className="flex h-full items-start gap-4"
                    >
                      <IconBadge aria-hidden>{index + 1}</IconBadge>
                      <div className="space-y-1">
                        <Heading className="title text-xl" size="h3">
                          {step.title}
                        </Heading>
                        <Text className="text-sm leading-6 text-black/70 dark:text-white/70">
                          {step.body}
                        </Text>
                      </div>
                    </Card>
                  </li>
                ))}
              </ol>

              <Card variant="solid" size="lg" className="space-y-5">
                <div className="space-y-1">
                  <Heading className="title text-2xl" size="h3">
                    You always get a recap report
                  </Heading>
                  <Text className="text-sm text-black/70 dark:text-white/70">
                    Ready to forward to your team or client.
                  </Text>
                </div>
                <IconList
                  items={recapReport}
                  className="@lg:grid-cols-2 @4xl:grid-cols-4"
                />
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
                    <IconBadge>{boundary.icon}</IconBadge>
                    <div>
                      <p className="font-semibold text-black dark:text-white">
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
                  its scope. Prefer email? Write to{" "}
                  <a
                    className="underline underline-offset-4"
                    href={`mailto:${SPONSORSHIP_INBOX}`}
                  >
                    {SPONSORSHIP_INBOX}
                  </a>
                  .
                </Text>
              </div>

              <Card variant="solid" size="lg">
                <PartnershipInquiryForm />
              </Card>
            </section>

            <Divider margins="sm" />

            <MonthlyBackerOption currentBackers={currentBackers} />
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
