import Image from "next/image";
import NextLink from "next/link";

import { Card, Heading, MetaLabel, Pill, Text } from "@ryanmeetup/ui";
import { GoArrowUpRight as ArrowUpRight } from "react-icons/go";

import { sponsorshipCaseStudies } from "@/lib/sponsorship-case-studies";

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

    <div className="grid gap-4 @xl:grid-cols-2">
      {sponsorshipCaseStudies.map((study, index) => (
        <Card
          key={study.slug}
          variant="soft"
          size="none"
          // The first story runs full width, so an odd count fills the grid.
          className={`flex flex-col overflow-hidden ${index === 0 ? "@xl:col-span-2" : ""}`}
        >
          <div
            className={`relative aspect-[3/2] ${index === 0 ? "@xl:aspect-[2/1]" : ""}`}
          >
            <Image
              src={study.image.src}
              alt={study.image.alt}
              fill
              className="object-cover"
              sizes={
                index === 0
                  ? "(min-width: 1280px) 900px, 100vw"
                  : "(min-width: 1280px) 450px, (min-width: 640px) 50vw, 100vw"
              }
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
            <div className="space-y-1">
              <MetaLabel as="p">{study.where}</MetaLabel>
              <Heading className="title text-xl" size="h3">
                {study.title} with {study.brand}
              </Heading>
            </div>
            <Text className="grow text-sm leading-6 text-black/70 dark:text-white/70">
              {study.summary}
            </Text>
            <ul
              className="flex flex-wrap gap-x-4 gap-y-2"
              aria-label={`More about ${study.title}`}
            >
              {study.links.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded text-sm font-semibold text-black underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-black/40 focus-visible:outline-none dark:text-white dark:focus-visible:ring-white/40"
                  >
                    {item.label}
                    <ArrowUpRight aria-hidden className="h-4 w-4" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      ))}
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
