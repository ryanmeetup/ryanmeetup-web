"use client";

import Image from "next/image";
import { trackStoreEvent } from "@/lib/analytics";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { FiLayers, FiPackage, FiPenTool, FiTrendingUp } from "react-icons/fi";
import { Kicker, RatingStars, Text, Tooltip } from "@ryanmeetup/ui";
import { getListingSale } from "@/lib/money";
import {
  getListingColorPreviews,
  getListingStyleCount,
} from "@/lib/product-colors";
import { withProductOrigin } from "@/lib/product-origin";
import type { ListingRating, ProductListing } from "@/lib/types";
import { HighlightLabel } from "./highlight-chip";
import { MediaCard } from "./media-card";
import { PriceBadge } from "./price-badge";
import { QuickAdd } from "./quick-add";
import { SaleBadge } from "./sale-badge";

// A swatch button is h-8 w-8 beside a gap-1; the "+N" link takes about one slot.
const swatchSlot = 32;
const swatchGap = 4;
// Until the row is measured, show this many; the row never wraps, so extras clip rather than drop a line.
const initialSwatches = 5;

/** How many slots of a single swatch row fit in `width`. */
function countSlots(width: number) {
  return Math.max(
    1,
    Math.floor((width + swatchGap) / (swatchSlot + swatchGap)),
  );
}

/** Stars, average, and count on one line; spoken once as a sentence rather than piece by piece. */
function CardRating({ rating }: { rating: ListingRating }) {
  const average = rating.average.toFixed(1);
  return (
    <p className="flex items-center gap-1.5 text-xs font-semibold tabular-nums text-black/70 sm:text-sm dark:text-white/70">
      <span aria-hidden className="flex items-center gap-1.5">
        <RatingStars
          rating={Number(average)}
          className="text-sm sm:text-base"
        />
        {average}
        <span className="font-normal">({rating.count})</span>
      </span>
      <span className="sr-only">
        Rated {average} out of 5 from {rating.count} reviews
      </span>
    </p>
  );
}

/**
 * Keeps unreviewed cards the same height as rated ones. Narrow cards drop the empty
 * stars, which would push the text onto a second line.
 */
function CardNoReviews() {
  return (
    <p className="flex items-center gap-1.5 text-xs text-black/70 sm:text-sm dark:text-white/70">
      <span aria-hidden className="hidden sm:flex">
        <RatingStars rating={0} className="text-sm sm:text-base" />
      </span>
      No reviews yet
    </p>
  );
}

/** What a feature card says beyond the shelf card: why it is featured, and the item's own story. */
export type ProductFeature = {
  /**
   * Why this listing has the spot, such as "New arrival" or the spotlight collection's title.
   * Leave it out when a section heading above already says so.
   */
  label?: string;
  /** The title's level: `h2` when the card stands alone, `h3` under a section heading. */
  heading?: "h2" | "h3";
  /** The listing's intro or the spotlight collection's copy. */
  description?: string;
  designer?: string | null;
  /** A rounded sales figure, such as "50+ sold this month". */
  milestone?: string | null;
  /** The production window, such as "2–5 business days". */
  productionTime?: string | null;
  action: string;
};

/**
 * `from` is the collection the card is listed on, named in the product page's breadcrumb.
 * Pass `feature` to give one listing a page-wide row with the same photo, overlays,
 * label, rating, and swatches as its shelf card, plus its story and facts.
 */
