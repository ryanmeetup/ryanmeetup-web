import { Button, SectionHeader } from "@ryanmeetup/ui";
import type { Metadata } from "next";
import { Suspense } from "react";
import { FiArrowRight } from "react-icons/fi";
import { JsonLd } from "@/components/json-ld";
import { ListingFeature } from "@/components/listing-feature";
import { HomeCollectionTiles } from "@/components/home-collection-tiles";
import { HomeHero } from "@/components/home-hero";
import { HomeReviews } from "@/components/home-reviews";
import { ProductGrid } from "@/components/product-grid";
import { ShippingExpectations } from "@/components/shipping-expectations";
import { SupportNote } from "@/components/support-note";
import { getHomeBandFacts } from "@/lib/home-band";
import { toCardCatalog } from "@/lib/listing-card";
import { withListingRatings } from "@/lib/listing-ratings";
import { withListingHighlights } from "@/lib/product-activity";
import {
  buildPageMetadata,
  DEFAULT_IMAGE,
  SITE_DESCRIPTION,
  SITE_NAME,
} from "@/lib/metadata";
import {
  getProductionTime,
  getShippingExpectations,
} from "@/lib/product-guidance";
import { getReviewBackend } from "@/lib/review-backend";
import { getShopReviewSummary } from "@/lib/review-feed";
import {
  favoritesPhoneLimit,
  getHomeCatalog,
  getPolicies,
  getShippingCountries,
} from "@/lib/shopify";
import { buildStoreSchema } from "@/lib/structured-data";

// Matches the review cache (`storeReviewsRevalidate`), so a moderation change in Tasks
// reaches the home page within a minute. Catalog reads keep their own five-minute cache.
export const revalidate = 60;

export const metadata = {
  ...buildPageMetadata({
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    canonical: "/",
    image: DEFAULT_IMAGE,
  }),
  // The store name alone, not "Ryan Meetup Store | Ryan Meetup Store".
  title: { absolute: SITE_NAME },
} satisfies Metadata;

export default async function HomePage() {
  const [
    { spotlight, favorites: shelf, newArrivals: arrivals, collections },
    shippingCountries,
    policies,
    shopRating,
  ] = await Promise.all([
    getHomeCatalog(),
    // The return policy and the shipping strip's country count are never a reason to fail the home page.
    getShippingCountries().catch((error: unknown) => {
      console.error(
        "Could not load shipping countries for the home page.",
        error,
      );
      return [];
    }),
    // Without the policy, the shipping strip says only what is always true: everything is made to order.
    getPolicies().catch((error: unknown) => {
      console.error(
        "Could not load policies for the home shipping strip.",
        error,
      );
      return [];
    }),
    // The phone band's rating; null (and left out) when it can't be read.
    getShopReviewSummary(getReviewBackend()),
  ]);
  const shipping = getShippingExpectations(policies, shippingCountries);
  const productionTime = getProductionTime(policies);
  // A lone best seller gets the feature card rather than one card beside an empty row.
  const [loneFavorite] = shelf.products.length === 1 ? shelf.products : [];
  // The spotlight would only repeat a lone best seller that is also its pick.
  const showSpotlight =
    spotlight && spotlight.listing.handle !== loneFavorite?.handle;
  const [favorites, newArrivals] = await Promise.all(
    [shelf, arrivals].map(async (section) =>
      toCardCatalog(
        await withListingHighlights(await withListingRatings(section)),
      ),
    ),
  );
  return (
    <main className="flex flex-col gap-8 pb-6 sm:gap-12 sm:pb-8 lg:pb-10">
      <JsonLd data={buildStoreSchema(shippingCountries)} />
      <HomeHero
        bandFacts={getHomeBandFacts(shopRating, policies, shippingCountries)}
      />

      {favorites.products.length > 0 && (
        <section
          data-analytics-placement="home_favorites"
          data-analytics-section="home_favorites"
          aria-labelledby="home-favorites"
          className="store-container"
        >
          <SectionHeader
            align="left"
            title={
              <span id="home-favorites">{favorites.collection.title}</span>
            }
            description={favorites.collection.description}
            // Phones show fewer cards than desktop, so they offer the full catalog sooner.
            actions={
              favorites.total >
                Math.min(favorites.products.length, favoritesPhoneLimit) && (
                <Button.Link
                  href="/collections/all"
                  size="md"
                  variant="secondary"
                  className="!w-full sm:!w-auto"
                  rightIcon={<FiArrowRight />}
                >
                  See everything
                </Button.Link>
              )
            }
          />
          {loneFavorite ? (
            <div className="mt-8">
              <ListingFeature
                listing={loneFavorite}
                heading="h3"
                productionTime={productionTime}
                action="Take a closer look"
              />
            </div>
          ) : (
            <ProductGrid
              products={favorites.products}
              eagerCount={0}
              evenRows
              phoneLimit={favoritesPhoneLimit}
              className="mt-8"
            />
          )}
        </section>
      )}

      {newArrivals.products.length > 0 && (
        <section
          data-analytics-placement="home_new_arrivals"
          data-analytics-section="home_new_arrivals"
          aria-labelledby="home-new-arrivals"
          className="store-container"
        >
          <SectionHeader
            align="left"
            title={
              <span id="home-new-arrivals">{newArrivals.collection.title}</span>
            }
            description={newArrivals.collection.description}
            actions={
              newArrivals.total >
                Math.min(newArrivals.products.length, favoritesPhoneLimit) && (
                <Button.Link
                  href="/collections/all?sort=newest"
                  size="md"
                  variant="secondary"
                  className="!w-full sm:!w-auto"
                  rightIcon={<FiArrowRight />}
                >
                  See all new
                </Button.Link>
              )
            }
          />
          <ProductGrid
            products={newArrivals.products}
            eagerCount={0}
            evenRows
            phoneLimit={favoritesPhoneLimit}
            className="mt-8"
          />
        </section>
      )}

      <section
        data-analytics-placement="home_support"
        data-analytics-section="home_support"
        aria-label="Support Ryan Meetup"
        className="store-container max-sm:hidden"
      >
        <SupportNote />
      </section>

      {showSpotlight && (
        <section
          data-analytics-placement="home_spotlight"
          data-analytics-section="home_spotlight"
          aria-label={spotlight.label}
          className="store-container"
        >
          <ListingFeature
            listing={spotlight.listing}
            label={spotlight.label}
            description={spotlight.description}
            productionTime={productionTime}
            action={spotlight.curated ? "Shop the drop" : "Take a closer look"}
          />
        </section>
      )}

      <section
        data-analytics-placement="home_shipping"
        data-analytics-section="home_shipping"
        aria-label="Shipping and production"
        className="store-container max-sm:hidden"
      >
        <ShippingExpectations items={shipping} />
      </section>

      {collections.length > 0 && (
        <section
          data-analytics-placement="home_collections"
          data-analytics-section="home_collections"
          id="collections"
          aria-labelledby="home-collections"
          className="store-container scroll-mt-24"
        >
          <SectionHeader
            align="left"
            title={<span id="home-collections">Shop by collection</span>}
            actions={
              <Button.Link
                href="/collections/all"
                size="md"
                variant="secondary"
                className="!w-full sm:!w-auto"
                rightIcon={<FiArrowRight />}
              >
                See everything
              </Button.Link>
            }
          />
          <HomeCollectionTiles tiles={collections} className="mt-8" />
        </section>
      )}
      <Suspense fallback={null}>
        <HomeReviews />
      </Suspense>
    </main>
  );
}
