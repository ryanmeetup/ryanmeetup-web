import { toCardCatalog } from "@/lib/listing-card";
import { withListingRatings } from "@/lib/listing-ratings";
import { getProductMetaDescription } from "@/lib/metadata";
import { getProductHighlight } from "@/lib/product-activity";
import { getProductDesignerCredit } from "@/lib/product-designers";
import type { ProductListing } from "@/lib/types";
import { ProductCard, type ProductFeature } from "./product-card";

/**
 * One listing given room to breathe: the shelf's product card at full width, with the
 * item's story, who designed it, how it is selling, and how it is made. Takes the full
 * listing, since the story is read here before the card's copy is trimmed.
 */
export async function ListingFeature({
  listing,
  description,
  ...feature
}: Omit<ProductFeature, "designer" | "milestone"> & {
  listing: ProductListing;
}) {
  // Rating, earned label, and milestone are garnish; each falls back to nothing on its own.
  const [
    {
      products: [rated],
    },
    { highlight, milestone },
  ] = await Promise.all([
    withListingRatings({ products: [listing] }),
    getProductHighlight(listing),
  ]);
  const {
    products: [card],
  } = toCardCatalog({
    products: [highlight ? { ...rated, highlight } : rated],
  });
  return (
    <ProductCard
      product={card}
      feature={{
        ...feature,
        // The product's intro, not the fabric specs that follow it in Printful descriptions.
        description: description || getProductMetaDescription(listing),
        designer: getProductDesignerCredit(listing),
        milestone,
      }}
    />
  );
}
