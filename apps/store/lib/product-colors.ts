import type {
  Product,
  ProductDesign,
  ProductListing,
  StoreImage,
} from "./types";

export type ColorPreview = {
  value: string;
  slug: string;
  image: StoreImage;
  swatch: string | null;
};

type ProductColorOption = Omit<ColorPreview, "image"> & {
  image: StoreImage | null;
};

export type ListingColorPreview = ProductColorOption & { href: string };

// Shopify swatches win when they are set in Admin. These cover the Printful
// colors the catalog uses today when Shopify has no swatch configured.
const fallbackSwatches: Record<string, string> = {
  black: "#111111",
  // Printful prints Cardinal as #9e1510 on sweatshirts and #890c1e on tees.
  cardinal: "#9e1510",
  cream: "#f3ead8",
  "dark-chocolate": "#382d29",
  forest: "#223e25",
  "forest-green": "#273b33",
  gold: "#ffcc00",
  // Sampled from the All Over Print Christmas sweater's knit, a custom print.
  green: "#2e3f2c",
  leaf: "#5c9346",
  maroon: "#5b1a2a",
  "military-green": "#4b5132",
  natural: "#eee6d3",
  navy: "#1f2a44",
  red: "#c8102e",
  royal: "#2b48a4",
  sand: "#d6cdbb",
  sapphire: "#007ead",
  "steel-grey": "#6e7378",
  "team-red": "#ff2d41",
  "vintage-black": "#151515",
  white: "#ffffff",
};

export function isKnownColor(value: string) {
  return Object.hasOwn(fallbackSwatches, getColorSlug(value));
}

export function getKnownSwatch(value: string) {
  return isKnownColor(value) ? fallbackSwatches[getColorSlug(value)] : null;
}

export function getColorSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function getColorOption(product: Pick<Product, "options">) {
  return (
    product.options.find((option) => /^colou?r$/i.test(option.name.trim())) ??
    product.options.find((option) =>
      option.optionValues?.some((value) => value.swatch?.color),
    )
  );
}

function getProductColorOptions(
  product: Pick<Product, "options" | "variants">,
): ProductColorOption[] {
  const option = getColorOption(product);
  if (!option) return [];
  return option.values.flatMap((value) => {
    const variants = product.variants.filter(
      (variant) =>
        variant.image &&
        variant.selectedOptions.some(
          (selected) =>
            selected.name === option.name && selected.value === value,
        ),
    );
    const image =
      (variants.find((variant) => variant.availableForSale) ?? variants[0])
        ?.image ?? null;
    const slug = getColorSlug(value);
    const swatch =
      option.optionValues?.find((entry) => entry.name === value)?.swatch
        ?.color ??
      (Object.hasOwn(fallbackSwatches, slug) ? fallbackSwatches[slug] : null);
    return [{ value, slug, image, swatch }];
  });
}

// One preview per color that has its own photo, in the option's order.
export function getColorPreviews(
  product: Pick<Product, "options" | "variants">,
): ColorPreview[] {
  const previews = getProductColorOptions(product).filter(
    (option): option is ColorPreview => option.image !== null,
  );
  return hasDistinctPhotos(previews) ? previews : [];
}

export function getColorPreview(
  product: Pick<Product, "options" | "variants">,
  slug: string | null | undefined,
) {
  if (!slug) return undefined;
  const preview = getProductColorOptions(product).find(
    (preview) => preview.slug === getColorSlug(slug),
  );
  return preview?.image ? { ...preview, image: preview.image } : undefined;
}

export function getColorValue(
  product: Pick<Product, "options">,
  slug: string | null | undefined,
) {
  if (!slug) return undefined;
  return getColorOption(product)?.values.find(
    (value) => getColorSlug(value) === getColorSlug(slug),
  );
}

export function getVariantForColor(
  product: Pick<Product, "options" | "variants">,
  slug: string | null | undefined,
) {
  const option = getColorOption(product);
  const value = getColorValue(product, slug);
  if (!option || !value) return undefined;
  const variants = product.variants.filter((variant) =>
    variant.selectedOptions.some(
      (selected) => selected.name === option.name && selected.value === value,
    ),
  );
  return variants.find((variant) => variant.availableForSale) ?? variants[0];
}

