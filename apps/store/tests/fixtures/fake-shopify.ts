import { rmSync } from "node:fs";
import path from "node:path";
import { customerAccountConfig } from "./customer-account";

/**
 * What a Playwright config needs to run the store against the fake Storefront
 * server on `port`: the server to start, the environment that names the
 * synthetic shop, and the preload that routes its API calls to the fake.
 */
export function fakeShopify(port: number) {
  const origin = `http://127.0.0.1:${port}`;
  return {
    server: {
      command: "node tests/fixtures/fake-shopify-server.mjs",
      url: `${origin}/health`,
      reuseExistingServer: false,
      env: { FAKE_SHOPIFY_PORT: String(port) },
    },
    env: {
      SHOPIFY_STORE_DOMAIN: customerAccountConfig.shopDomain,
      SHOPIFY_STOREFRONT_API_TOKEN: "synthetic-storefront-token",
      FAKE_SHOPIFY_ORIGIN: origin,
    },
    preload: `--import=${path.resolve(__dirname, "shopify-preload.mjs")}`,
    origin,
  };
}

/**
 * Forgets the Shopify reads a test server cached in `distDir`. Next keeps them
 * on disk between runs, so after an edit to the fixture catalog a server would
 * otherwise go on serving the old one for minutes.
 */
export function forgetCachedShopifyReads(distDir: string) {
  rmSync(path.resolve(__dirname, "../..", distDir, "dev/cache/fetch-cache"), {
    recursive: true,
    force: true,
  });
}
