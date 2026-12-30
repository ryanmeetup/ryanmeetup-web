// Components
import NextLink from "next/link";
import { Sponsor } from "@/components/sponsors";
import { SponsorSection as SharedSponsorSection } from "@ryanmeetup/sponsors";
import { Card, Heading, Text } from "@ryanmeetup/ui";

// Types
import type { Sponsor as SponsorType } from "@/lib/types";
import {
  MONTHLY_BACKERS_ANCHOR,
  monthlyBacker,
} from "@/lib/sponsorship-program";

type SponsorSectionProps = {
  id: string;
  title: string;
  description: string;
  sponsors: SponsorType[];
  kicker?: string | false;
  emptyMessage?: string;
  sponsorSize?: "default" | "featured" | "compact";
  /** Ends the grid with an open spot, so it never looks full. */
  showOpenSpot?: boolean;
};

const SponsorSection = (props: SponsorSectionProps) => {
  const {
    sponsors,
    id,
    title,
    description,
    kicker,
    emptyMessage,
    sponsorSize = "default",
    showOpenSpot = false,
  } = props;
  const isDefaultSponsorGrid = sponsorSize === "default";
  const isRecurringSponsorSection =
    sponsors.length > 0 &&
    sponsors.every(
      (sponsor) => sponsor.partnershipType === "Recurring Sponsor",
    );
  const sorted = [...sponsors].sort((a, b) => a.name.localeCompare(b.name));
  const shouldFeatureRecurringSponsors =
    isDefaultSponsorGrid && isRecurringSponsorSection;
  const defaultGridClass = shouldFeatureRecurringSponsors
    ? "grid-cols-1 md:grid-cols-2"
    : "sm:grid-cols-2 lg:grid-cols-3";

  return (
    <SharedSponsorSection
      id={id}
      title={title}
      description={description}
      meta={kicker}
      emptyMessage={emptyMessage}
      count={sorted.length + (showOpenSpot ? 1 : 0)}
      headerAlign="left"
      headingClassName="text-3xl title sm:text-4xl lg:text-5xl"
      gridClassName={
        isDefaultSponsorGrid
          ? defaultGridClass
          : sponsorSize === "featured"
            ? // Fewer, larger logos than the supporters grid, on purpose.
              "grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            : "grid-cols-2 md:grid-cols-3 xl:grid-cols-5"
      }
    >
      {sorted.map((sponsor) => (
        <Sponsor
          key={sponsor.name}
          sponsor={sponsor}
          className="w-full"
          imageWrapperClassName={
            shouldFeatureRecurringSponsors
              ? sponsor.backerDescription
                ? "h-36 overflow-hidden sm:h-40"
                : "h-48 overflow-hidden sm:h-56"
              : undefined
          }
          imageClassName={
            shouldFeatureRecurringSponsors ? "object-center" : undefined
          }
          size={sponsorSize}
          placement={id}
        />
      ))}
      {showOpenSpot && (
        <NextLink
          href={MONTHLY_BACKERS_ANCHOR}
          className="group flex w-full rounded-2xl focus-visible:ring-2 focus-visible:ring-black/40 focus-visible:outline-none dark:focus-visible:ring-white/40"
        >
          <Card
            variant="outline"
            size="lg"
            hover
            className="flex min-h-[240px] w-full items-center justify-center border-dashed text-center"
          >
            <div className="space-y-3">
              <Heading className="title text-3xl" size="h3">
                Your brand here
              </Heading>
              <Text className="text-sm text-black/70 dark:text-white/70">
                Become a Monthly Backer for ${monthlyBacker.price} a month.
              </Text>
            </div>
          </Card>
        </NextLink>
      )}
    </SharedSponsorSection>
  );
};

export { SponsorSection };
