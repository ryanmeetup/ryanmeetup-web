"use client";

import { useState } from "react";

import NextLink from "next/link";

import { Card, Heading, Modal, Text } from "@ryanmeetup/ui";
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
// shares: 25-34 38.3% and 35-44 25.1%; men 85.1%; US 73.5%; UK 7.9% and
// Canada 6.7%. Rounded down.
const followerProfile = [
  { value: "63%", label: "Aged 25 to 44" },
  { value: "85%", label: "Men" },
  { value: "73%", label: "In the US" },
  { value: "14%", label: "In the UK and Canada" },
];

// Instagram figures come from @ryanmeetup's own insights, read December 30,
// 2026: 119,276 followers; 4,340,984 views in 90 days, 51.4% non-followers.
const buildReachSnapshot = ({
  activeChapters,
  eventsPastYear,
  pressFeatures,
}: ReachSnapshotProps) => [
  {
    value: "119k+",
    label: "Followers on Instagram",
    href: "https://www.instagram.com/ryanmeetup/",
    cta: "Instagram",
    external: true,
  },
  {
    value: "4.3M+",
    label: "Instagram views in 90 days, over half from non-followers",
    href: "https://www.instagram.com/ryanmeetup/",
    cta: "See the posts",
    external: true,
  },
  {
    value: "113k+",
    label: "Visitors to RyanMeetup.com in 2026",
    cta: "Site traffic",
    modal: true,
  },
  {
    value: String(pressFeatures),
    label: "Press features, from local news to ESPN and The New York Times",
    href: "/press",
    cta: "Press",
    external: false,
  },
  {
    value: String(activeChapters),
    label: "Active chapters across the US and Canada",
    href: "/chapters",
    cta: "Chapters",
    external: false,
  },
  {
    value: String(eventsPastYear),
    label: "National and chapter events in the past 12 months",
    href: "/events/all",
    cta: "All events",
    external: false,
  },
];

const ReachSnapshot = (props: ReachSnapshotProps) => {
  const reachSnapshot = buildReachSnapshot(props);
  const [showTrafficModal, setShowTrafficModal] = useState(false);

  return (
    <>
      <Card variant="solid" size="lg" className="space-y-4">
        <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {reachSnapshot.map((item) => {
            const content = (
              <Card
                variant="soft"
                size="md"
                hover
                className="flex h-full flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <Heading className="title text-3xl" size="h3">
                    {item.value}
                  </Heading>
                  <Text className="text-sm text-black/70 dark:text-white/70">
                    {item.label}
                  </Text>
                </div>

                <span className="inline-flex items-center gap-1 text-sm font-semibold text-black/70 transition group-hover:text-black dark:text-white/70 dark:group-hover:text-white">
                  {item.cta}
                  {item.external ? (
                    <ArrowUpRight aria-hidden className="h-4 w-4" />
                  ) : (
                    <ArrowRight aria-hidden className="h-4 w-4" />
                  )}
                </span>
              </Card>
            );

            if (item.modal) {
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setShowTrafficModal(true)}
                  className="group block cursor-pointer rounded-2xl text-left focus-visible:ring-2 focus-visible:ring-black/40 focus-visible:outline-none dark:focus-visible:ring-white/40"
                >
                  {content}
                </button>
              );
            }

            if (item.external) {
              return (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  className="group block rounded-2xl focus-visible:ring-2 focus-visible:ring-black/40 focus-visible:outline-none dark:focus-visible:ring-white/40"
                >
                  {content}
                </a>
              );
            }

            return (
              <NextLink
                key={item.label}
                href={item.href!}
                className="group block rounded-2xl focus-visible:ring-2 focus-visible:ring-black/40 focus-visible:outline-none dark:focus-visible:ring-white/40"
              >
                {content}
              </NextLink>
            );
          })}
        </div>

        <div className="space-y-4 border-t border-black/10 pt-6 dark:border-white/10">
          <Heading className="title text-2xl" size="h3">
            Who follows us on Instagram
          </Heading>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4">
            {followerProfile.map((item) => (
              <div
                key={item.label}
                className="flex flex-col-reverse justify-end gap-1"
              >
                <dt className="text-sm text-black/70 dark:text-white/70">
                  {item.label}
                </dt>
                <dd className="font-cooper text-3xl tracking-wider text-black dark:text-white">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
          <Text className="text-sm text-black/70 dark:text-white/70">
            Top US cities: New York, Los Angeles, and Chicago.
          </Text>
        </div>

        <Text className="text-xs text-black/70 dark:text-white/70">
          Instagram and site figures as of December 30, 2026.
        </Text>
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
