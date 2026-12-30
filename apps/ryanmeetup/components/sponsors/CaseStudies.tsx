import Image from "next/image";

import { Card, Heading, MetaLabel, Text } from "@ryanmeetup/ui";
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

    <div className="space-y-4">
      {sponsorshipCaseStudies.map((study) => (
        <Card
          key={study.slug}
          variant="soft"
          size="lg"
          className="grid gap-6 @xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]"
        >
          <div className="relative aspect-[3/2] overflow-hidden rounded-2xl border border-black/10 @xl:self-center dark:border-white/10">
            <Image
              src={study.image.src}
              alt={study.image.alt}
              fill
              className="object-cover"
              sizes="(min-width: 1280px) 400px, 100vw"
            />
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <MetaLabel as="p">{study.where}</MetaLabel>
              <Heading className="title text-2xl" size="h3">
                {study.title} with {study.brand}
              </Heading>
              {study.turnout && (
                <p className="text-lg font-semibold text-black dark:text-white">
                  {study.turnout}
                </p>
              )}
            </div>
            <Text className="text-sm leading-6 text-black/70 dark:text-white/70">
              {study.summary}
            </Text>
            <Text className="text-sm leading-6 text-black/70 dark:text-white/70">
              {study.brandRole}
            </Text>
            <ul
              className="flex flex-wrap gap-x-4 gap-y-2 border-t border-black/10 pt-4 dark:border-white/10"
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
  </section>
);

export { CaseStudies };
