import { FaRegNewspaper as News } from "react-icons/fa";
import { Button } from "./Button";
import { Divider } from "./Divider";
import { Kicker } from "./Kicker";
import { ryanMeetupSocialLinks } from "./ryanMeetupSocialLinks";
import { SocialLinkGrid } from "./SocialLinkGrid";

export type RyanMeetupFollowPanelProps = {
  /** The label above the social links, e.g. "Find us online". */
  kicker: string;
  /** Where the newsletter sign-up lives on this site. */
  newsletterHref: string;
  className?: string;
};

/** Ryan Meetup's social links and newsletter sign-up, for a contact page. */
export function RyanMeetupFollowPanel({
  kicker,
  newsletterHref,
  className,
}: RyanMeetupFollowPanelProps) {
  return (
    <div
      className={`col-span-2 text-black md:col-span-1 dark:text-white ${className ?? ""}`}
    >
      <Kicker className="mb-3 hidden xl:block">{kicker}</Kicker>
      <SocialLinkGrid links={ryanMeetupSocialLinks} />
      <Divider margins="lg" />
      <Button.Link
        href={newsletterHref}
        size="md"
        leftIcon={<News />}
        variant="primary"
        className="w-full"
      >
        <span className="sm:hidden">Join newsletter</span>
        <span className="hidden sm:inline">Sign up for our newsletter</span>
      </Button.Link>
    </div>
  );
}
