"use client";

import { StoreError } from "@/components/store-error";
import { SITE_NAME } from "@/lib/metadata";
import "./globals.css";

/**
 * Replaces the root layout when the layout itself fails, so it brings its own
 * document, styles, and theme. Like the rest of the store, it is always dark.
 */
export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <html lang="en" className="dark" style={{ colorScheme: "dark" }}>
      <body className="antialiased">
        <title>{`Something went wrong | ${SITE_NAME}`}</title>
        <StoreError error={error} retry={retry} />
      </body>
    </html>
  );
}
