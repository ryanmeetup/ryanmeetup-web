import { defineConfig, devices } from "@playwright/test";
import path from "node:path";
import { customerAccountEnvironment } from "./tests/fixtures/customer-account";
import {
  fakeShopify,
  forgetCachedShopifyReads,
} from "./tests/fixtures/fake-shopify";

const port = Number(process.env.MY_REVIEWS_PORT ?? 3132);
const fixturePort = Number(process.env.MY_REVIEWS_FIXTURE_PORT ?? 54359);
const shopify = fakeShopify(
  Number(process.env.MY_REVIEWS_SHOPIFY_PORT ?? 54381),
);
// Each run reads the fixture catalog as committed, not a cached copy.
forgetCachedShopifyReads(".next-preview");
export default defineConfig({
  testDir: "./tests",
  testMatch: ["my-reviews-browser.spec.ts", "review-composer-browser.spec.ts"],
  workers: 1,
  fullyParallel: false,
  // CI's cold dev server compiles each route on first visit. One retry absorbs
  // that; Playwright still reports a test that needed it as flaky.
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure" },
  webServer: [
    {
      command: "node tests/fixtures/fake-supabase-server.mjs",
      url: `http://127.0.0.1:${fixturePort}/health`,
      reuseExistingServer: false,
      env: { FAKE_SUPABASE_PORT: String(fixturePort) },
    },
    shopify.server,
    {
      command: `npm run dev -- --port ${port}`,
      url: `http://localhost:${port}`,
      timeout: 120000,
      reuseExistingServer: false,
      env: {
        ...process.env,
        ...customerAccountEnvironment,
        SUPABASE_URL: `http://127.0.0.1:${fixturePort}`,
        MY_REVIEWS_FIXTURE: "1",
        NEXT_DIST_DIR: ".next-preview",
        ...shopify.env,
        STORE_REVIEW_PHOTOS_ENABLED: "false",
        NODE_OPTIONS: `${shopify.preload} --import=${path.resolve(__dirname, "tests/fixtures/my-reviews-preload.mjs")}`,
      },
    },
  ],
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
