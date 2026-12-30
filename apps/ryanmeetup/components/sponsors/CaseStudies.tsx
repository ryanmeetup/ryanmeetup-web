import Image from "next/image";

import { Button, Card, Heading, Text } from "@ryanmeetup/ui";
import {
  FaCalendarAlt as DateIcon,
  FaCamera as Photos,
  FaMapMarkerAlt as Pin,
  FaNewspaper as Press,
  FaPlay as Video,
} from "react-icons/fa";
import { GoArrowUpRight as ArrowUpRight } from "react-icons/go";

import { sponsorshipCaseStudies } from "@/lib/sponsorship-case-studies";
import type { SponsorshipCaseStudy } from "@/lib/sponsorship-case-studies";

const linkIcons = { press: Press, video: Video, photos: Photos };

/**
 * The brand's logo over a fade in the bottom corner of its photo. Logos share
 * one area rather than one height, so a wide wordmark and a round badge look
 * equal.
 */
const BrandLogo = ({
  brand,
  logo,
}: Pick<SponsorshipCaseStudy, "brand" | "logo">) => {
  const ratio = logo.width / logo.height;
  const height = Math.min(76, Math.sqrt(7500 / ratio));

  return (
    <div className="absolute inset-x-0 bottom-0 flex justify-end bg-linear-to-t from-black/90 via-black/50 to-transparent px-5 pt-16 pb-4">
      <Image
        src={logo.src}
        alt={brand}
        width={Math.round(height * ratio)}
        height={Math.round(height)}
      />
    </div>
  );
};

const CaseStudies = () => (
  <section
    id="past-work"
    className="@container scroll-mt-28 space-y-6"
    aria-labelledby="past-work-heading"
  >
    <div className="space-y-3">
      <Heading
        id="past-work-heading"
        className="title text-3xl sm:text-4xl lg:text-5xl"
        size="h2"
      >
        What we&apos;ve done with brands
      </Heading>
      <Text className="text-base text-black/70 dark:text-white/70">
        A room full of people with the same name is a story reporters and feeds
        pick up on their own.
      </Text>
    </div>

    <div className="grid gap-4 @2xl:grid-cols-2">
      {sponsorshipCaseStudies.map((study) => (
        <div
          key={study.slug}
          id={`case-study-${study.slug}`}
          className="scroll-mt-28"
        >
          <Card
            variant="soft"
            size="none"
            className="flex h-full flex-col overflow-hidden"
          >
            <div className="relative aspect-[3/2]">
              <Image
                src={study.image.src}
                alt={study.image.alt}
                fill
                className="object-cover"
                sizes="(min-width: 1280px) 450px, (min-width: 640px) 50vw, 100vw"
              />
              <BrandLogo brand={study.brand} logo={study.logo} />
            </div>

            <div className="flex grow flex-col gap-3 p-5">
              <div className="space-y-2">
                <Heading className="title text-xl" size="h3">
                  {study.title}
                </Heading>
                <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-black/70 dark:text-white/70">
                  <li className="flex items-center gap-1.5">
                    <Pin aria-hidden className="h-3 w-3 shrink-0" />
                    {study.location}
                  </li>
                  <li className="flex items-center gap-1.5">
                    <DateIcon aria-hidden className="h-3 w-3 shrink-0" />
                    {study.date}
                  </li>
                </ul>
              </div>
              <Text className="grow text-sm leading-6 text-black/70 dark:text-white/70">
                {study.summary}
              </Text>
              <ul
                className="flex flex-wrap gap-2 border-t border-black/10 pt-4 dark:border-white/10"
                aria-label={`More about ${study.title}`}
              >
                {study.links.map((item) => {
                  const LinkIcon = linkIcons[item.kind];
                  return (
                    <li key={item.href}>
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noreferrer"
                        className="group inline-flex items-center gap-2 rounded-lg border border-black/10 bg-black/5 px-3 py-1.5 text-sm font-semibold text-black transition hover:border-black/30 focus-visible:ring-2 focus-visible:ring-black/40 focus-visible:outline-none dark:border-white/10 dark:bg-white/10 dark:text-white dark:hover:border-white/40 dark:focus-visible:ring-white/40"
                      >
                        <LinkIcon
                          aria-hidden
                          className="h-3 w-3 shrink-0 text-black/70 dark:text-white/70"
                        />
                        {item.label}
                        <ArrowUpRight
                          aria-hidden
                          className="h-3.5 w-3.5 shrink-0 text-black/50 transition group-hover:text-black dark:text-white/50 dark:group-hover:text-white"
                        />
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          </Card>
        </div>
      ))}
      <a
        href="#partnership-intake"
        className="group flex rounded-2xl focus-visible:ring-2 focus-visible:ring-black/40 focus-visible:outline-none dark:focus-visible:ring-white/40"
      >
        <Card
          variant="outline"
          size="lg"
          hover
          className="flex min-h-48 w-full flex-col items-center justify-center gap-2 border-dashed text-center"
        >
          <Heading className="title text-3xl" size="h3">
            Your brand here
          </Heading>
          <Text className="text-sm text-black/70 dark:text-white/70">
            Tell us what you have in mind.
          </Text>
        </Card>
      </a>
    </div>

    <Button.Link
      href="/sponsors"
      variant="secondary"
      size="md"
      fullWidth
      newTab={false}
    >
      See every brand we&apos;ve worked with
    </Button.Link>
  </section>
);

export { CaseStudies };
