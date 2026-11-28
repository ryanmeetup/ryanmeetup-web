import {
  ryanMeetupSocialProfiles,
  type RyanMeetupSocialProfile,
} from "@ryanmeetup/brand/socials";
import type { ReactNode } from "react";
import {
  FaFacebook as Facebook,
  FaInstagram as Instagram,
  FaTiktok as TikTok,
  FaYoutube as YouTube,
} from "react-icons/fa";
import { FaThreads as Threads } from "react-icons/fa6";
import { PiLetterCirclePBold as Partiful } from "react-icons/pi";
import type { SocialLink } from "./SocialLinkGrid";

const icons: Record<RyanMeetupSocialProfile["id"], ReactNode> = {
  instagram: <Instagram className="title" />,
  facebook: <Facebook className="title" />,
  partiful: <Partiful className="title" />,
  youtube: <YouTube className="title" />,
  tiktok: <TikTok className="title" />,
  threads: <Threads className="title" />,
};

/** Ryan Meetup's profiles with their icons, ready for SocialLinkGrid or a footer. */
export const ryanMeetupSocialLinks: SocialLink[] = ryanMeetupSocialProfiles.map(
  ({ id, href, label, ctaVerb }) => ({ href, label, ctaVerb, icon: icons[id] }),
);
