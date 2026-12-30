import { FaAddressCard as MembershipCard } from "react-icons/fa";
import {
  FaCalendarCheck as CalendarCheck,
  FaClover as Clover,
} from "react-icons/fa6";

import type { ReactNode } from "react";
import { getActiveCampaign } from "@/utils/campaign";
import type { CampaignWindow } from "@/utils/campaign";

export type BannerPalette = "sunset" | "ink" | "shamrock";

export type SiteBanner = CampaignWindow & {
  /** Stable identifier, used as the React key. */
  id: string;
  message: string;
  description?: string;
  icon?: ReactNode;
  href: string;
  actionLabel: string;
  /** Shown before the action label. */
  actionIcon?: ReactNode;
  /** Accessible name for the announcement region. */
  ariaLabel: string;
  palette: BannerPalette;
  /**
   * Required so no banner outlives its campaign. Use an ISO 8601 time with an
   * explicit offset; the banner disappears at this instant.
   */
  expiresAt: string;
};

export const stRyansDayEvent = {
  name: "St. Ryan's Day 4",
  date: "March 20, 2027",
  location: "Nashville, TN",
  endsAt: "2027-03-20T22:00:00.000Z",
};

export const stRyansDayBanner: SiteBanner = {
  id: "st-ryans-day-4-2027",
  message: "Feeling lucky, Ryan? St. Ryan's Day returns!",
  description: `Join us on ${stRyansDayEvent.date} in ${stRyansDayEvent.location}, for our fourth annual celebration of having the best name in the world. `,
  icon: <Clover className="h-8 w-8" aria-hidden />,
  href: "/rsvp",
  actionLabel: "Count me in",
  actionIcon: <CalendarCheck className="h-4 w-4" aria-hidden />,
  ariaLabel: stRyansDayEvent.name,
  palette: "shamrock",
  expiresAt: stRyansDayEvent.endsAt,
};

/**
 * Site-wide announcements shown above the header. The first entry whose
 * `startsAt`/`expiresAt` window contains the current time is shown, so order
 * by priority. Expired entries hide themselves and can be pruned at leisure.
 */
export const siteBanners: SiteBanner[] = [
  stRyansDayBanner,
  {
    id: "ryd-sales-2026",
    message:
      "RY-Ds are back! Order your own anodized membership card, Ryan Pre-Check included.",
    href: "/ryd",
    actionLabel: "Order",
    actionIcon: <MembershipCard aria-hidden />,
    ariaLabel: "RY-D membership cards are on sale again",
    palette: "ink",
    expiresAt: "2026-11-09T00:00:00-05:00",
  },
];

/** The banner to show right now, if any. */
export const getLiveBanner = () => getActiveCampaign(siteBanners, Date.now());
