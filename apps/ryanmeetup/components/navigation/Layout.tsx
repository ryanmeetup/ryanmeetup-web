// Components
import { Banner } from "@/components/navigation";
import { FloatingCta } from "@/components/global";
import {
  RyanMeetupFooter,
  SiteHeader,
  sitePaddingX,
  ThemeToggle,
} from "@ryanmeetup/ui";
import { FaHandshakeSimple as Handshake } from "react-icons/fa6";
import { FiSun } from "react-icons/fi";
import {
  FaCalendarAlt as Calendar,
  FaMapMarkerAlt as MapPin,
} from "react-icons/fa";
import { routes } from "@/lib/constants";
import { siteBanners } from "@/lib/banners";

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

const californiaCampaignExpiresAt = "2026-09-13T00:00:00-07:00";

const Layout = (props: LayoutProps) => {
  const { className, children, fullscreen = false } = props;

  return (
    <main>
      <Banner banners={siteBanners} className={sitePaddingX} />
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
        id="ryan-meetup-california-2026"
        href="/rsvp"
        label="RSVP"
        expiresAt={californiaCampaignExpiresAt}
        details={[
          {
            title: "Ready Player Ryan",
            href: "/rpr",
            rows: [
              {
                icon: <Calendar className="h-3 w-3 fill-current" />,
                text: "September 11, 2026",
              },
              {
                icon: <MapPin className="h-3 w-3 fill-current" />,
                text: "Orange, CA",
              },
            ],
          },
          {
            title: "Ryan Meetup × Sun Soaked",
            href: "/sunsoaked",
            rows: [
              {
                icon: <Calendar className="h-3 w-3 fill-current" />,
                text: "September 12, 2026",
              },
              {
                icon: <MapPin className="h-3 w-3 fill-current" />,
                text: "Huntington Beach, CA",
              },
            ],
          },
        ]}
        ariaLabel="RSVP to upcoming California events"
        hiddenRoutes={[
          "/rsvp",
          "/rpr",
          "/sunsoaked",
          "/awards",
          "/baseball",
          "/name-change",
        ]}
        theme={{
          panel: "bg-[#ef3d23]",
          border: "border-[#f6c500] hover:border-[#ffe168]",
          text: "text-[#f4f0df]",
          subtext: "text-[#f4f0df]",
          detailIcon: "text-[#f6c500]",
          iconPanel: "bg-[#f6c500]",
          iconText: "text-[#4b210f]",
          dismissPanel:
            "border-[#f6c500] bg-[#ef3d23] text-[#f4f0df] hover:border-[#ffe168]",
          glow: "bg-[radial-gradient(circle_at_top,_rgba(246,197,0,0.4),_transparent_60%)]",
          halo: "bg-[conic-gradient(from_180deg,_rgba(246,197,0,0.65),_rgba(244,240,223,0.15),_rgba(246,197,0,0.65))]",
          focusRing: "focus-visible:ring-[#f6c500]/80",
        }}
        icon={<FiSun className="h-7 w-7" aria-hidden />}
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
