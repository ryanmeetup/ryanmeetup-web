// Components
import { Sponsor } from "@/components/sponsors";
import { SponsorSection as SharedSponsorSection } from "@ryanmeetup/sponsors";

// Types
import type { Sponsor as SponsorType } from "@/lib/types";

type SponsorSectionProps = {
  id: string;
  title: string;
  description: string;
  sponsors: SponsorType[];
  kicker?: string | false;
  emptyMessage?: string;
  sponsorSize?: "default" | "featured" | "compact";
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
      count={sorted.length}
      headerAlign="left"
      headingClassName="text-3xl title sm:text-4xl lg:text-5xl"
      gridClassName={
        isDefaultSponsorGrid
          ? defaultGridClass
          : sponsorSize === "featured"
            ? "grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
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
    </SharedSponsorSection>
  );
};

export { SponsorSection };
