import { ryanMeetupSocialLinks } from "./ryanMeetupSocialLinks";
import {
  SiteFooter,
  type SiteFooterLink,
  type SiteFooterSection,
} from "./SiteFooter";

export type RyanMeetupFooterProps = {
  className?: string;
  homeHref?: string;
  /** Site-specific link columns, shown before the shared Ryan Meetup ones. */
  sections?: SiteFooterSection[];
  /** Repeat the social links as a text column. Off where the labelled icon row is enough. */
  followColumn?: boolean;
  /** The site's own stack. Each site runs on different services, so none is assumed. */
  builtWith: SiteFooterLink[];
};

export function RyanMeetupFooter({
  className,
  homeHref = "/",
  sections = [],
  followColumn = true,
  builtWith,
}: RyanMeetupFooterProps) {
  return (
    <SiteFooter
      title="RYAN MEETUP"
      subtitle="NO BRYANS ALLOWED"
      homeHref={homeHref}
      className={className}
      sections={[
        ...sections,
        ...(followColumn
          ? [
              {
                title: "Follow us",
                links: ryanMeetupSocialLinks.map(({ href, label }) => ({
                  href,
                  label,
                })),
              },
            ]
          : []),
        {
          title: "Built with",
          columns: 2,
          links: builtWith,
        },
      ]}
      socialLinks={ryanMeetupSocialLinks}
      socialLabel="Follow us"
      credit={{ href: "https://ryanle.dev/", label: "Ryan Le" }}
    />
  );
}
