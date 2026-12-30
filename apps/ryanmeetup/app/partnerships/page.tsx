import {
  Breadcrumbs,
  Button,
  Card,
  Divider,
  Heading,
  IconBadge,
  Kicker,
  Text,
} from "@ryanmeetup/ui";
import NextLink from "next/link";
import { permanentRedirect } from "next/navigation";
import type { ReactNode } from "react";
import { BiMailSend as Send } from "react-icons/bi";
import {
  FaBullhorn as Megaphone,
  FaCalendarAlt as Calendar,
  FaInfoCircle as Details,
  FaGlobeAmericas as Website,
  FaInstagram as Instagram,
  FaMapMarkedAlt as Footprint,
  FaNewspaper as Press,
  FaRegLightbulb as Idea,
  FaTshirt as Signage,
  FaVideo as Video,
} from "react-icons/fa";
import { GoSponsorTiers as SponsorsIcon } from "react-icons/go";

import { fetchSponsors } from "@/actions/fetchContent";
import { Layout } from "@/components/navigation";
import {
  CaseStudies,
  MonthlyBackerOption,
  PartnershipInquiryForm,
  ReachSnapshot,
  SponsorSection,
} from "@/components/sponsors";
import {
  scopedCollaborationTypes,
  MONTHLY_BACKERS_ANCHOR,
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

const opportunityAreas = [
  {
    icon: <Signage className="h-4 w-4" />,
    title: "On-site Visibility",
    description:
      "Physical signage, branded materials, giveaways, or merchandise when they support the event experience.",
  },
  {
    icon: <Video className="h-4 w-4" />,
    title: "Shareable Content",
    description:
      "Integration into event storytelling, recap video, or a larger digital media push built around the concept.",
  },
  {
    icon: <Instagram className="h-4 w-4" />,
    title: "Social Visibility",
    description:
      "Campaign-specific Instagram or TikTok inclusion scoped around the audience, format, and creative fit.",
  },
  {
    icon: <Press className="h-4 w-4" />,
    title: "Press Storytelling",
    description:
      "Press release inclusion and media-story support when the activation has a strong public-interest angle.",
  },
  {
    icon: <Website className="h-4 w-4" />,
    title: "RyanMeetup.com",
    description:
      "A visible campaign or sponsor presence across the parts of RyanMeetup.com included in the final scope.",
  },
  {
    icon: <Footprint className="h-4 w-4" />,
    title: "Local Relevance",
    description:
      "City, chapter, or regional alignment when a brand wants to meet Ryans in a particular market.",
  },
] as const;

const nextSteps = [
  {
    title: "Tell us the goal",
    body: "Send the form below. Ryan reads every inquiry and replies within about a week.",
  },
  {
    title: "Scope the fit",
    body: "We talk through the concept with your team or agency, then send the deliverables and a price for that project.",
  },
  {
    title: "Confirm the partnership",
    body: "We align on the final scope, agreement, payment schedule, production needs, and what we will measure.",
  },
  {
    title: "Bring it to life",
    body: "We bring the Ryans and run the plan with your team, then send your recap report.",
  },
] as const;

const recapReport = [
  {
    title: "Attendance",
    body: "How many Ryans showed up, when there is an event.",
  },
  {
    title: "Views and reach",
    body: "How the posts and videos we published for you performed.",
  },
  {
    title: "Photos and video",
    body: "The finished assets, along with links to any press coverage.",
  },
  {
    title: "Ryan feedback",
    body: "What the people who took part had to say.",
  },
] as const;

const partnershipBoundaries = [
  {
    title: "No inbox takeovers",
    body: "We do not sell dedicated sponsor email blasts or turn the newsletter into a standalone ad.",
  },
  {
    title: "No paid access to the community",
    body: "We do not sell Discord access, member lists, contact information, or permission to cold-message Ryans.",
  },
  {
    title: "No unfiltered sales pitches",
    body: "We do not hand over the mic, the feed, or an event agenda for a brand to run an unrelated pitch.",
  },
  {
    title: "No pay-to-praise coverage",
    body: "A partnership does not buy editorial control, guaranteed positive coverage, or a testimonial we do not believe.",
  },
] as const;

const PartnershipsPage = async () => {
  const [allSponsors, reach] = await Promise.all([
    fetchSponsors(),
    fetchReachCounts(),
  ]);
  const sponsors = allSponsors as unknown as Sponsor[];
  const brandPartners = sponsors.filter(
    (sponsor) => sponsor.partnershipType === "Featured Brand Partner",
  );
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
          aria-label="Sponsorship options"
        >
          <div className="space-y-4 xl:sticky xl:top-24 xl:max-h-[calc(100vh-7rem)] xl:overflow-y-auto">
            <Card variant="soft" size="lg" className="space-y-6">
              <Heading className="title text-3xl sm:text-4xl" size="h2">
                Ways to partner
              </Heading>

              <ul className="space-y-5">
                {scopedCollaborationTypes.map((type) => (
                  <li key={type.slug} className="flex items-start gap-3">
                    <IconBadge>{collaborationIcons[type.slug]}</IconBadge>
                    <div className="space-y-1">
                      <Heading className="title text-xl" size="h3">
                        {type.name}
                      </Heading>
                      <Text className="text-sm text-black/70 dark:text-white/70">
                        {type.bestFor}
                      </Text>
                    </div>
                  </li>
                ))}
              </ul>

              <Divider />

              <div className="space-y-3">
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
                  Ryan replies within about a week.
                </Text>
              </div>

              <Text className="border-t border-black/10 pt-5 text-sm text-black/70 dark:border-white/10 dark:text-white/70">
                Running a smaller business?{" "}
                <a
                  className="underline underline-offset-4"
                  href={MONTHLY_BACKERS_ANCHOR}
                >
                  Back us monthly
                </a>{" "}
                instead.
              </Text>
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

          <div className="space-y-12">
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

            <Divider margins="lg" />

            <CaseStudies />

            <Divider margins="lg" />

            <SponsorSection
              id="brand-partners"
              title="Brands we've worked with"
              description="From big-league ballparks to Ryan-owned studios."
              sponsors={brandPartners}
              sponsorSize="compact"
              kicker={false}
              emptyMessage="Brand partners will appear here soon."
            />

            <Divider margins="lg" />

            <section className="space-y-6" aria-labelledby="proof-heading">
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

            <Divider margins="lg" />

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

              <div className="grid gap-4 @4xl:grid-cols-3">
                {scopedCollaborationTypes.map((type) => (
                  <Card
                    key={type.slug}
                    variant="soft"
                    size="lg"
                    className="flex h-full flex-col gap-5"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <IconBadge>{collaborationIcons[type.slug]}</IconBadge>
                        <Heading className="title text-2xl" size="h3">
                          {type.name}
                        </Heading>
                      </div>
                      <Text className="text-sm leading-6 text-black/70 dark:text-white/70">
                        {type.description}
                      </Text>
                    </div>

                    <div className="grow space-y-3 border-t border-black/10 pt-5 dark:border-white/10">
                      <Kicker>Typically includes</Kicker>
                      <ul className="space-y-3">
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
                    </div>

                    <div className="border-t border-black/10 pt-4 dark:border-white/10">
                      <Kicker>Best for</Kicker>
                      <Text className="mt-2 text-sm text-black/70 dark:text-white/70">
                        {type.bestFor}
                      </Text>
                    </div>
                  </Card>
                ))}
              </div>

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

            <Divider margins="lg" />

            <section
              className="space-y-6"
              aria-labelledby="possibilities-heading"
            >
              <div className="space-y-3">
                <Heading
                  id="possibilities-heading"
                  className="title text-3xl sm:text-4xl lg:text-5xl"
                  size="h2"
                >
                  What a partnership can include
                </Heading>
                <Text className="text-base text-black/70 dark:text-white/70">
                  We pick the pieces that fit your goals, timeline, and format,
                  and the proposal lists exactly what you get.
                </Text>
              </div>

              <div className="columns-1 gap-4 md:columns-2">
                {opportunityAreas.map((area) => (
                  <Card
                    key={area.title}
                    variant="soft"
                    size="lg"
                    className="mb-4 break-inside-avoid space-y-4"
                  >
                    <div className="flex items-center gap-3">
                      <IconBadge>{area.icon}</IconBadge>
                      <Heading className="title text-2xl" size="h3">
                        {area.title}
                      </Heading>
                    </div>
                    <Text className="text-sm leading-6 text-black/70 dark:text-white/70">
                      {area.description}
                    </Text>
                  </Card>
                ))}
              </div>
            </section>

            <Divider margins="lg" />

            <Card variant="solid" size="lg" className="space-y-6">
              <div className="max-w-3xl space-y-3">
                <Heading className="title text-2xl sm:text-3xl" size="h2">
                  Community first, even when a brand is involved
                </Heading>
                <Text className="text-sm leading-6 text-black/70 dark:text-white/70">
                  A partnership can help create something memorable. It cannot
                  buy access to the people who make Ryan Meetup worth showing up
                  for.
                </Text>
              </div>

              <ul className="grid gap-4 sm:grid-cols-2">
                {partnershipBoundaries.map((boundary) => (
                  <li
                    key={boundary.title}
                    className="space-y-2 rounded-2xl border border-black/10 bg-black/5 p-5 dark:border-white/10 dark:bg-white/[0.03]"
                  >
                    <Heading className="title text-lg" size="h3">
                      {boundary.title}
                    </Heading>
                    <Text className="text-sm leading-6 text-black/70 dark:text-white/70">
                      {boundary.body}
                    </Text>
                  </li>
                ))}
              </ul>

              <Text className="border-t border-black/10 pt-5 text-sm leading-6 font-semibold dark:border-white/10">
                Every collaboration has to add to the Ryan experience—not
                interrupt it, extract from it, or make the community feel like
                the product.
              </Text>
            </Card>

            <Divider margins="lg" />

            <section className="space-y-6" aria-labelledby="measure-heading">
              <div className="space-y-3">
                <Heading
                  id="measure-heading"
                  className="title text-3xl sm:text-4xl lg:text-5xl"
                  size="h2"
                >
                  How we measure it
                </Heading>
                <Text className="text-base text-black/70 dark:text-white/70">
                  Every partnership ends with a recap report you can forward to
                  your team or client.
                </Text>
              </div>
              <ul className="grid gap-4 sm:grid-cols-2">
                {recapReport.map((item) => (
                  <li key={item.title}>
                    <Card variant="soft" size="md" className="h-full space-y-2">
                      <Heading className="title text-xl" size="h3">
                        {item.title}
                      </Heading>
                      <Text className="text-sm leading-6 text-black/70 dark:text-white/70">
                        {item.body}
                      </Text>
                    </Card>
                  </li>
                ))}
              </ul>
            </section>

            <Divider margins="lg" />

            <section className="space-y-6" aria-labelledby="next-steps-heading">
              <div className="space-y-3">
                <Heading
                  id="next-steps-heading"
                  className="title text-3xl sm:text-4xl lg:text-5xl"
                  size="h2"
                >
                  How it works
                </Heading>
              </div>

              <Card variant="solid" size="lg" className="space-y-0">
                {nextSteps.map((step, index) => (
                  <div
                    key={step.title}
                    className={`flex gap-4 ${
                      index < nextSteps.length - 1 ? "pb-6" : ""
                    }`}
                  >
                    <div className="flex w-16 shrink-0 flex-col items-center">
                      <IconBadge size="lg">{index + 1}</IconBadge>
                      {index < nextSteps.length - 1 && (
                        <span className="mt-3 h-full w-px bg-black/10 dark:bg-white/10" />
                      )}
                    </div>
                    <div
                      className={`flex-1 space-y-2 ${
                        index < nextSteps.length - 1
                          ? "border-b border-black/10 pb-6 dark:border-white/10"
                          : ""
                      }`}
                    >
                      <Heading className="title text-2xl" size="h3">
                        {step.title}
                      </Heading>
                      <Text className="text-sm leading-6 text-black/70 dark:text-white/70">
                        {step.body}
                      </Text>
                    </div>
                  </div>
                ))}
              </Card>
            </section>

            <Divider margins="lg" />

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

            <Divider margins="lg" />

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
