import { defineConfig } from "@playwright/test";
// Lets specs render components that import images; see the helper.
import "../../scripts/playwright-asset-imports.cjs";
import {
  fakeShopify,
  forgetCachedShopifyReads,
} from "./tests/fixtures/fake-shopify";

// The e2e server runs on its own port, with its own build directory, so a run
// never competes with the dev server on 3002. Next keeps its dev lock inside
// the build directory, which is what lets the two coexist.
const port = Number(process.env.PLAYWRIGHT_PORT ?? 3102);
// Next's dev server answers /_next/static with a 403 for requests that arrive
// on 127.0.0.1, so pages would never hydrate; the e2e origin has to be localhost.
const origin = `http://localhost:${port}`;
// STORE_BASE_URL points the suite at a server you started yourself, such as a
// production build or a custom-reviews preview, instead of starting one.
const baseURL = process.env.STORE_BASE_URL || origin;
// Review storage goes to a synthetic Supabase, never the RMT project in .env.local.
const fakeSupabasePort = Number(process.env.FAKE_SUPABASE_PORT ?? 54360);
// The catalog and carts come from a synthetic Storefront API, never the live shop.
const shopify = fakeShopify(Number(process.env.FAKE_SHOPIFY_PORT ?? 54380));
// Each run reads the fixture catalog as committed, not a cached copy.
forgetCachedShopifyReads(".next-e2e");

export default defineConfig({
  testDir: "./tests",
  // These need their own fixture servers; each has a config of its own.
  testIgnore: [
    "my-reviews-browser.spec.ts",
    "review-composer-browser.spec.ts",
    "review-photos-browser.spec.ts",
  ],
  fullyParallel: false,
  retries: 0,
  reporter: "line",
  use: {
    baseURL,
    trace: "retain-on-failure",
  },
  webServer: process.env.STORE_BASE_URL
    ? undefined
    : [
        {
          command: "node tests/fixtures/fake-supabase-server.mjs",
          url: `http://127.0.0.1:${fakeSupabasePort}/health`,
          reuseExistingServer: false,
          env: { FAKE_SUPABASE_PORT: String(fakeSupabasePort) },
        },
        shopify.server,
        {
          command: `npm run dev -- --port ${port}`,
          url: origin,
          reuseExistingServer: !process.env.CI,
          env: {
            ...process.env,
            NEXT_DIST_DIR: ".next-e2e",
            // These win over the live shop in .env.local.
            ...shopify.env,
            NODE_OPTIONS: shopify.preload,
            SUPABASE_URL: `http://127.0.0.1:${fakeSupabasePort}`,
            SUPABASE_SECRET_KEY: "synthetic-supabase-secret",
            SHOPIFY_CUSTOMER_ACCOUNT_SHOP_ID: "123456",
            // The suite assumes sign-in closed, whatever .env.local turns on.
            STORE_CUSTOMER_ACCOUNT_SIGN_IN_ENABLED: "",
          },
        },
      ],
});
