"use client";

import { useMemo } from "react";

// Components
import NextLink from "next/link";
import { Card, Heading, sitePaddingX, Text, ThemedImage } from "@ryanmeetup/ui";
import { SponsorLogoMarquee, sponsorLogos } from "@ryanmeetup/sponsors";
import { SponsorLink } from "@/components/sponsors/SponsorLink";
import { buildSponsorTrackingHref } from "@/components/sponsors/SponsorLink";

// Types
import type { Sponsor } from "@/lib/types";

// Utilities
import { usePathname } from "next/navigation";
import { convertImageUrl } from "@ryanmeetup/utils";
import { MONTHLY_BACKERS_ANCHOR } from "@/lib/sponsorship-program";

type SponsorCarousel = {
  sponsors: Sponsor[];
};

const SponsorCarousel = (props: SponsorCarousel) => {
  const pathname = usePathname();

  const { sponsors } = props;

  const { topRow, bottomRow, featuredRecurringSponsor } = useMemo(() => {
    // Only sponsors with a logo can appear; the rest would render as gaps.
    const withLogo = sponsors.filter((sponsor) =>
      convertImageUrl(sponsor.lightModeImage),
    );
    const recurring = withLogo.filter(
      (sponsor) =>
        sponsor.partnershipType === "Recurring Sponsor" && sponsor.active,
    );
    const featured = withLogo.filter(
      (sponsor) => sponsor.partnershipType === "Featured Brand Partner",
    );
    const community = withLogo.filter(
      (sponsor) => sponsor.partnershipType === "Community Supporter",
    );
    const unassigned = withLogo.filter((sponsor) => !sponsor.partnershipType);

    const primaryRow = featured;
    const secondaryRow = [...community, ...unassigned];
    const nonRecurringSponsors = [...featured, ...community, ...unassigned];

    return {
      topRow: primaryRow.length > 0 ? primaryRow : nonRecurringSponsors,
      bottomRow: secondaryRow.length > 0 ? secondaryRow : nonRecurringSponsors,
      featuredRecurringSponsor: recurring.length === 1 ? recurring[0] : null,
    };
  }, [sponsors]);

  const rowLogos = (row: Sponsor[], placement: string) =>
    sponsorLogos(row, (sponsor) => ({
      src: convertImageUrl(sponsor.lightModeImage),
      darkSrc: convertImageUrl(sponsor.darkModeImage),
      href: buildSponsorTrackingHref({
        href: sponsor.href,
        sponsorName: sponsor.name,
        placement,
        partnershipType: sponsor.partnershipType,
        source: pathname,
      }),
    }));

  return (
    <div className="-mb-8 flex flex-col gap-4">
      {featuredRecurringSponsor ? (
        <div className={`grid gap-4 md:grid-cols-[3fr_2fr] ${sitePaddingX}`}>
          <SponsorLink
            href={featuredRecurringSponsor.href}
            sponsorName={featuredRecurringSponsor.name}
            placement="homepage_recurring_spotlight"
            partnershipType={featuredRecurringSponsor.partnershipType}
            className="group flex w-full rounded-2xl focus-visible:ring-2 focus-visible:ring-black/40 focus-visible:outline-none dark:focus-visible:ring-white/40"
          >
            <Card
              variant="solid"
              size="lg"
              hover
              className="flex w-full flex-col items-center justify-center gap-4 text-center"
            >
              <ThemedImage
                src={
                  convertImageUrl(featuredRecurringSponsor.lightModeImage) ?? ""
                }
                darkSrc={convertImageUrl(
                  featuredRecurringSponsor.darkModeImage,
                )}
                alt=""
                width={1100}
                height={550}
                className="h-[150px] w-auto max-w-full object-contain sm:h-[200px]"
                sizes="(max-width: 640px) 300px, 400px"
              />
              <div className="space-y-2">
                <Heading className="title text-2xl text-balance" size="h3">
                  {featuredRecurringSponsor.name} keeps Ryan Meetup moving
                </Heading>
                <Text className="text-sm text-balance text-black/70 dark:text-white/70">
                  Their monthly backing keeps us weird, welcoming, and possible
                  wherever Ryans gather.
                </Text>
              </div>
            </Card>
          </SponsorLink>

          <NextLink
            href={MONTHLY_BACKERS_ANCHOR}
            className="group flex w-full rounded-2xl focus-visible:ring-2 focus-visible:ring-black/40 focus-visible:outline-none dark:focus-visible:ring-white/40"
          >
            <Card
              variant="outline"
              size="lg"
              hover
              className="flex min-h-48 w-full flex-col items-center justify-center gap-2 border-dashed text-center"
            >
              <Heading className="title text-3xl" size="h3">
                Your brand here
              </Heading>
              <Text className="text-sm text-balance text-black/70 dark:text-white/70">
                See how monthly backing works.
              </Text>
            </Card>
          </NextLink>
        </div>
      ) : null}

      <SponsorLogoMarquee
        sponsors={rowLogos(topRow, "homepage_carousel_top")}
        itemClassName="mx-4 h-[120px] w-[11.5rem] sm:mx-6 sm:h-[176px] sm:w-[18rem]"
        imageClassName="h-[88px] sm:h-[128px]"
      />
      <SponsorLogoMarquee
        sponsors={rowLogos(bottomRow, "homepage_carousel_bottom")}
        speed={40}
        direction="right"
        itemClassName="mx-3 h-[92px] w-[8.5rem] sm:mx-4 sm:h-[132px] sm:w-[12.5rem]"
        imageClassName="h-[56px] sm:h-[88px]"
      />
    </div>
  );
};

export { SponsorCarousel };