export function getListingColorPreviews(
  product: ProductListing,
): ListingColorPreview[] {
  const sources = product.designs?.length
    ? product.designs
    : [{ product, label: product.title, value: undefined }];
  // When a listing splits its colors across products, the color alone picks the product.
  const byColor = Boolean(
    product.designs?.length && getListingColors(product.designs),
  );
  const previews = sources.flatMap((source) => {
    const href = `/products/${product.handle}`;
    const query =
      source.value && !byColor
        ? `design=${encodeURIComponent(source.value)}`
        : "";
    if (getColorOption(source.product)) {
      // Shopify's actual Color values take precedence over a style's title.
      return getProductColorOptions(source.product).map((preview) => ({
        ...preview,
        swatch: preview.swatch,
        href: `${href}?${query ? `${query}&` : ""}color=${encodeURIComponent(preview.slug)}`,
      }));
    }
    // Compatibility for older size-only products whose style names a color.
    const slug = getColorSlug(source.label);
    const swatch = Object.hasOwn(fallbackSwatches, slug)
      ? fallbackSwatches[slug]
      : undefined;
    const image =
      source.product.featuredImage ??
      source.product.images[0] ??
      source.product.variants.find((variant) => variant.image)?.image ??
      null;
    return source.value && swatch
      ? [
          {
            value: source.label,
            slug,
            image,
            swatch,
            href: `${href}?${query || `color=${encodeURIComponent(slug)}`}`,
          },
        ]
      : [];
  });
  // A card previews fabric colors, not every style printed on them: sixteen
  // name tag styles in the same six colors are six swatches, each opening on
  // the first style (the listing's lead) that offers it.
  const bySlug = new Map<string, ListingColorPreview>();
  for (const preview of previews)
    if (!bySlug.has(preview.slug)) bySlug.set(preview.slug, preview);
  const colors = [...bySlug.values()];
  // Choices come from catalog options, even when photos or swatches are missing.
  return colors.length < 2 ? [] : colors;
}

/**
 * How many styles a shopper chooses between on the product page, counted
 * apart from its colors. Zero for a single product or a listing chosen by
 * color alone, whose members are colors rather than styles.
 */
export function getListingStyleCount(product: Pick<ProductListing, "designs">) {
  const designs = product.designs ?? [];
  return designs.length > 1 && !getListingColors(designs) ? designs.length : 0;
}

function hasDistinctPhotos(previews: ColorPreview[]) {
  return new Set(previews.map((preview) => preview.image.url)).size > 1;
}

export function getImageColor(
  product: Pick<Product, "options" | "variants">,
  image: StoreImage,
): string | undefined {
  const option = getColorOption(product);
  if (!option) return undefined;
  const imageColors = new Map<string, Set<string>>();
  for (const variant of product.variants) {
    const color = variant.selectedOptions.find(
      (selected) => selected.name === option.name,
    )?.value;
    if (!variant.image || !color) continue;
    const colors = imageColors.get(variant.image.url) ?? new Set<string>();
    colors.add(color);
    imageColors.set(variant.image.url, colors);
  }
  const assignedColors = imageColors.get(image.url);
  if (assignedColors)
    return assignedColors.size === 1 ? [...assignedColors][0] : undefined;

  // Infer a companion photo only from naming patterns actually present in this
  // product's assigned images. No garment names, colors, or view names are fixed.
  const filename = getImageFilename(image);
  if (!filename) return undefined;
  const colors = new Set<string>();
  for (const variant of product.variants) {
    const color = variant.selectedOptions.find(
      (selected) => selected.name === option.name,
    )?.value;
    if (!variant.image || !color || !option.values.includes(color)) continue;
    if (imageColors.get(variant.image.url)?.size !== 1) continue;
    const anchor = getImageFilename(variant.image);
    const slug = getColorSlug(color);
    if (!anchor || !slug) continue;
    const token = new RegExp(`(?:^|-)${slug}(?=-|$)`, "g");
    for (const match of anchor.matchAll(token)) {
      const colorStart = match.index + (match[0].startsWith("-") ? 1 : 0);
      const prefix = anchor.slice(0, colorStart);
      if (
        filename === `${prefix}${slug}` ||
        filename.startsWith(`${prefix}${slug}-`)
      )
        colors.add(color);
    }
  }
  return colors.size === 1 ? [...colors][0] : undefined;
}

