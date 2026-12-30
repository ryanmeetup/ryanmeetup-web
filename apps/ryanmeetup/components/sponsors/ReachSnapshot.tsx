"use client";

import { useState } from "react";

import NextLink from "next/link";

import { Card, Heading, IconBadge, Modal, Text } from "@ryanmeetup/ui";
import {
  FaBirthdayCake as Age,
  FaCalendarAlt as Events,
  FaEye as Views,
  FaFlagUsa as UnitedStates,
  FaGlobeAmericas as Website,
  FaInstagram as Instagram,
  FaMale as Men,
  FaMapMarkedAlt as Chapters,
  FaNewspaper as Press,
  FaPlane as Abroad,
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
// shares: 25-34 38.3% and 35-44 25.1%; men 85.1%; US 73.5%; UK 7.9% and
// Canada 6.7%. Rounded down.
const followerProfile = [
  { icon: <Age className="h-4 w-4" />, value: "63%", label: "Aged 25 to 44" },
  { icon: <Men className="h-4 w-4" />, value: "85%", label: "Men" },
  {
    icon: <UnitedStates className="h-4 w-4" />,
    value: "73%",
    label: "In the US",
  },
  {
    icon: <Abroad className="h-4 w-4" />,
    value: "14%",
    label: "In the UK and Canada",
  },
];

// Instagram figures come from @ryanmeetup's own insights, read December 30,
// 2026: 119,276 followers; 4,340,984 views in 90 days, 51.4% non-followers.
const buildReachSnapshot = ({
  activeChapters,
  eventsPastYear,
  pressFeatures,
}: ReachSnapshotProps) => [
  {
    icon: <Instagram className="h-4 w-4" />,
    value: "119k+",
    label: "Instagram followers",
    href: "https://www.instagram.com/ryanmeetup/",
    external: true,
  },
  {
    icon: <Views className="h-4 w-4" />,
    value: "4.3M+",
    label: "90-day Instagram views",
    href: "https://www.instagram.com/ryanmeetup/",
    external: true,
  },
  {
    icon: <Website className="h-4 w-4" />,
    value: "113k+",
    label: "Site visitors in 2026",
    modal: true,
  },
  {
    icon: <Press className="h-4 w-4" />,
    value: String(pressFeatures),
    label: "Press features",
    href: "/press",
  },
  {
    icon: <Chapters className="h-4 w-4" />,
    value: String(activeChapters),
    label: "Active chapters",
    href: "/chapters",
  },
  {
    icon: <Events className="h-4 w-4" />,
    value: String(eventsPastYear),
    label: "Events in the past year",
    href: "/events/all",
  },
];

const cardLink =
  "group block h-full w-full cursor-pointer rounded-2xl text-left focus-visible:ring-2 focus-visible:ring-black/40 focus-visible:outline-none dark:focus-visible:ring-white/40";

const ReachSnapshot = (props: ReachSnapshotProps) => {
  const reachSnapshot = buildReachSnapshot(props);
  const [showTrafficModal, setShowTrafficModal] = useState(false);

  return (
    <>
      <Card variant="solid" size="lg" className="@container space-y-6">
        <ul className="grid gap-3 @md:grid-cols-2 @min-[40rem]:grid-cols-3">
          {reachSnapshot.map((item) => {
            const Arrow = item.external ? ArrowUpRight : ArrowRight;
            const content = (
              <Card
                variant="soft"
                size="sm"
                hover
                // Phones stack the label beside the icon, so six cards stay
                // short; wider cards run it under the icon and number.
                className="grid h-full grid-cols-[auto_1fr_auto] content-start items-center gap-x-2.5 @md:gap-y-2"
              >
                <IconBadge className="row-span-2 @md:row-span-1">
                  {item.icon}
                </IconBadge>
                <p className="font-cooper text-3xl leading-none tracking-wider text-black dark:text-white">
                  {item.value}
                </p>
                <Arrow
                  aria-hidden
                  className="row-span-2 h-4 w-4 text-black/50 transition group-hover:text-black @md:row-span-1 dark:text-white/50 dark:group-hover:text-white"
                />
                <Text className="col-start-2 text-sm text-black/70 @md:col-span-full @md:col-start-1 dark:text-white/70">
                  {item.label}
                </Text>
              </Card>
            );

            return (
              <li key={item.label}>
                {item.modal ? (
                  <button
                    type="button"
                    onClick={() => setShowTrafficModal(true)}
                    className={cardLink}
                  >
                    {content}
                  </button>
                ) : item.external ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                    className={cardLink}
                  >
                    {content}
                  </a>
                ) : (
                  <NextLink href={item.href!} className={cardLink}>
                    {content}
                  </NextLink>
                )}
              </li>
            );
          })}
        </ul>

        <div className="space-y-4 border-t border-black/10 pt-6 dark:border-white/10">
          <Heading className="title text-2xl" size="h3">
            Who follows us on Instagram
          </Heading>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-5 @lg:grid-cols-4">
            {followerProfile.map((item) => (
              <div
                key={item.label}
                className="flex flex-col-reverse justify-end gap-1"
              >
                <dt className="text-sm text-black/70 dark:text-white/70">
                  {item.label}
                </dt>
                <dd className="flex items-center gap-2 font-cooper text-2xl leading-none tracking-wider text-black dark:text-white">
                  <span
                    aria-hidden
                    className="shrink-0 text-black/70 dark:text-white/70"
                  >
                    {item.icon}
                  </span>
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
          <Text className="text-xs text-black/70 dark:text-white/70">
            Top US cities: New York, Los Angeles, and Chicago. Over half of our
            views come from people who don&apos;t follow us yet. Instagram and
            site figures as of December 30, 2026.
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
