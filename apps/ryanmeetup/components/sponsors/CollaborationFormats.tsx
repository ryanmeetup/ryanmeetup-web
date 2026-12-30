import type { ReactNode } from "react";

import Image from "next/image";

import { Card, DisclosureCard, Heading, IconBadge, Text } from "@ryanmeetup/ui";
import {
  FaBullhorn as Megaphone,
  FaCalendarAlt as Calendar,
  FaRegLightbulb as Idea,
} from "react-icons/fa";
import { GoArrowUp as ArrowUp } from "react-icons/go";

import { sponsorshipCaseStudies } from "@/lib/sponsorship-case-studies";
import { scopedCollaborationTypes } from "@/lib/sponsorship-program";

type ScopedCollaborationType = (typeof scopedCollaborationTypes)[number];

const icons: Record<ScopedCollaborationType["slug"], ReactNode> = {
  "event-sponsorship": <Calendar className="h-4 w-4" />,
  "custom-event": <Megaphone className="h-4 w-4" />,
  "brand-collaboration": <Idea className="h-4 w-4" />,
};

const Inclusions = ({ items }: { items: readonly string[] }) => (
  <ul className="space-y-2">
    {items.map((item) => (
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
);

/** Links a format to the case study on this page that shows it. */
const PastExample = ({ slug }: { slug: string }) => {
  const study = sponsorshipCaseStudies.find((item) => item.slug === slug);
  if (!study) return null;

  return (
    <a
      href={`#case-study-${study.slug}`}
      className="group flex items-center gap-3 rounded-xl border border-black/10 bg-black/5 p-2 pr-3 transition hover:border-black/30 focus-visible:ring-2 focus-visible:ring-black/40 focus-visible:outline-none dark:border-white/10 dark:bg-white/5 dark:hover:border-white/40 dark:focus-visible:ring-white/40"
    >
      <Image
        src={study.image.src}
        alt=""
        width={64}
        height={48}
        className="h-12 w-16 shrink-0 rounded-lg object-cover"
      />
      <span className="min-w-0 grow text-sm">
        <span className="block font-semibold text-black dark:text-white">
          {study.title}
        </span>
        <span className="block text-black/70 dark:text-white/70">
          Past work: {study.brand}
        </span>
      </span>
      <ArrowUp
        aria-hidden
        className="h-4 w-4 shrink-0 text-black/50 transition group-hover:text-black dark:text-white/50 dark:group-hover:text-white"
      />
    </a>
  );
};

/**
 * The three ways a brand can work with us, one per row with what it includes
 * alongside. Phones fold that list away.
 */
const CollaborationFormats = () => (
  <ul className="space-y-4">
    {scopedCollaborationTypes.map((type) => (
      <li key={type.slug}>
        <Card
          variant="soft"
          size="md"
          className="grid gap-4 @lg:grid-cols-2 @lg:grid-rows-[auto_auto_1fr] @lg:gap-x-8"
        >
          <div className="flex items-center gap-3">
            <IconBadge>{icons[type.slug]}</IconBadge>
            <Heading className="title text-xl" size="h3">
              {type.name}
            </Heading>
          </div>
          <Text className="text-sm leading-6 text-black/70 dark:text-white/70">
            {type.description}
          </Text>
          <div className="border-t border-black/10 pt-4 @lg:col-start-2 @lg:row-span-3 @lg:row-start-1 @lg:border-t-0 @lg:pt-0 dark:border-white/10">
            <DisclosureCard
              className="@lg:hidden"
              buttonClassName="flex w-full items-center justify-between gap-4 rounded text-left text-sm font-semibold text-black focus-visible:ring-2 focus-visible:ring-black/40 focus-visible:outline-none dark:text-white dark:focus-visible:ring-white/40"
              panelClassName="pt-3"
              iconClassName="h-3 w-3"
              summary="What it typically includes"
            >
              <Inclusions items={type.typicallyIncludes} />
            </DisclosureCard>
            <div className="hidden space-y-3 @lg:block">
              <p className="text-sm font-semibold text-black dark:text-white">
                What it typically includes
              </p>
              <Inclusions items={type.typicallyIncludes} />
            </div>
          </div>
          <div className="@lg:self-end">
            <PastExample slug={type.exampleSlug} />
          </div>
        </Card>
      </li>
    ))}
  </ul>
);

export { CollaborationFormats };
