import { EmptyState, SectionHeader } from "@ryanmeetup/ui";
import type { SectionHeaderProps } from "@ryanmeetup/ui";
import type { ReactNode } from "react";
import { SponsorLogoCard } from "./SponsorLogo";
import type { SponsorLogo } from "./SponsorLogo";

type SponsorSectionBaseProps = {
  id?: string;
  title: string;
  description?: string;
  /** Shown beside the title; defaults to the partner count. `false` hides it. */
  meta?: ReactNode | false;
  emptyMessage?: string;
  className?: string;
  gridClassName?: string;
  headerAlign?: SectionHeaderProps["align"];
  headingClassName?: string;
};

export type SponsorSectionProps = SponsorSectionBaseProps &
  (
    | {
        /** Rendered as logo cards. */
        sponsors: SponsorLogo[];
        cardClassName?: string;
        imageClassName?: string;
        count?: never;
        children?: never;
      }
    | {
        /** Cards the app renders itself, placed in the section's grid. */
        children: ReactNode;
        /** How many sponsors the children show, for the meta and empty state. */
        count: number;
        sponsors?: never;
        cardClassName?: never;
        imageClassName?: never;
      }
  );

/**
 * A titled grid of sponsors with an empty state. Pass `sponsors` for plain
 * logo cards, or `children` with a `count` when the app renders richer cards.
 */
const SponsorSection = (props: SponsorSectionProps) => {
  const {
    id,
    title,
    description,
    meta,
    emptyMessage = "Nothing to show here yet.",
    className,
    gridClassName = "sm:grid-cols-2 xl:grid-cols-3",
    headerAlign,
    headingClassName,
  } = props;
  const logos = props.sponsors;
  const count = logos ? logos.length : props.count;

  return (
    <section id={id} className={`space-y-6 ${className ?? ""}`}>
      <SectionHeader
        title={title}
        description={description}
        meta={meta === false ? undefined : (meta ?? `${count} partners`)}
        align={headerAlign}
        headingClassName={headingClassName}
      />
      {count ? (
        <div className={`grid gap-4 ${gridClassName}`}>
          {logos
            ? logos.map((sponsor) => (
                <SponsorLogoCard
                  key={sponsor.name}
                  {...sponsor}
                  className={props.cardClassName ?? "h-56 p-6"}
                  imageClassName={props.imageClassName ?? "h-40"}
                />
              ))
            : props.children}
        </div>
      ) : (
        <EmptyState
          message={emptyMessage}
          className={headerAlign === "left" ? "text-left" : undefined}
        />
      )}
    </section>
  );
};

export { SponsorSection };