function getImageFilename(image: StoreImage) {
  try {
    const filename = decodeURIComponent(
      new URL(image.url).pathname.split("/").at(-1) ?? "",
    );
    return getColorSlug(filename.replace(/\.[^.]+$/, ""));
  } catch {
    return undefined;
  }
}

export type ListingColor = {
  color: string;
  slug: string;
  design: string;
  available: boolean;
};

// A listing whose members are each just colors of one garment — say, one
// product in Royal, Sapphire, and White beside one-offs in Black and Red —
// is chosen by color alone. A member qualifies when its title adds nothing to
// the listing name but a color: "Super Ryan Shirt" or "Super Ryan Shirt - Black".
// Its colors come from its Shopify Color option, or for an older size-only
// product, from that title color. Returns undefined when any member names a
// design ("Ryan’s Dad") or two members offer the same color, so the listing
// keeps its Style field.
/**
 * Which product prints a color is a printing detail, so a listing split across
 * products by color is addressed by color alone. Returns that listing's link for
 * a link naming one of its products (preferring a linked color that product
 * prints, then the listing default, then its first color), or undefined when
 * the listing isn't split by color and the design stays in the URL. `color` may
 * list candidates, such as a cart line's option values, to try in order.
 */
export function getColorListingHref(
  listing: Pick<ProductListing, "handle" | "designs" | "defaultColor">,
  design: string,
  color?: string | readonly string[],
) {
  const colors = listing.designs
    ? getListingColors(listing.designs)
    : undefined;
  if (!colors) return undefined;
  const own = colors.filter((entry) => entry.design === design);
  const wanted = [
    ...(typeof color === "string" ? [color] : (color ?? [])),
    listing.defaultColor,
  ].flatMap((value) => (value ? [getColorSlug(value)] : []));
  const slug = (
    wanted
      .map((value) => own.find((entry) => entry.slug === value))
      .find(Boolean) ?? own[0]
  )?.slug;
  return `/products/${listing.handle}${slug ? `?color=${encodeURIComponent(slug)}` : ""}`;
}

export function getListingColors(
  designs: ProductDesign[],
): ListingColor[] | undefined {
  const colors: ListingColor[] = [];
  for (const { label, value, product } of designs) {
    const option = getColorOption(product);
    // A design's label falls back to the full title when the title is just the listing name.
    const unlabelled = label === product.title;
    const labelColor = getColorSlug(label);
    // A title color such as "- Red" names the family; the Color option's shades
    // ("Cardinal", "Team Red") are what the shopper actually chooses between.
    const labelIsColor =
      Object.hasOwn(fallbackSwatches, labelColor) ||
      option?.values.some((color) => getColorSlug(color) === labelColor);
    if (option && (unlabelled || labelIsColor)) {
      for (const color of option.values) {
        const available = product.variants.some(
          (variant) =>
            variant.availableForSale &&
            variant.selectedOptions.some(
              (selected) =>
                selected.name === option.name && selected.value === color,
            ),
        );
        colors.push({
          color,
          slug: getColorSlug(color),
          design: value,
          available,
        });
      }
    } else if (Object.hasOwn(fallbackSwatches, getColorSlug(label))) {
      colors.push({
        color: label,
        slug: getColorSlug(label),
        design: value,
        available: product.availableForSale,
      });
    } else {
      return undefined;
    }
  }
  const unique = new Set(colors.map(({ slug }) => slug)).size === colors.length;
  return colors.length > 1 && unique ? colors : undefined;
}
