"use client";

import { useState } from "react";
import type { ReactNode } from "react";

import NextLink from "next/link";

import { Card, Heading, Modal, Text } from "@ryanmeetup/ui";
import {
  FaCalendarAlt as Events,
  FaGlobeAmericas as Website,
  FaMapMarkedAlt as Chapters,
  FaNewspaper as Press,
} from "react-icons/fa";
import {
  GoArrowRight as ArrowRight,
  GoArrowUpRight as ArrowUpRight,
} from "react-icons/go";

type ReachSnapshotProps = {
  /** Counted from Contentful, so these three never go stale. */
  activeChapters: number;
  eventsPastYear: number;
  pressFeatures: number;
};

// Vercel Web Analytics for ryanmeetup.com, read December 30, 2026. Country and
// device shares cover the 12 months to that date.
const siteTraffic = [
  { value: "113k+", label: "Visitors" },
  { value: "238k+", label: "Page views" },
  { value: "85%", label: "Of visitors from the US" },
  { value: "76%", label: "Of visitors on a phone" },
];

// Meta Business Suite follower demographics, read December 30, 2026. Exact
// shares: 18-24 21.9%; 25-34 38.3% and 35-44 25.1%; US 73.5%; UK 7.9% and
// Canada 6.7%. Rounded down, except 21.9% to 22%.
const followerProfile = [
  { percent: 22, label: "Aged 18 to 24" },
  { percent: 63, label: "Aged 25 to 44" },
  { percent: 73, label: "In the US" },
  { percent: 14, label: "In the UK and Canada" },
];

const instagramUrl = "https://www.instagram.com/ryanmeetup/";

// Instagram figures come from @ryanmeetup's own insights, read December 30,
// 2026: 119,276 followers; 4,340,984 views in 90 days, 51.4% non-followers;
// 771,231 interactions in 90 days, from followers and non-followers alike.
const headlineStats = [
  {
    value: "4.3M+",
    label: "Instagram views in 90 days",
    detail: "Over half come from people who don't follow us yet.",
  },
  {
    value: "119k+",
    label: "Instagram followers",
    detail: "Our posts got 771k+ interactions in 90 days.",
  },
];

const focusRing =
  "rounded-lg focus-visible:ring-2 focus-visible:ring-black/40 focus-visible:outline-none dark:focus-visible:ring-white/40";

const arrowStyle =
  "h-4 w-4 shrink-0 text-black/50 transition group-hover:text-black dark:text-white/50 dark:group-hover:text-white";

const SupportingStat = ({
  icon,
  value,
  label,
}: {
  icon: ReactNode;
  value: string;
  label: string;
}) => (
  <>
    <span className="flex items-center gap-2">
      <span
        aria-hidden
        className="shrink-0 text-black/70 transition group-hover:text-black dark:text-white/70 dark:group-hover:text-white"
      >
        {icon}
      </span>
      <span className="font-cooper text-2xl leading-none tracking-wider text-black dark:text-white">
        {value}
      </span>
      <ArrowRight aria-hidden className={arrowStyle} />
    </span>
    <span className="mt-1 block text-sm text-black/70 dark:text-white/70">
      {label}
    </span>
  </>
);

