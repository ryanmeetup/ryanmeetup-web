import { LogoCard, LogoMarquee } from "@ryanmeetup/ui";
import type { LogoCardProps, LogoMarqueeProps } from "@ryanmeetup/ui";

export type SponsorLogo = {
  name: string;
  src: string;
  /** Shown in dark mode instead of `src`. */
  darkSrc?: string;
  href: string;
};
/**
 * Turns an app's sponsors into logos, leaving out any without an image.
 * `pick` resolves the image URLs (and optionally a tracking href), so the CMS
 * shape stays in the app.
 */
export function sponsorLogos<T extends { name: string; href: string }>(
  sponsors: readonly T[],
  pick: (sponsor: T) => { src?: string; darkSrc?: string; href?: string },
): SponsorLogo[] {
  return sponsors.flatMap((sponsor) => {
    const { src, darkSrc, href = sponsor.href } = pick(sponsor);
    if (!src) return [];
    return [{ name: sponsor.name, href, src, ...(darkSrc ? { darkSrc } : {}) }];
  });
}

export type SponsorLogoCardProps = SponsorLogo &
  Omit<LogoCardProps, "alt" | "src" | "href">;
const SponsorLogoCard = ({ name, ...props }: SponsorLogoCardProps) => (
  <LogoCard alt={name} {...props} />
);

export type SponsorLogoMarqueeProps = Omit<LogoMarqueeProps, "items"> & {
  sponsors: SponsorLogo[];
  imageClassName?: string;
};
const SponsorLogoMarquee = ({
  sponsors,
  imageClassName,
  ...props
}: SponsorLogoMarqueeProps) => (
  <LogoMarquee
    items={sponsors.map(({ name, ...sponsor }) => ({
      ...sponsor,
      alt: name,
      key: name,
      imageClassName,
    }))}
    {...props}
  />
);

export { SponsorLogoCard, SponsorLogoMarquee };
