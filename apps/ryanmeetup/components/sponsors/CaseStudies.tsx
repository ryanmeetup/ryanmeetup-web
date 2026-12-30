import Image from "next/image";
import NextLink from "next/link";

import { Card, Heading, Pill, Text } from "@ryanmeetup/ui";
import { convertImageUrl } from "@ryanmeetup/utils";
import {
  FaCalendarAlt as DateIcon,
  FaCamera as Photos,
  FaMapMarkerAlt as Pin,
  FaNewspaper as Press,
  FaPlay as Video,
} from "react-icons/fa";
import { GoArrowUpRight as ArrowUpRight } from "react-icons/go";

import { sponsorshipCaseStudies } from "@/lib/sponsorship-case-studies";
import type { Sponsor } from "@/lib/types";

const linkIcons = { press: Press, video: Video, photos: Photos };

/** The brand on its photo: its logo, or its name when there is no logo. */
const BrandBadge = ({ brand, logo }: { brand: string; logo?: string }) => (
  <div className="absolute top-3 right-3 flex h-16 w-32 items-center justify-center rounded-xl bg-white p-0.5 shadow-lg">
    {logo ? (
      <Image
        src={logo}
        alt={brand}
        width={224}
        height={117}
        className="h-full w-full object-contain"
      />
    ) : (
      <span className="text-center text-sm font-semibold text-black">
        {brand}
      </span>
    )}
  </div>
);

type CaseStudiesProps = {
  /** Contentful sponsors, for their logos. */
  sponsors: Sponsor[];
};

const CaseStudies = ({ sponsors }: CaseStudiesProps) => (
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

    <div className="grid gap-4 @xl:grid-cols-2">
      {sponsorshipCaseStudies.map((study) => (
        <Card
          key={study.slug}
          variant="soft"
          size="none"
          className="flex flex-col overflow-hidden"
        >
          <div className="relative aspect-[3/2]">
            <Image
              src={study.image.src}
              alt={study.image.alt}
              fill
              className="object-cover"
              sizes="(min-width: 1280px) 450px, (min-width: 640px) 50vw, 100vw"
            />
            <BrandBadge
              brand={study.brand}
              logo={convertImageUrl(
                sponsors.find((sponsor) => sponsor.name === study.brand)
                  ?.lightModeImage,
              )}
            />
            <Pill
              variant="overlay"
              size="md"
              className="absolute bottom-3 left-3"
            >
              {study.turnout}
            </Pill>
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

    <Text className="text-sm text-black/70 dark:text-white/70">
      See{" "}
      <NextLink className="underline underline-offset-4" href="/sponsors">
        every brand we&apos;ve worked with
      </NextLink>
      .
    </Text>
  </section>
);

export { CaseStudies };
