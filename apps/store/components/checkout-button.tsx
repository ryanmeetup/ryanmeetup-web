"use client";

import { useId } from "react";
import { Button, MetaLabel } from "@ryanmeetup/ui";
import { FiArrowRight, FiLock } from "react-icons/fi";
import { trackStoreEvent } from "@/lib/analytics";
import { useCart } from "./cart-provider";

/** Shopify's hosted checkout, or a disabled stand-in while the store runs on demo data. */
export function CheckoutButton({
  className = "",
  placement,
}: {
  className?: string;
  placement: "cart_drawer" | "cart_page";
}) {
  const { cart, commerceConfigured, noteChanged, saveNote } = useCart();
  const assuranceId = useId();

  if (!commerceConfigured || !cart) {
    return (
      <Button fullWidth size="md" className={className} disabled>
        Connect Shopify to checkout
      </Button>
    );
  }
  return (
    <div className={className}>
      {/* Shopify's hosted checkout is another origin, so this is a full page load, not a client navigation. */}
      <Button.Link
        href={cart.checkoutUrl}
        size="lg"
        fullWidth
        rightIcon={<FiArrowRight aria-hidden />}
        data-analytics-ignore
        aria-describedby={assuranceId}
        onClick={(event) => {
          trackStoreEvent("checkout_clicked", {
            placement,
            subtotal: `${cart.cost.subtotalAmount.currencyCode} ${cart.cost.subtotalAmount.amount}`,
          });
          if (!noteChanged) return;
          // A note typed just before the click is still saving; it has to reach the cart before checkout opens.
          event.preventDefault();
          saveNote().then(
            (saved) => {
              if (saved?.checkoutUrl) window.location.assign(saved.checkoutUrl);
            },
            () => {
              // The cart shows the error and the shopper can press Checkout again.
            },
          );
        }}
      >
        Checkout
      </Button.Link>
      <MetaLabel
        id={assuranceId}
        className="mt-2 flex items-center justify-center gap-1.5"
      >
        <FiLock aria-hidden /> Secure checkout by Shopify
      </MetaLabel>
    </div>
  );
}
