// Components
import { Banner } from "@/components/navigation";
import { FloatingCta } from "@/components/global";
import {
  RyanMeetupFooter,
  Button,
  SiteHeader,
  sitePaddingX,
  ThemeToggle,
} from "@ryanmeetup/ui";
import { FaHandshakeSimple as Handshake } from "react-icons/fa6";
import {
  FaCalendarAlt as Calendar,
  FaMapMarkerAlt as MapPin,
} from "react-icons/fa";
import { routes } from "@/lib/constants";
import {
  getLiveBanner,
  siteBanners,
  stRyansDayBanner,
  stRyansDayEvent,
} from "@/lib/banners";

// Types
import type { ReactNode } from "react";

const builtWith = [
  { href: "https://vercel.com", label: "Vercel" },
  { href: "https://nextjs.org/", label: "Next.js" },
  { href: "https://react.dev/", label: "React" },
  { href: "https://www.typescriptlang.org/", label: "TypeScript" },
  { href: "https://tailwindcss.com/", label: "Tailwind CSS" },
  { href: "https://headlessui.com/", label: "Headless UI" },
  { href: "https://www.contentful.com/", label: "Contentful" },
  { href: "https://www.mapbox.com/", label: "Mapbox" },
  { href: "https://playwright.dev/", label: "Playwright" },
];

type LayoutProps = {
  className?: string;
  children: ReactNode;
  fullscreen?: boolean;
};

const Layout = (props: LayoutProps) => {
  const { className, children, fullscreen = false } = props;

  return (
    <main>
      <Banner
        banners={siteBanners}
        initialBanner={getLiveBanner()}
        className={sitePaddingX}
      />
      <SiteHeader
        wordmark="RYAN"
        routes={routes}
        cta={{
          href: "/sponsors/partnerships",
          label: "Partner with us",
          icon: <Handshake aria-hidden />,
        }}
        actions={<ThemeToggle />}
      />
      <section
        // The paper texture is the light background and the gradient the
        // dark one. Both come from the theme class, so the first paint is
        // already right instead of waiting for the client to read the theme.
        className={`${className ?? ""} flex h-full flex-col bg-white bg-[url('/crumbled.png')] bg-cover bg-repeat text-white dark:bg-black dark:bg-gradient-to-b dark:from-neutral-900 dark:to-black dark:text-white ${fullscreen ? "bg-black" : `py-8 ${sitePaddingX}`}`}
      >
        {children}
      </section>

      <FloatingCta
        id={stRyansDayBanner.id}
        href={stRyansDayBanner.href}
        label={stRyansDayEvent.name}
        description="St. Ryan returns with a Tennessee twang."
        className="max-w-md"
        action={
          <Button.Link
            href={stRyansDayBanner.href}
            aria-label={`RSVP to ${stRyansDayEvent.name}`}
            variant="secondary"
            leftIcon={stRyansDayBanner.actionIcon}
            className="border-[#b9934a]! bg-[#b9934a]! text-[#063426]! hover:border-[#d4b66e]! hover:bg-[#d4b66e]! focus-visible:ring-[#fffbe2]! dark:text-[#063426]!"
          >
            RSVP
          </Button.Link>
        }
        expiresAt={stRyansDayBanner.expiresAt}
        details={[
          {
            rows: [
              {
                icon: <Calendar className="h-3 w-3 fill-current" aria-hidden />,
                text: stRyansDayEvent.date,
              },
              {
                icon: <MapPin className="h-3 w-3 fill-current" aria-hidden />,
                text: stRyansDayEvent.location,
              },
            ],
          },
        ]}
        ariaLabel={`RSVP to ${stRyansDayBanner.ariaLabel}`}
        hiddenRoutes={[
          "/rsvp",
          "/srd",
          "/awards",
          "/baseball",
          "/name-change",
          // On phones it covers the button that starts a partnership.
          "/sponsors/partnerships",
        ]}
        theme={{
          panel: "bg-[#063426]",
          border: "border-[#b9934a] hover:border-[#d4b66e]",
          text: "text-[#b9934a]",
          subtext: "text-[#fffbe2]",
          detailIcon: "text-[#b9934a]",
          iconPanel: "bg-[#b9934a]",
          iconText: "text-[#063426]",
          dismissPanel:
            "border-[#b9934a] bg-[#063426] text-[#fffbe2] hover:border-[#d4b66e]",
          glow: "bg-[radial-gradient(circle_at_top,_rgba(185,147,74,0.25),_transparent_60%)]",
          halo: "bg-[conic-gradient(from_180deg,_rgba(185,147,74,0.4),_rgba(6,52,38,0.15),_rgba(185,147,74,0.4))]",
          focusRing: "focus-visible:ring-[#d4b66e]",
        }}
        icon={stRyansDayBanner.icon}
      />

      <RyanMeetupFooter
        className={sitePaddingX}
        followColumn={false}
        builtWith={builtWith}
      />
    </main>
  );
};

export { Layout };
