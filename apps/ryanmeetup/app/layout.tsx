// Components
import { BryanChecker } from "@/components/global";
import { ThemeProvider, ThemeScript, ToastHost } from "@ryanmeetup/ui";

// Types
import type { Metadata, Viewport } from "next";
import { SITE_NAME, SITE_URL } from "@/utils/metadata";

// Utilities
import { Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

const defaultImage = {
  url: "/group-photos/rockies.jpg",
  width: 3490,
  height: 2328,
  alt: "Ryan Meetup group photo",
};

// Site-wide defaults only. Nested fields are replaced, not merged, so a canonical
// or og:url here would be inherited by every page that sets none, including the
// 404 page. Pages pass a short title; the browser tab adds the site name.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: "Wanna meet other Ryans? Join the Ryan Meetup!",
  applicationName: SITE_NAME,
  openGraph: {
    siteName: SITE_NAME,
    locale: "en_US",
    type: "website",
    images: [defaultImage],
  },
  twitter: { card: "summary_large_image", images: [defaultImage.url] },
  keywords: [
    "ryan gathering",
    "ryan meetup",
    "ryan meet up",
    "ryan convention",
    "ryan event",
    "ryan society",
    "gathering of the ryans",
    "council of ryans",
    "ryan association",
    "ryan club",
    "ryan social club",
    "ryancon",
    "network of ryans",
    "ryan network",
    "ryan reunion",
    "ryan's game show",
    "last ryan standing",
    "ryan roundup",
    "ryan rendezvous",
    "st ryans day",
    "ryan rave",
    "rytoberfest",
    "ryan retreat",
    "ryan resort",
    "ryans near me",
    "ryan events near me",
    "ryan rose",
    "ryan le",
    "ryan cousins",
    "ryan vesler",
    "ryan reynolds",
    "ryan gosling",
    "ryan seacrest",
    "ryan stiles",
    "ryan hailey",
    "ryan cunningham",
    "ryans meeting up",
    "ryan party",
    "ryan meetup official",
    "ryan meetup community",
    "meet other ryans",
    "ryan meetup organization",
  ],
};

// Fields use the compact text-sm size on touch screens too, which iOS would
// otherwise zoom into on focus. maximumScale stops that zoom; iOS still
// allows pinch-to-zoom.
export const viewport: Viewport = {
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className="dark"
      // Lets Next.js skip smooth scrolling when moving between pages.
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body className={inter.className}>
        <ThemeProvider>
          <BryanChecker />
          {children}
          <Analytics />
          <ToastHost />
        </ThemeProvider>
      </body>
    </html>
  );
}
