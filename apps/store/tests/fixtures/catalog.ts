import type { Product } from "../../lib/types";
import catalog from "./shopify-catalog.json";

/**
 * The fixture shop's products, as the fake Storefront server sells them and
 * the store's Shopify client maps them. Specs that need a product's details
 * read them here rather than restating them.
 */
export const fixtureProducts = catalog.products as Product[];

export function fixtureProduct(handle: string) {
  const product = fixtureProducts.find((entry) => entry.handle === handle);
  if (!product) throw new Error(`The fixture shop has no product ${handle}.`);
  return product;
}

/** A fixture product's Shopify GID, e.g. for a synthetic purchase of it. */
export function fixtureProductId(handle: string) {
  return fixtureProduct(handle).id;
}
