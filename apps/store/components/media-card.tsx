import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { FiArrowRight } from "react-icons/fi";
import { Button, Card } from "@ryanmeetup/ui";

type MediaCardProps = {
  href: string;
  linkProps?: Omit<
    ComponentProps<typeof Link>,
    "href" | "className" | "children"
  >;
  /** The image or fallback, filling the frame; a feature frame is taller than square on desktop. */
  media: ReactNode;
  /** Positioned inside the frame and inside the link. */
  badges?: ReactNode;
  /** Positioned over the frame but outside the link, for controls that must not navigate. */
  mediaOverlay?: ReactNode;
  /** A short read-only label above the title, such as an earned highlight. */
  kicker?: ReactNode;
  title: ReactNode;
  /** Extra body content under the title; inside the link on a grid card. */
  children?: ReactNode;
  /** Rendered after the link inside the card, for sibling controls. */
  after?: ReactNode;
  /**
   * `grid` is the square shelf card. `feature` is the same object given a page-wide row:
   * the frame beside the body on desktop, a larger title, and an explicit call to action.
   */
  layout?: "grid" | "feature";
  /** The feature layout's call-to-action label. */
  action?: ReactNode;
  /** The feature layout's title level; grid cards are always `h3`. */
  heading?: "h2" | "h3";
};

/**
 * The store's one card shell: a square image above a Cooper title, the whole of it a
 * single link. Product cards and the home page's collection tiles both use it so the
 * two read as the same object.
 */
export function MediaCard(props: MediaCardProps) {
  if (props.layout === "feature") return <FeatureMediaCard {...props} />;
  const {
    href,
    linkProps,
    media,
    badges,
    mediaOverlay,
    kicker,
    title,
    children,
    after,
  } = props;
  return (
    <Card
      size="none"
      hover
      className="relative flex h-full flex-col overflow-hidden bg-white/65 dark:bg-white/5"
    >
      <div className="relative flex flex-1 flex-col">
        <Link
          href={href}
          {...linkProps}
          className="group flex flex-1 flex-col rounded-2xl focus-visible:ring-2 focus-visible:ring-black/40 focus-visible:outline-none focus-visible:ring-inset dark:focus-visible:ring-white/40"
        >
          <div className="relative aspect-square overflow-hidden bg-black/5 dark:bg-white/5">
            {media}
            {badges}
          </div>
          <div className="flex flex-1 flex-col gap-2 p-3 sm:p-5">
            {kicker}
            <h3 className="flex items-center gap-2 font-cooper text-base leading-tight tracking-wide text-black sm:text-xl dark:text-white">
              {title}
            </h3>
            {children}
          </div>
        </Link>
        {mediaOverlay && (
          <div className="pointer-events-none absolute inset-x-0 top-0 aspect-square">
            {mediaOverlay}
          </div>
        )}
      </div>
      {after}
    </Card>
  );
}

/**
 * The body holds more than a link should announce, so the call to action is the one
 * link keyboards and screen readers meet; the photo is a pointer shortcut to the same place.
 */
function FeatureMediaCard({
  href,
  linkProps,
  media,
  badges,
  mediaOverlay,
  kicker,
  title,
  children,
  after,
  action,
  heading: Heading = "h2",
}: MediaCardProps) {
  return (
    <Card
      size="none"
      className="relative flex flex-col overflow-hidden bg-white/65 lg:flex-row dark:bg-white/5"
    >
      {/* Square on phones; on desktop the frame runs the body's full height, so the photo never floats in a band. */}
      <div className="relative w-full shrink-0 lg:w-2/5 lg:max-w-lg">
        <Link
          href={href}
          {...linkProps}
          tabIndex={-1}
          aria-hidden
          className="relative block aspect-square overflow-hidden bg-black/5 lg:aspect-auto lg:h-full lg:min-h-full dark:bg-white/5"
        >
          {media}
          {badges}
        </Link>
        {mediaOverlay && (
          <div className="pointer-events-none absolute inset-0">
            {mediaOverlay}
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-5 p-6 sm:p-10 xl:p-14">
        <div className="flex flex-col gap-3">
          {kicker}
          <Heading className="font-cooper text-4xl leading-tight tracking-wide text-black sm:text-5xl lg:text-4xl xl:text-5xl dark:text-white">
            {title}
          </Heading>
        </div>
        {children}
        {action && (
          <div>
            <Button.Link
              href={href}
              {...linkProps}
              size="lg"
              className="!w-full sm:!w-auto"
              rightIcon={<FiArrowRight aria-hidden />}
            >
              {action}
            </Button.Link>
          </div>
        )}
      </div>
      {after}
    </Card>
  );
}
