/**
 * Ryan Meetup's public profiles, in display order. Plain data so server code,
 * structured data and the UI kit's icon links all read the same list.
 */
export type RyanMeetupSocialProfile = {
  id: "instagram" | "facebook" | "partiful" | "youtube" | "tiktok" | "threads";
  label: string;
  href: string;
  /** How a call to action reads: "Follow on Instagram", "Subscribe to YouTube". */
  ctaVerb: string;
  /**
   * `social` profiles describe the organization and belong in schema.org
   * `sameAs`; `events` profiles list events rather than identify us.
   */
  kind: "social" | "events";
};

export const ryanMeetupSocialProfiles: readonly RyanMeetupSocialProfile[] = [
  {
    id: "instagram",
    label: "Instagram",
    href: "https://www.instagram.com/ryanmeetup/",
    ctaVerb: "Follow",
    kind: "social",
  },
  {
    id: "facebook",
    label: "Facebook",
    href: "https://www.facebook.com/ryanmeetup/",
    ctaVerb: "Follow",
    kind: "social",
  },
  {
    id: "partiful",
    label: "Partiful",
    href: "https://partiful.com/u/sJG4HpH0wS3ZA3YkzaL5",
    ctaVerb: "Follow",
    kind: "events",
  },
  {
    id: "youtube",
    label: "YouTube",
    href: "https://www.youtube.com/@ryanmeetup",
    ctaVerb: "Subscribe to",
    kind: "social",
  },
  {
    id: "tiktok",
    label: "TikTok",
    href: "https://www.tiktok.com/@ryanmeetup/",
    ctaVerb: "Follow",
    kind: "social",
  },
  {
    id: "threads",
    label: "Threads",
    href: "https://www.threads.net/@ryanmeetup",
    ctaVerb: "Follow",
    kind: "social",
  },
];

/** Each profile's URL by id, for code that needs one specific profile. */
export const ryanMeetupSocialProfileUrls = Object.fromEntries(
  ryanMeetupSocialProfiles.map((profile) => [profile.id, profile.href]),
) as Record<RyanMeetupSocialProfile["id"], string>;

/** The organization's identity profiles, for schema.org `sameAs`. */
export const ryanMeetupSameAs = ryanMeetupSocialProfiles
  .filter((profile) => profile.kind === "social")
  .map((profile) => profile.href);