export function ProductCard({
  product,
  eager = false,
  from,
  feature,
}: {
  product: ProductListing;
  eager?: boolean;
  from?: string;
  feature?: ProductFeature;
}) {
  const colors = getListingColorPreviews(product);
  const styleCount = getListingStyleCount(product);
  const swatchRow = useRef<HTMLDivElement>(null);
  const [slots, setSlots] = useState<number | null>(null);
  useEffect(() => {
    const row = swatchRow.current;
    if (!row) return;
    const observer = new ResizeObserver(([entry]) =>
      setSlots(countSlots(entry.contentRect.width)),
    );
    observer.observe(row);
    return () => observer.disconnect();
  }, []);
  const candidates = colors.filter(
    (preview) => preview.swatch && preview.image,
  );
  const capacity = slots ?? initialSwatches;
  // Keep one slot for "+N" whenever anything is left out of the row.
  const swatches = candidates.slice(
    0,
    colors.length > capacity ? capacity - 1 : capacity,
  );
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const color = colors.find((preview) => preview.href === selectedColor);
  const image = color?.image ?? product.featuredImage;
  const href =
    product.externalUrl ??
    withProductOrigin(color?.href ?? `/products/${product.handle}`, from);
  const hiddenColors = colors.length - swatches.length;
  const sale = getListingSale(product);
  const priceId = useId();
  // The new-arrival spot already says so; a "New" label beneath it would only repeat it.
  const highlight =
    feature && product.highlight === "new" ? undefined : product.highlight;
  const rating = product.rating ? (
    <CardRating rating={product.rating} />
  ) : product.unreviewed ? (
    <CardNoReviews />
  ) : null;

  // One row only; padding inside the clip keeps focus and pressed rings visible.
  // Styles are counted apart from colors, so "+N" only ever means more colors.
  // A feature card lists the style count with its facts, so only a shelf card counts it here.
  const countStyles = !feature && styleCount > 0;
  const swatchBlock = (colors.length > 0 || countStyles) && (
    <div className="flex items-center gap-2">
      {colors.length > 0 && (
        <div
          ref={swatchRow}
          role="group"
          aria-label={`${product.title} colors`}
          className="flex min-w-0 flex-1 flex-nowrap items-center gap-1 overflow-hidden p-0.5"
        >
          {swatches.map((preview) => {
            const pressed = preview.href === color?.href;
            return (
              <Tooltip
                key={preview.href}
                content={preview.value}
                placement="bottom"
              >
                <button
                  type="button"
                  aria-label={`Preview ${preview.value}`}
                  aria-pressed={pressed}
                  onClick={() => {
                    setSelectedColor(pressed ? null : preview.href);
                    trackStoreEvent("card_color_previewed", {
                      product: product.handle,
                      color: pressed ? "default" : preview.value,
                    });
                  }}
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-full transition hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/40 dark:hover:bg-white/10 dark:focus-visible:ring-white/40 ${pressed ? "ring-2 ring-black dark:ring-white" : ""}`}
                >
                  <span
                    aria-hidden
                    style={{ backgroundColor: preview.swatch ?? undefined }}
                    className="block h-5 w-5 rounded-full border border-black/20 dark:border-white/40"
                  />
                </button>
              </Tooltip>
            );
          })}
          {hiddenColors > 0 && (
            <Link
              href={withProductOrigin(`/products/${product.handle}`, from)}
              className="shrink-0 rounded-sm px-1 text-xs font-semibold text-black/70 hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/40 dark:text-white/70 dark:hover:text-white dark:focus-visible:ring-white/40"
            >
              +{hiddenColors}
              <span className="sr-only"> more colors</span>
            </Link>
          )}
          <span className="sr-only" aria-live="polite">
            {color ? `Showing ${color.value}` : ""}
          </span>
        </div>
      )}
      {countStyles && (
        <p className="ml-auto shrink-0 text-xs text-black/70 dark:text-white/70">
          {styleCount} styles
        </p>
      )}
    </div>
  );
  // Keyed by the preview, so choosing a swatch resets its picks.
  const quickAdd = product.availableForSale && !product.externalUrl && (
    <QuickAdd key={href} product={product} href={href} />
  );
  const facts = feature
    ? [
        feature.milestone && {
          key: "milestone",
          icon: FiTrendingUp,
          content: feature.milestone,
        },
        styleCount > 0 && {
          key: "styles",
          icon: FiLayers,
          content: `${styleCount} styles`,
        },
        feature.designer && {
          key: "designer",
          icon: FiPenTool,
          content: (
            <>
              Designed by{" "}
              <span className="font-semibold text-black dark:text-white">
                {feature.designer}
              </span>
            </>
          ),
        },
        !product.externalUrl && {
          key: "production",
          icon: FiPackage,
          content: feature.productionTime
            ? `Made to order in ${feature.productionTime}`
            : "Made to order",
        },
      ].filter((fact) => !!fact)
    : [];

  return (
    <MediaCard
      layout={feature ? "feature" : "grid"}
      action={feature?.action}
      heading={feature?.heading}
      href={href}
      linkProps={{
        "aria-describedby": priceId,
        ...{ "data-analytics-product": product.handle },
        ...(product.externalUrl && {
          target: "_blank",
          rel: "noopener noreferrer",
        }),
      }}
      media={
        image ? (
          <Image
            src={image.url}
            alt={
              color
                ? `${product.title} in ${color.value}`
                : image.altText || product.title
            }
            fill
            loading={eager ? "eager" : "lazy"}
            sizes={
              feature
                ? "(min-width: 1536px) 512px, (min-width: 1024px) 40vw, 100vw"
                : "(max-width: 1024px) 50vw, 33vw"
            }
            // Off-Shopify images are cutouts rather than framed mockups, so give them room.
            // A feature frame outgrows the square on desktop, so its mockup fills it rather than letterboxing.
            className={`${feature && !product.externalUrl ? "object-cover" : "object-contain"} ${product.externalUrl ? "p-5 sm:p-10" : ""}`}
          />
        ) : (
          <div className="grid h-full place-items-center font-cooper text-5xl text-black/15 dark:text-white/15">
            R
          </div>
        )
      }
      badges={
        product.availableForSale ? (
          <div
            className={
              feature
                ? "absolute left-3 top-3 sm:left-4 sm:top-4"
                : "absolute left-1 top-1 sm:left-2 sm:top-2"
            }
          >
            <SaleBadge
              markedDown={sale.onSale}
              promotable={!product.externalUrl}
              size={feature ? "lg" : undefined}
            />
          </div>
        ) : (
          <span className="absolute left-3 top-3 rounded-full bg-black px-3 py-1 text-2xs font-bold uppercase tracking-caps-tight text-white">
            Sold out
          </span>
        )
      }
      // The currency action is a sibling of the link, so switching never opens the product.
      mediaOverlay={
        <>
          <PriceBadge
            id={priceId}
            price={product.priceRange.minVariantPrice}
            compareAt={sale.compareAt}
            promotable={!product.externalUrl}
            from={product.priceVaries}
            size={feature ? "lg" : "sm"}
            // Phones hug the corner so the badge covers less of the design.
            className={
              feature
                ? "absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] sm:bottom-4 sm:left-4 sm:max-w-[calc(100%-2rem)]"
                : "absolute bottom-2 left-2 max-w-[calc(100%-1rem)] sm:bottom-3 sm:left-3 sm:max-w-[calc(100%-1.5rem)]"
            }
          />
          {/* A feature card's body sits beside the photo on desktop, so quick add rides the frame. */}
          {feature && quickAdd && (
            <div className="pointer-events-auto absolute right-3 top-3 sm:right-4 sm:top-4">
              {quickAdd}
            </div>
          )}
        </>
      }
      // The earned label reads above the title, leaving the photo to its sticker, quick add and price.
      // A feature card's kicker says why it has the spot; its earned label joins the rating instead.
      kicker={
        feature
          ? feature.label && <Kicker>{feature.label}</Kicker>
          : product.highlight && (
              <HighlightLabel highlight={product.highlight} />
            )
      }
      title={
        <>
          {product.title}
          {product.externalUrl && (
            <span className="sr-only"> (opens in a new tab)</span>
          )}
        </>
      }
      after={
        !feature && (
          <>
            {swatchBlock && (
              <div className="mx-2.5 -mt-2.5 mb-2.5 sm:mx-3.5 sm:-mt-3.5 sm:mb-3.5">
                {swatchBlock}
              </div>
            )}
            {quickAdd && (
              // A sibling of the card link, not inside it, so it stays its own control.
              <div className="absolute right-2 top-2 sm:right-3 sm:top-3">
                {quickAdd}
              </div>
            )}
          </>
        )
      }
    >
      {feature ? (
        <>
          {(highlight || rating) && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {highlight && <HighlightLabel highlight={highlight} />}
              {rating}
            </div>
          )}
          {feature.description && (
            <Text className="text-lg text-black/70 dark:text-white/70">
              {feature.description}
            </Text>
          )}
          {facts.length > 0 && (
            <ul className="space-y-2 text-sm text-black/70 dark:text-white/70">
              {facts.map(({ key, icon: Icon, content }) => (
                <li key={key} className="flex items-center gap-2">
                  <Icon aria-hidden className="shrink-0 text-nametag" />
                  <span>{content}</span>
                </li>
              ))}
            </ul>
          )}
          {swatchBlock && <div className="max-w-md">{swatchBlock}</div>}
        </>
      ) : (
        rating
      )}
    </MediaCard>
  );
}
