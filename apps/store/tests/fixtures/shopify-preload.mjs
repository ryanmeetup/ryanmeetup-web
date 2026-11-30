// Process-only Storefront shim for the store's Playwright servers. Never import
// this from application code. The app's Shopify client calls
// https://<shop>/api/<version>/graphql.json; this sends those calls for the
// synthetic shop to the fake Storefront server instead, so every suite runs
// the real client against a fixed catalog without touching live Shopify.
const fake = process.env.FAKE_SHOPIFY_ORIGIN;
if (fake) {
  if (
    process.env.SHOPIFY_STOREFRONT_API_TOKEN !== "synthetic-storefront-token" ||
    !/^http:\/\/127\.0\.0\.1:\d+$/.test(fake)
  )
    throw new Error("Refusing a non-synthetic Shopify Storefront setup");
  const shop = `https://${process.env.SHOPIFY_STORE_DOMAIN}/api/`;
  const original = globalThis.fetch;
  globalThis.fetch = (input, init) => {
    const href = input instanceof Request ? input.url : String(input);
    if (!href.startsWith(shop)) return original(input, init);
    const target = `${fake}/api/${href.slice(shop.length)}`;
    return original(
      input instanceof Request ? new Request(target, input) : target,
      init,
    );
  };
}
