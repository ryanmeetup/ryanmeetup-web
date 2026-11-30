"use client";

import { createContext, useContext, useSyncExternalStore } from "react";
import { FiTag, FiX } from "react-icons/fi";
import { Banner, Button, IconButton, Text } from "@ryanmeetup/ui";
import { formatMoney, getCartSavings } from "@/lib/money";
import {
  currentPromotion,
  describeSaleDeadline,
  describeTierProgress,
  describeTiers,
  isPromotionLive,
  type Promotion,
} from "@/lib/promotion";
import type { Money } from "@/lib/types";
import { useDismissed } from "./use-dismissed";

// The server's verdict on whether the sale is running, which every consumer
// hydrates against before switching to the browser's clock.
const ServerLiveContext = createContext(false);

// One minute ticker shared by every consumer, so an open tab picks up the start and end
// of a sale without each price badge running its own timer.
const listeners = new Set<() => void>();
let ticker: number | undefined;
function subscribe(listener: () => void) {
  listeners.add(listener);
  ticker ??= window.setInterval(
    () => listeners.forEach((notify) => notify()),
    60_000,
  );
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      window.clearInterval(ticker);
      ticker = undefined;
    }
  };
}

/**
 * Shares the server's answer to whether the sale is running. The server's clock decides
 * the first render so the banner is in the page from the start; the browser's clock then
 * takes over, which also corrects a page cached from before the sale began or after it
 * ended.
 */
export function PromotionProvider({
  children,
  live,
}: {
  children: React.ReactNode;
  live: boolean;
}) {
  return (
    <ServerLiveContext.Provider value={live}>
      {children}
    </ServerLiveContext.Provider>
  );
}

/**
 * The running sale, or null when there isn't one. Each caller reads the clock itself:
 * a component that hydrates late, such as a streamed list of product cards, still
 * hydrates against the server's answer, which a value passed down from the provider
 * would already have replaced with the browser's.
 */
export function usePromotion() {
  const serverLive = useContext(ServerLiveContext);
  const live = useSyncExternalStore(
    subscribe,
    () => isPromotionLive(currentPromotion, Date.now()),
    () => serverLive,
  );
  return live ? currentPromotion : null;
}

/**
 * "Ends tomorrow" and the like once the sale's last day is close. Only the browser's clock
 * says it: pages are cached, so a server-rendered countdown could be days stale.
 */
export function useSaleDeadline() {
  const promotion = usePromotion();
  return useSyncExternalStore(
    subscribe,
    () => describeSaleDeadline(promotion, Date.now()),
    () => null,
  );
}

// Keyed by sale, so dismissing this one doesn't hide the next.
function useBannerDismissed(promotion: Promotion | null) {
  return useDismissed(`store:promotion-dismissed:${promotion?.name ?? ""}`);
}

export function PromotionBanner() {
  const promotion = usePromotion();
  const [dismissed, dismiss] = useBannerDismissed(promotion);
  const deadline = useSaleDeadline();
  if (!promotion || dismissed) return null;
  return (
    <Banner
      variant="brand"
      className="!px-0"
      contentClassName="store-container"
      icon={<FiTag className="h-6 w-6 sm:h-8 sm:w-8" aria-hidden />}
      iconAlign="center"
      aria-label={`${promotion.name} sale`}
      title={
        deadline
          ? `${promotion.name} sale: ${deadline.toLowerCase()}.`
          : `${promotion.name} sale is live now.`
      }
      actionClassName="max-sm:self-stretch"
      action={
        <div className="flex items-center gap-2">
          <Button.Link
            href="/collections/all"
            variant="secondary"
            size="sm"
            className="flex-1 whitespace-nowrap sm:flex-none"
          >
            Shop all
          </Button.Link>
          <IconButton
            label={`Dismiss ${promotion.name} banner`}
            tooltip={false}
            onClick={dismiss}
          >
            <FiX aria-hidden />
          </IconButton>
        </div>
      }
    >
      {/* Phones get the offer and the deadline; the reassurance waits for the room to say it. */}
      <p className="font-normal">
        {describeTiers(promotion.tiers)} through {promotion.endsLabel}.
        <span className="hidden sm:inline">
          {" "}
          Mix and match anything; the discount applies at checkout.
        </span>
      </p>
    </Banner>
  );
}

/** The running sale's offer and deadline, beside a product's price. */
export function PromotionNote({ className }: { className?: string }) {
  const promotion = usePromotion();
  const deadline = useSaleDeadline();
  if (!promotion) return null;
  return (
    // Tinted like the site-wide sale banner, so the offer reads as part of the price rather than fine print.
    <p
      className={`flex w-fit max-w-full items-center gap-3 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-3 text-sm text-indigo-950 dark:border-indigo-400/30 dark:bg-indigo-400/15 dark:text-indigo-50 ${className ?? ""}`}
    >
      <FiTag
        aria-hidden
        className="h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-300"
      />
      <span>
        <strong className="font-semibold">{promotion.name}:</strong>{" "}
        {deadline && <strong className="font-semibold">{deadline}. </strong>}
        {describeTiers(promotion.tiers)} through {promotion.endsLabel}.
      </span>
    </p>
  );
}

/** Where the cart stands against the sale's tiers. `compact` drops the card chrome on phones, where the cart drawer is short on room. */
export function PromotionProgress({
  quantity,
  compact = false,
  className,
}: {
  quantity: number;
  compact?: boolean;
  className?: string;
}) {
  const promotion = usePromotion();
  if (!promotion) return null;
  const top = promotion.tiers.at(-1)!.minQuantity;
  return (
    <div
      className={`${compact ? "sm:rounded-lg sm:border sm:p-3" : "rounded-lg border p-3"} border-black/10 dark:border-white/10 ${className ?? ""}`}
    >
      <Text
        className={`flex items-start gap-2 ${compact ? "text-xs sm:text-sm" : "text-sm"}`}
        aria-live="polite"
      >
        <FiTag aria-hidden className="mt-0.5 shrink-0" />
        <span>
          <strong className="font-semibold">{promotion.name}:</strong>{" "}
          {describeTierProgress(promotion.tiers, quantity)}
        </span>
      </Text>
      <div
        aria-hidden
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/10"
      >
        <div
          className="h-full rounded-full bg-indigo-400 transition-[width] motion-reduce:transition-none"
          style={{ width: `${Math.min(quantity / top, 1) * 100}%` }}
        />
      </div>
    </div>
  );
}

/** Shopify's own figure for the cart's order discounts, so the cart never promises a saving checkout won't honour. */
export function CartSavings({
  cart,
  className,
}: {
  cart: { discountAllocations?: { discountedAmount: Money }[] };
  className?: string;
}) {
  const savings = getCartSavings(cart);
  const promotion = usePromotion();
  if (!savings) return null;
  return (
    <div className={`flex justify-between ${className ?? ""}`}>
      <Text>{promotion ? `${promotion.name} savings` : "Discounts"}</Text>
      <strong className="text-emerald-700 dark:text-emerald-300">
        −{formatMoney(savings)}
      </strong>
    </div>
  );
}
