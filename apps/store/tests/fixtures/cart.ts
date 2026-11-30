import type { Page } from "@playwright/test";
import type { Cart } from "../../lib/types";

const storageKey = "ryan-store-cart";

/**
 * Saves `cart` as the browser's cart before the next page loads, once, and
 * answers the store's refresh of it with the same cart, as Shopify does while
 * a cart is open. For tests about how a saved cart displays, including lines
 * for products the fixture shop doesn't sell.
 */
export async function seedStoredCart(page: Page, cart: Cart) {
  await page.route("**/api/cart", async (route) => {
    const body = route.request().postDataJSON();
    if (body?.action === "get" && body.cartId === cart.id)
      return route.fulfill({ json: { cart } });
    return route.continue();
  });
  await page.addInitScript(
    ([key, value]) => {
      if (sessionStorage.getItem("fixture-cart-seeded")) return;
      sessionStorage.setItem("fixture-cart-seeded", "1");
      localStorage.setItem(key, value);
    },
    [storageKey, JSON.stringify(cart)],
  );
}

/**
 * Opens a real cart in the fixture shop through the store's cart API and saves
 * it as the browser's cart, as adding to cart would. For tests that change the
 * cart afterwards. Navigates to the home page to reach the browser's storage.
 */
export async function createShopCart(
  page: Page,
  merchandiseId: string,
  quantity: number,
) {
  const response = await page.request.post("/api/cart", {
    data: { action: "add", merchandiseId, quantity },
  });
  const { cart } = (await response.json()) as { cart: Cart };
  await page.goto("/");
  await page.evaluate(
    ([key, value]) => localStorage.setItem(key, value),
    [storageKey, JSON.stringify(cart)],
  );
  return cart;
}
