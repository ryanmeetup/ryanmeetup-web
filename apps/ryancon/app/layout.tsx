// Types
import type { Metadata, Viewport } from "next";

// Utilities
import { Geist, Geist_Mono } from "next/font/google";
import { ToastHost } from "@ryanmeetup/ui";
import {
  DEFAULT_IMAGE,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
} from "@/utils/metadata";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Site-wide defaults only. Nested fields are replaced, not merged, so a canonical
// or og:url here would be inherited by every page that sets none, including the
// 404 page. Pages pass a short title; the browser tab adds the site name.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    siteName: SITE_NAME,
    locale: "en_US",
    type: "website",
    images: [DEFAULT_IMAGE],
  },
  twitter: { card: "summary_large_image", images: [DEFAULT_IMAGE.url] },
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
    <html lang="en" className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
        <ToastHost />
      </body>
    </html>
  );
}
