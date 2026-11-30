"use client";

import { Card, ErrorCallout, Heading, Text } from "@ryanmeetup/ui";
import { formatMoney } from "@/lib/money";
import { cartOrigin } from "@/lib/product-origin";
import { CartLineItem } from "./cart-line";
import { CartNote } from "./cart-note";
import { useCart } from "./cart-provider";
import { CheckoutButton } from "./checkout-button";
import { CurrencyEstimateNote } from "./currency-estimate-note";
import { EmptyCartButton } from "./empty-cart-button";
import { EmptyCartPrompt } from "./empty-cart-prompt";
import { FinalSaleNote } from "./final-sale-note";
import { SupportLine } from "./support-note";
import { CartSavings, PromotionProgress } from "./promotion";

export function CartPage() {
  const { cart, error, loading } = useCart();

  if (!cart?.lines.length) {
    return (
      <main
        data-analytics-placement="cart_page"
        className="store-container min-h-[62vh] py-16 sm:py-24"
      >
        <EmptyCartPrompt className="mx-auto max-w-xl" />
      </main>
    );
  }

  return (
    <main
      data-analytics-placement="cart_page"
      className="store-container py-12 sm:py-16"
    >
      <Heading size="h1" className="text-4xl sm:text-5xl">
        Your cart
      </Heading>
      <div className="mt-10 grid gap-8 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="space-y-4" aria-busy={loading}>
          {cart.lines.map((line) => (
            <CartLineItem key={line.id} line={line} from={cartOrigin} />
          ))}
          {error && <ErrorCallout>{error}</ErrorCallout>}
          <EmptyCartButton />
        </div>
        <Card size="lg" className="h-fit xl:sticky xl:top-28">
          <Heading size="h2" className="text-2xl">
            Order summary
          </Heading>
          <PromotionProgress quantity={cart.totalQuantity} className="mt-6" />
          <div className="mt-6 border-b border-black/10 pb-5 dark:border-white/10">
            <div className="flex justify-between">
              <Text>Subtotal</Text>
              <strong>{formatMoney(cart.cost.subtotalAmount)}</strong>
            </div>
            <CartSavings cart={cart} className="mt-2" />
          </div>
          <CurrencyEstimateNote
            subtotal={cart.cost.subtotalAmount}
            className="mt-4"
          />
          <Text className="mt-4 text-sm">
            Shipping, discounts, and taxes are calculated securely at checkout.{" "}
            <FinalSaleNote />
          </Text>
          <Text className="mt-4 text-sm">
            <SupportLine />
          </Text>
          <CartNote className="mt-6" />
          <CheckoutButton placement="cart_page" className="mt-6" />
        </Card>
      </div>
    </main>
  );
}
