"use client";

import { useState } from "react";

import Image from "next/image";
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

const buildReachSnapshot = ({
  activeChapters,
  eventsPastYear,
  pressFeatures,
}: ReachSnapshotProps) => [
  {
    value: "112k+",
    label: "Followers on Instagram",
    href: "https://www.instagram.com/ryanmeetup/",
    cta: "Instagram",
    external: true,
  },
  {
    value: "3M+",
    label: "Monthly views across Instagram and TikTok",
    href: "https://www.tiktok.com/@ryanmeetup/",
    cta: "TikTok",
    external: true,
  },
  {
    value: "140k+",
    label: "Annual visitors to RyanMeetup.com",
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
      </Card>

      <Modal
        open={showTrafficModal}
        setIsOpen={setShowTrafficModal}
        title="Website Traffic Snapshot"
        closable
        dismissOnOutsideClick
        size="2xl"
        panelClassName="p-4 sm:p-5 lg:p-6"
      >
        <div className="space-y-4">
          <Text className="text-sm text-black/70 dark:text-white/70">
            Recent Ryan Meetup website traffic showing annual visitors, page
            views, and traffic growth.
          </Text>

          <div className="overflow-hidden rounded-2xl border border-black/10 dark:border-white/10">
            <Image
              src="/stats2.png"
              alt="Ryan Meetup website traffic snapshot"
              width={2902}
              height={890}
              className="h-auto w-full"
              priority
            />
          </div>
        </div>
      </Modal>
    </>
  );
};

export { ReachSnapshot };
