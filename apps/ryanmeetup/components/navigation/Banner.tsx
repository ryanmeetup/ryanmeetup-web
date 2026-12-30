"use client";

import { Banner as SharedBanner, Button, Text } from "@ryanmeetup/ui";
import { usePathname } from "next/navigation";
import { useActiveCampaign } from "@/components/global/useCampaignActive";

// Types
import type { CSSProperties } from "react";
import type { BannerPalette, SiteBanner } from "@/lib/banners";

export type BannerProps = {
  banners: readonly SiteBanner[];
  /** The banner live when the server rendered the page. */
  initialBanner?: SiteBanner;
  className?: string;
};

// The shared Banner's variant classes win the cascade over app overrides, so
// palette colours are marked important. A palette that never changes with the
// theme may also pin them inline.
const palettes: Record<
  BannerPalette,
  {
    banner: string;
    bannerStyle?: CSSProperties;
    action: string;
    actionStyle?: CSSProperties;
  }
> = {
  // Deep green and gold from the St. Ryan's Day III artwork.
  shamrock: {
    banner: "border-b-0! bg-[#063426]! text-[#b9934a]!",
    action:
      "border-[#b9934a]! bg-[#b9934a]! text-[#063426]! hover:border-[#d4b66e]! hover:bg-[#d4b66e]! dark:text-[#063426]! focus-visible:ring-[#fffbe2]!",
  },
  sunset: {
    banner: "border-[#f6c500]/40 bg-[#ef3d23] text-[#f4f0df]",
    bannerStyle: {
      backgroundColor: "#ef3d23",
      borderColor: "rgba(246, 197, 0, 0.4)",
      color: "#f4f0df",
    },
    action:
      "border-[#f6c500] bg-[#f6c500] text-[#4b210f] hover:border-[#ffe168] hover:bg-[#ffe168]",
    actionStyle: {
      backgroundColor: "#f6c500",
      borderColor: "#f6c500",
      color: "#4b210f",
    },
  },
  // Inverts with the theme so it always stands apart from the header.
  ink: {
    banner:
      "border-white/10! bg-black! text-white! dark:border-black/10! dark:bg-white! dark:text-black!",
    action:
      "border-white! bg-white! text-black! hover:bg-white/85! dark:border-black! dark:bg-black! dark:text-white! dark:hover:bg-black/85!",
  },
};

/**
 * Site-wide announcement above the header. Shows the first banner in
 * `lib/banners.ts` whose schedule is live, and hides it on the page it links to.
 */
export function Banner({
  banners,
  initialBanner,
  className = "",
}: BannerProps) {
  const banner = useActiveCampaign(banners, initialBanner);
  const pathname = usePathname();

  if (!banner || pathname === banner.href) return null;

  const palette = palettes[banner.palette];

  return (
    <SharedBanner
      key={banner.id}
      variant="neutral"
      icon={banner.icon}
      iconAlign="center"
      aria-label={banner.ariaLabel}
      className={`${className} ${palette.banner}`}
      style={palette.bannerStyle}
      actionClassName="max-sm:self-stretch"
      action={
        <Button.Link
          href={banner.href}
          size="sm"
          variant="secondary"
          leftIcon={banner.actionIcon}
          className={`w-full whitespace-nowrap sm:w-auto ${palette.action}`}
          style={palette.actionStyle}
        >
          {banner.actionLabel}
        </Button.Link>
      }
    >
      <p className="font-cooper text-xl">{banner.message}</p>
      {banner.description && (
        <Text className="mt-1 text-sm! text-[#fffbe2]! dark:text-[#fffbe2]!">
          {banner.description}
        </Text>
      )}
    </SharedBanner>
  );
}
