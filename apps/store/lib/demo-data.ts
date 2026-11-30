import {
  catalogCollections,
  getCatalogCollectionSummary,
} from "./catalog-collections";
import type { CollectionSummary, Product } from "./types";

const image = (url: string, altText: string) => ({
  url,
  altText,
  width: 1200,
  height: 1500,
});

/**
 * A stable, numeric product ID for a demo handle, in a range real Shopify IDs
 * don't use (they are 13 digits today). Numeric, so custom reviews work on the
 * demo catalog the same way as on a live one.
 */
export function demoProductId(handle: string) {
  let hash = 0x811c9dc5;
  for (const character of handle)
    hash = Math.imul(hash ^ character.charCodeAt(0), 0x01000193) >>> 0;
  return `gid://shopify/Product/9${String(hash).padStart(10, "0")}`;
}

const makeProduct = (input: {
  handle: string;
  title: string;
  description: string;
  price: string;
  compareAtPrice?: string;
  createdAt: string;
  imageUrl: string;
  /** Further photos of the same color, such as the back. */
  moreImageUrls?: string[];
  color: string;
  type: string;
  /** Shopify category path, most specific first, as in ["T-Shirts", "Clothing Tops"]. */
  category?: string[];
  tags?: string[];
}): Product => {
  const productImage = image(input.imageUrl, input.title);
  const sizes =
    input.type === "Accessory" ? ["One size"] : ["S", "M", "L", "XL", "2XL"];
  return {
    id: demoProductId(input.handle),
    handle: input.handle,
    title: input.title,
    description: input.description,
    descriptionHtml: `<p>${input.description}</p>`,
    availableForSale: true,
    createdAt: input.createdAt,
    featuredImage: productImage,
    images: [
      productImage,
      ...(input.moreImageUrls ?? []).map((url, index) =>
        image(url, `${input.title}, photo ${index + 2}`),
      ),
    ],
    options: [
      { id: `${input.handle}-size`, name: "Size", values: sizes },
      { id: `${input.handle}-color`, name: "Color", values: [input.color] },
    ],
    priceRange: {
      minVariantPrice: { amount: input.price, currencyCode: "USD" },
    },
    productType: input.type,
    category: input.category
      ? {
          name: input.category[0],
          ancestors: input.category.slice(1).map((name) => ({ name })),
        }
      : null,
    tags: [
      input.type.toLowerCase(),
      input.color.toLowerCase(),
      ...(input.tags ?? []),
    ],
    variants: sizes.map((size, index) => ({
      id: `gid://shopify/ProductVariant/demo-${input.handle}-${index}`,
      title: `${size} / ${input.color}`,
      availableForSale: size !== "2XL" || input.handle !== "ryan-meetup-tee",
      image: productImage,
      price: { amount: input.price, currencyCode: "USD" },
      compareAtPrice: input.compareAtPrice
        ? { amount: input.compareAtPrice, currencyCode: "USD" }
        : null,
      selectedOptions: [
        { name: "Size", value: size },
        { name: "Color", value: input.color },
      ],
    })),
  };
};

export const demoProducts: Product[] = [
  makeProduct({
    handle: "ryan-meetup-tee",
    title: "Official Ryan Meetup Tee",
    description:
      "The uniform for meeting a suspiciously large number of people with your name.",
    price: "29.00",
    createdAt: "2026-06-01T00:00:00Z",
    imageUrl:
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1200&q=85",
    color: "Black",
    type: "Apparel",
    category: ["T-Shirts", "Clothing Tops", "Clothing"],
  }),
  makeProduct({
    handle: "hello-my-name-is-ryan-sweatshirt",
    title: "Hello, My Name Is Ryan Sweatshirt",
    description:
      "Warm, comfortable, and a decisive end to the introductions portion of the evening.",
    price: "54.00",
    createdAt: "2026-08-15T00:00:00Z",
    imageUrl:
      "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=1200&q=85",
    color: "Cream",
    type: "Apparel",
    category: ["Sweatshirts", "Clothing Tops", "Clothing"],
  }),
  makeProduct({
    handle: "ryan-society-cap",
    title: "Ryan Society Cap",
    description:
      "A low-profile cap for high-profile Ryans and their approved non-Ryan guests.",
    price: "26.00",
    createdAt: "2026-07-10T00:00:00Z",
    // Marked down so preview mode shows how a sale looks.
    compareAtPrice: "32.00",
    imageUrl:
      "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=1200&q=85",
    color: "Navy",
    type: "Accessory",
    category: ["Baseball Caps", "Hats", "Clothing Accessories"],
  }),
  makeProduct({
    handle: "certified-ryan-tote",
    title: "Certified Ryan Pack",
    description:
      "Carries snacks, name tags, and the burden of being named Ryan with equal ease.",
    price: "24.00",
    createdAt: "2026-05-20T00:00:00Z",
    imageUrl:
      "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1200&q=85",
    color: "Natural",
    type: "Accessory",
    category: ["Tote Bags", "Luggage & Bags"],
  }),
  makeProduct({
    handle: "ryan-name-tag-shirt",
    title: "Ryan Name Tag shirt",
    description: "The classic Ryan introduction, printed on a shirt.",
    price: "12.00",
    createdAt: "2026-10-01T00:00:00Z",
    imageUrl:
      "https://cdn.shopify.com/s/files/1/0718/7005/4511/files/unisex-classic-tee-white-front-6acd5a66edb8c.jpg?v=1791842937",
    moreImageUrls: [
      "https://cdn.shopify.com/s/files/1/0718/7005/4511/files/unisex-classic-tee-white-back-6aed00da13314.jpg?v=1793917155",
    ],
    color: "White",
    type: "Apparel",
    category: ["T-Shirts", "Clothing Tops", "Clothing"],
    tags: ["listing:Name Tag Shirt"],
  }),
  makeProduct({
    handle: "ryans-dad-name-tag-shirt",
    title: "Ryan's Dad Name Tag shirt",
    description: "A name tag shirt for Ryan’s dad.",
    price: "30.00",
    createdAt: "2026-09-12T00:00:00Z",
    imageUrl:
      "https://cdn.shopify.com/s/files/1/0718/7005/4511/files/unisex-classic-tee-white-front-6acd5bf343e98.jpg?v=1791843327",
    moreImageUrls: [
      "https://cdn.shopify.com/s/files/1/0718/7005/4511/files/unisex-classic-tee-natural-back-6acd5bf349141.jpg?v=1791843327",
    ],
    color: "Natural",
    type: "Apparel",
    category: ["T-Shirts", "Clothing Tops", "Clothing"],
    tags: ["listing:Name Tag Shirt"],
  }),
];

export const demoCollections: CollectionSummary[] = catalogCollections.map(
  getCatalogCollectionSummary,
);

const demoProductIds = new Set(demoProducts.map((product) => product.id));

/** Demo products exist only in this repository, so no review provider knows them. */
export function isDemoProductId(id: string) {
  return demoProductIds.has(id);
}