const ReachSnapshot = ({
  activeChapters,
  eventsPastYear,
  pressFeatures,
}: ReachSnapshotProps) => {
  const [showTrafficModal, setShowTrafficModal] = useState(false);
  const statLink = `group block ${focusRing}`;

  return (
    <>
      <Card variant="solid" size="lg" className="@container space-y-6">
        <ul className="grid gap-6 @lg:grid-cols-2">
          {headlineStats.map((stat) => (
            <li
              key={stat.label}
              className="border-black/10 not-first:border-t not-first:pt-6 @lg:not-first:border-t-0 @lg:not-first:border-l @lg:not-first:pt-0 @lg:not-first:pl-6 dark:border-white/10"
            >
              <a
                href={instagramUrl}
                target="_blank"
                rel="noreferrer"
                className={statLink}
              >
                <span className="flex items-start justify-between gap-3">
                  <span className="font-cooper text-5xl leading-none tracking-wider text-black @min-[40rem]:text-6xl dark:text-white">
                    {stat.value}
                  </span>
                  <ArrowUpRight aria-hidden className={arrowStyle} />
                </span>
                <span className="mt-3 block font-semibold text-black dark:text-white">
                  {stat.label}
                </span>
                <span className="mt-1 block text-sm leading-6 text-black/70 dark:text-white/70">
                  {stat.detail}
                </span>
              </a>
            </li>
          ))}
        </ul>

        <ul className="grid grid-cols-2 gap-x-4 gap-y-5 border-t border-black/10 pt-6 @min-[40rem]:grid-cols-4 dark:border-white/10">
          <li>
            <button
              type="button"
              onClick={() => setShowTrafficModal(true)}
              className={`${statLink} w-full cursor-pointer text-left`}
            >
              <SupportingStat
                icon={<Website className="h-4 w-4" />}
                value="113k+"
                label="Site visitors in 2026"
              />
            </button>
          </li>
          <li>
            <NextLink href="/press" className={statLink}>
              <SupportingStat
                icon={<Press className="h-4 w-4" />}
                value={String(pressFeatures)}
                label="Press features"
              />
            </NextLink>
          </li>
          <li>
            <NextLink href="/chapters" className={statLink}>
              <SupportingStat
                icon={<Chapters className="h-4 w-4" />}
                value={String(activeChapters)}
                label="Active chapters"
              />
            </NextLink>
          </li>
          <li>
            <NextLink href="/events/all" className={statLink}>
              <SupportingStat
                icon={<Events className="h-4 w-4" />}
                value={String(eventsPastYear)}
                label="Events in the past year"
              />
            </NextLink>
          </li>
        </ul>

        <div className="space-y-4 border-t border-black/10 pt-6 dark:border-white/10">
          <Heading className="title text-2xl" size="h3">
            Who follows us on Instagram
          </Heading>
          <dl className="grid gap-x-8 gap-y-4 @lg:grid-cols-2">
            {followerProfile.map((item) => (
              <div
                key={item.label}
                className="grid grid-cols-[1fr_auto] items-end gap-y-2 text-sm"
              >
                <dt className="text-black/70 dark:text-white/70">
                  {item.label}
                </dt>
                <dd className="font-semibold text-black dark:text-white">
                  {item.percent}%
                </dd>
                <div
                  aria-hidden
                  className="col-span-2 h-2 overflow-hidden rounded-full bg-black/10 dark:bg-white/10"
                >
                  <div
                    className="h-full rounded-full bg-black dark:bg-white"
                    style={{ width: `${item.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </dl>
          <Text className="text-xs text-black/70 dark:text-white/70">
            Instagram and site figures as of December 30, 2026.
          </Text>
        </div>
      </Card>

      <Modal
        open={showTrafficModal}
        setIsOpen={setShowTrafficModal}
        title="RyanMeetup.com in 2026"
        closable
        dismissOnOutsideClick
      >
        <dl className="grid grid-cols-2 gap-3">
          {siteTraffic.map((item) => (
            <Card
              key={item.label}
              variant="soft"
              size="md"
              className="flex flex-col-reverse justify-end gap-1"
            >
              <dt className="text-sm text-black/70 dark:text-white/70">
                {item.label}
              </dt>
              <dd className="font-cooper text-3xl tracking-wider text-black dark:text-white">
                {item.value}
              </dd>
            </Card>
          ))}
        </dl>
        <Text className="mt-4 text-xs text-black/70 dark:text-white/70">
          Source: Vercel Web Analytics, January 1 to December 30, 2026.
        </Text>
      </Modal>
    </>
  );
};

export { ReachSnapshot };
