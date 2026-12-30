# Ryan Meetup Store

Headless Shopify storefront for `store.ryanmeetup.com`. Product and collection pages are rendered from the Shopify Storefront API, while checkout stays on Shopify. Product reviews are the store's own, stored in the shared Ryan Meetup backend (RMT).

## Local development

From the repository root:

```sh
npm install
npm run dev:store
```

Copy `.env.example` to `.env.local` and add the development-store credentials. Without Shopify credentials the store has no catalog: pages show their empty states, and the cart, checkout, and review submission are unavailable. It never invents products.

### Tests

```sh
npm run test:e2e --workspace=@ryanmeetup/store
```

Playwright starts its own dev server on `localhost:3102` (override with `PLAYWRIGHT_PORT`) and builds into `.next-e2e`, so it runs beside `npm run dev:store`. Every suite runs the real Shopify client against a fake Storefront API (`tests/fixtures/fake-shopify-server.mjs`) that sells a fixed catalog (`tests/fixtures/shopify-catalog.json`) and keeps real carts, so tests never touch the live Shopify store in `.env.local` and never depend on what it sells today. To test a server you started yourself, such as a production build or a custom-reviews preview, set `STORE_BASE_URL`. Use `localhost` rather than `127.0.0.1`: Next's dev server refuses its scripts on `127.0.0.1`, so pages never become interactive.

`npm run quote:shipping` (from `apps/store`) is a live check, not a test: it quotes shipping for each category's heaviest variant against the real Shopify store and fails if any enabled zone has no rate. See [shipping setup](docs/how-to/shipping-setup.md#live-quote-check).

`npm run audit:purchase-options` is another read-only live check: it compares every active Shopify variant with what the product pages let a shopper pick, and fails on any product missing from the Headless channel or any variant no dropdown reaches. It also needs `SHOPIFY_ADMIN_CLIENT_ID` and `SHOPIFY_ADMIN_CLIENT_SECRET` in `.env.local`.

## Store support

The `/contact` form uses `@ryanmeetup/contact` and the main Ryan Meetup site's
EmailJS service and template. Set `NEXT_PUBLIC_EMAIL_SERVICE_ID`,
`NEXT_PUBLIC_EMAIL_TEMPLATE_ID`, and `NEXT_PUBLIC_EMAIL_USER_ID` in `.env.local`
and in the Vercel **store** project's Production, Preview, and Development
environments. `NEXT_PUBLIC_EMAIL_USER_ID` is EmailJS's public key.

The shared template must use `{{routeTo}}` in its **To Email** field and
`{{ccTo}}` in its **Cc** field. The store sends to `cassidy@ryanmeetup.com` and
copies `ryan@ryanmeetup.com` (both set in `lib/support.ts`), with the topic, order reference, and preferred resolution
included in the message. After changing these build-time settings, deploy a
fresh build from `main`. Verify with a clearly labeled test from `/contact`
and confirm it reaches both inboxes; the success message confirms only
that EmailJS accepted the request.

## Shopify setup

- Create public Storefront API access for products, collections, and carts.
- After payment, shoppers stay on Shopify's own Thank-you page; Shopify has no setting to send them elsewhere. Its **Continue shopping** button reaches the store home page through the theme redirect, and the store drops a checked-out cart on the next page load.
- Install/connect Printful in Shopify and map every Shopify variant to the matching Printful SKU.
- Markets: **United States** plus an **International** market of 27 countries, which checks out in each buyer's local currency (Norway in USD). The storefront's currency picker shows approximate conversions only; the cart stays in USD. Keep shipping zones and the shipping policy's country list in step with Markets; see [shipping setup](docs/how-to/shipping-setup.md).
- Sales tax is collected only where the store is registered (New York, once its certificate arrives); see [sales tax](docs/how-to/sales-tax.md).
- To cancel an order, start in Printful, then refund in Shopify; see [cancellation guide](docs/how-to/cancelling-orders.md).
- Brand checkout and customer accounts, redirect the Online Store theme here, and point the notification emails at the store; see [Shopify-hosted pages guide](docs/how-to/shopify-hosted-pages.md).
- Keep customer accounts on (Settings → Customer accounts). The **Your orders** links use the Storefront API's `customerAccountUrl`, which is null for this headless shop, so they fall back to `https://shopify.com/<shop id>/account`.
- Write the store policies in Settings → Policies. Each one that has text gets a page at `/policies/<handle>`, a footer link, and a sitemap entry; a blank one gets nothing. Without Shopify credentials there are no policy pages.
- Keep the catalog webhooks in Settings → Notifications → Webhooks pointed at `https://store.ryanmeetup.com/api/webhooks/shopify`, with their signing secret in `SHOPIFY_WEBHOOK_SECRET`; see [product listing guide](docs/how-to/adding-products.md#how-the-store-reads-shopify). Five-minute ISR freshness remains a fallback.

## Documentation

Start with the [documentation index](docs/README.md):

- [How-to guides](docs/README.md#how-to-guides) cover catalog work, cancellations,
  shipping, Shopify-hosted pages and review operations.
- [Technical references](docs/README.md#technical-references) describe the
  current review architecture, database, authentication, verification, media
  and moderation contracts.
- [Roadmap and feature planning](docs/planning/roadmap.md) tracks unfinished
  implementation, Admin setup, live verification and optional features.

The store replaces the Etsy shop, which is closing; Etsy reviews were imported
as "Verified Etsy purchase". Keep procedures and current behavior in the guides/reference, and
update the roadmap when work is completed or reprioritized.

## Storefront listings

For the Shopify-side steps when listing a new product, without the code
details, see [product listing guide](docs/how-to/adding-products.md).

The storefront can present several separate Shopify products as one **listing**:
one card and one product page with a **Style** selector for choosing a member.
Each product keeps its own variants, prices, images, description, reviews, and
Printful sync. Use a listing when customers think of the products as versions of
the same item: name tag designs, or the same print on two hoodie colors.

Listings are defined entirely by Shopify tags; no code change or deployment is
needed to create one. Shopify and Printful continue to manage the individual
products. The storefront reads Shopify's catalog and sends the selected product's
original variant ID to Shopify's cart and checkout.

### Listings, collections, types, tags, and titles

| Concept            | What it controls                                                                                                                                                 | Example                                                                     |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `listing:` tag     | Products sharing it become one listing, titled by the text after `listing:`.                                                                                     | `listing:Name Tag Shirt` → `/products/name-tag-shirt`                       |
| Product Type       | Which type page lists the product: `Apparel` appears on `/apparel`, `Accessory` on `/accessories`, and every product on `/collections/all`.                      | Every name tag shirt is `Apparel`.                                          |
| Shopify collection | A manual collection of products, chosen in Shopify. Each one published to the storefront channel gets a home page section and a page at `/collections/<handle>`. | I Heart RY, Name Tag                                                        |
| Product title      | The member's Style label: the title with the listing name removed.                                                                                               | `Ryan's Dad Name Tag shirt` in `listing:Name Tag Shirt` reads `Ryan’s Dad`. |
| Product handle     | The member's URL identifier, normally also used in the `design` query parameter.                                                                                 | `ryans-dad-name-tag-shirt`                                                  |

**The tag controls inclusion; the title controls the label.** Putting "Name Tag"
in a product title alone does not add it to a listing, and neither does its Type.
The storefront uses `listing:` for grouping and `designer:` for public credits;
other tags have no special storefront behavior in this code.

Shopify copies a heart emoji from a title into the handle it generates, so
"I ❤️ RY" gets the handle `i-❤️-ry`. The storefront spells ❤️ and ♥ as `heart` in
every URL it builds — `/collections/i-heart-ry` — and redirects the emoji form
there. Titles keep the emoji. See [lib/handles.ts](lib/handles.ts).
Search metadata comes from product titles, descriptions, and images.

A collection can contain many listings and standalone products. A collection page
loads every product in the collection, replaces a listing's members with one
listing card, and loads the listing's other published members too, so the page
has no "Next page". A listing does not create a Shopify collection or add
products to one.

### Home page

The hero is a full-bleed wall of community photos with the brand name tag and
“Merch with your name on it.” set large over a dark fade, on phones too (where the
fifth tile runs across the bottom so photos still show above the copy). Each tile crossfades through its own photos, one
tile at a time; add a photo to `WALL` in `components/HomeHero.tsx`, in the tile whose
shape suits it (the tall second tile takes portraits). The wall pauses while a mouse points
at it or focus is inside it (a tap never pauses it), and stays on each tile's first photo under reduced motion.
“Shop all merch” opens Shop All, and “Browse collections” jumps to the collection
tiles. On phones, a red marquee band under the hero stands in for the support card and
shipping strip: how orders help, the shop rating, production time, and where the store
ships. A regular sale's name, best discount, and last day lead it while the sale runs.

A sale with `takeover: true` in [lib/promotion.ts](lib/promotion.ts) replaces that
hero while it runs: its name set huge (with any `accent`, like the “RY” in Black
RYDay, in name-tag red), each tier as a price tag, a countdown to `endsAt`, and
“Shop the sale”, beside three cycling photo tiles on wider screens. The phone marquee
leaves the sale out, since the takeover already says everything. The takeover appears
and leaves on the sale's own start and end times; smaller sales leave `takeover` off
and keep the regular hero. Below the hero:

1. **Best Sellers** shows up to six listings (four on phones) from Shopify's built-in home page
   collection (`frontpage`), in its curated order. An empty or unpublished
   collection falls back to Shopify's actual best-selling order. A pick stays
   in this row even when it is also featured in the spotlight. Products come
   straight after the hero, before anything else asks for attention.
2. **New arrivals** follows directly: up to six in-stock listings, newest
   first, leaving out any the Best Sellers row already shows. It is hidden when
   nothing is left, and **See all new** opens Shop All sorted by Newest.
3. The support card follows the product shelves: merch is how the meetup is funded.
   Phones leave it out; the marquee band says it in one phrase.
4. The spotlight shows the first listing in the `spotlight` collection, or the
   newest in-stock listing when no spotlight has been curated.
5. A shipping strip between the spotlight and the collection tiles says what happens after checkout: made to order,
   with the business-day range from the shipping policy's **Production time**
   section (and a holiday note while that section mentions holidays), the
   number of countries and regions checkout offers, and tracking by email when
   the policy has a **Tracking** section. Missing facts are left out, never
   guessed; it always links to the full shipping policy. Phones leave the strip out.
6. Collection tiles lead to every published theme collection. Each uses the
   collection image or its leading listing's photo.
7. **Recent reviews** closes the page with the latest customer reviews and a link to
   all of them. It is hidden when there are none.

The support card and the shipping strip are the page's two info blocks; each sits
between product sections, never stacked together, so the page alternates shopping
with reading.

`frontpage` and `spotlight` have no browsing tile or menu entry.

### Catalog pages and ordering

`/collections/all`, `/apparel`, and `/accessories` are
defined in [lib/catalog-collections.ts](lib/catalog-collections.ts). Apparel and
Accessories are departments, so they live at the top level rather than under
`/collections`, which is reserved for themes and Shop All; build any
collection link with `getCollectionPath`. Apparel and Accessories
search by Shopify Product type (`Apparel` or `Accessory`); Shop All has no type
filter. RY-Ds links directly to `https://ryanmeetup.com/cards` and has no store
collection page. These catalog handles
shadow same-handle Shopify collections.

The default **Recommended** order puts matching hand-picked Best Sellers first,
then uses Shopify's best-selling order. Newest and price sorts override
recommendations. All matching products load before grouping, so each listing
gets one card.

Shopify collections are themes (I ❤️ RY, Not A Cult, …), never kinds of product.
Apparel and Accessories split into garment groupings instead, built from each
product's Shopify standard **Category** in
[lib/garments.ts](lib/garments.ts): Apparel runs T-Shirts, Hoodies &
Sweatshirts, Hats, then Kids; Accessories runs RY-Ds, Pins, Bags, Mugs, Home
Goods, then Flags. Each grouping has its own page (`/apparel/hats`) and a
collapsible section on its department page anchored by its handle
(`/apparel#hats`); sorts apply within it. RY-Ds is placed by listing handle,
since the membership card has no Shopify category, and links to
`https://ryanmeetup.com/cards` instead of a page of its own. The retired
`/collections/ryd` and `/accessories/ryd` URLs permanently redirect there. Uncategorized listings fall under **More Ryan Goods**.
`next.config.ts` redirects the retired garment collections to their garment page
and the old `/collections/apparel` and `/collections/accessories` URLs to the
top level.

Collections are ordered by their best-selling product everywhere they are listed:
the Collections dropdown, the home page tiles, and the Shop All sections.

Shop All retains its theme collection sections, with up to four **Popular
Picks** above them in the default order. Each pick still appears in its own section
too. **More Ryan Goods** holds products in no theme collection. Type and size
filters also update the popular picks. Other sort choices apply within sections.

The **Apparel** and **Accessories** dropdowns list their page's garment groupings
from [lib/garments.ts](lib/garments.ts), each with its own page such as
`/apparel/hats`, then **Shop All** for the whole type page. Give a new grouping
an icon in `garmentIcons` in [lib/navigation.ts](lib/navigation.ts). The
**Collections** dropdown starts with **RY-Ds**, linking directly to
`https://ryanmeetup.com/cards`, followed by published Shopify
theme collections and **Shop All**. New Shopify collections appear within five minutes. Give each one
an icon in `collectionIcons` in [lib/navigation.ts](lib/navigation.ts); otherwise
it uses stacked boxes.

### Example: name tag shirts

Products tagged `listing:Name Tag Shirt` share the listing `Name Tag Shirt` at
`/products/name-tag-shirt`. Separate products such as `Ryan Name Tag shirt` and
`Ryan's Dad Name Tag shirt` join it when tagged and published to the
storefront's sales channel.

```mermaid
flowchart TD
  listing["Shared page: Name Tag Shirt"] --> ryan["Shopify product: Ryan"]
  listing --> dad["Shopify product: Ryan's Dad"]
  ryan --> ryanVariant["Ryan product's color and size variants"]
  dad --> dadVariant["Dad product's color and size variants"]
  ryanVariant --> cart["Original variant ID goes to Shopify cart and checkout"]
  dadVariant --> cart
  cart --> printful["Existing Printful sync determines what to print"]
```

Selecting `Ryan’s Dad`, then a color and size, identifies a variant of the Dad
product. Each member can offer different options and prices. Adding it to the
cart sends that variant's original Shopify ID and the requested quantity. The
cart and checkout use the underlying product's title and options. Printful uses
the existing sync for that variant, subject to the store's order-processing
settings. Adding a listing tag does not create or repair a Printful sync.

### Create a listing or add a product to one

This is a Shopify catalog task:

1. Create and sync the separate product through Printful and Shopify as usual.
   Ensure every variant offered for sale has the correct fulfillment mapping.
2. Title it so that removing the listing name leaves the member's label:
   `I Heart RY Hoodie - White` in `listing:I Heart RY Hoodie` reads `White`, and
   `Ryan's Dad Name Tag shirt` in `listing:Name Tag Shirt` reads `Ryan’s Dad`.
   Matching ignores capitalization, spaces, hyphens, and apostrophes. A title
   that does not contain the listing name is shown whole.
3. In Shopify **Products → the product → Product organization → Tags**, add
   `listing:` followed by the listing name, such as **`listing:I Heart RY
Hoodie`**. Give a product only one `listing:` tag.
4. Set its Type to `Apparel` or `Accessory` so it appears on the matching type
   page, and add it to its Shopify collection.
5. Make the product active and publish it to the storefront's sales channel.
   The current channel is **Ryan Meetup Store Headless**.
6. Allow the catalog cache to refresh, then open the shared page and check the
   new member's label, photos, options, price, availability, and cart item.

The listing's URL is the listing name in lowercase with hyphens:
`listing:I Heart RY Hoodie` becomes `/products/i-heart-ry-hoodie`. Members may
vary the tag's capitalization or spacing and still share one listing; the first
member's spelling becomes the title. Members are ordered alphabetically by label,
after any default set in [lib/product-groups.ts](lib/product-groups.ts), and the first one is selected when the page opens. The listing card and page
description come from that first member. Renaming a listing changes its URL, so
existing links to the old name stop working.

Catalog requests use a five-minute revalidation interval, so changes normally
appear around the next refresh; the cache is not an immediate publishing signal.

Removing the listing tag restores a standalone product after refresh.
Unpublishing the product removes it from storefront discovery. A sold-out product
can remain published and visible as a sold-out member. If no published members
remain, the listing page returns 404.

Keep member Types consistent: the listing card inherits its Type and featured
image from the first member, while its minimum price and availability reflect
the whole listing. For unrelated products that customers should browse
individually, use a collection and keep their standalone pages.

### Photos, prices, reviews, and links

- A listing chosen by **Style** (Name Tag Shirt's sixteen relationships) shows
  only the selected style's product and variant images; changing the style
  swaps them. A listing chosen by color alone combines every member's images,
  since each member is a color choice. Duplicate image URLs are removed within
  each member. Selecting a photo selects its member and, when assigned to a
  variant, updates the variant selection.
  A member's native **Color** options take precedence over its style label:
  a style named “Blue” can contain Royal, Sapphire, and White. Cards show each
  distinct fabric color once, opening on the first style that offers it, and
  link with both `design` and `color` when needed. A style-chosen listing's card
  states its style count separately (“16 styles”), so the **+N** link only ever
  counts colors. Gallery frames split multicolor members by their actual
  color, named by color alone when one style is shown. Variant photo assignments identify colors first; Printful's named
  companion mockups are matched against the naming patterns of that product's
  assigned variant photos, including alternate views. Unmatched and ambiguous
  photos stay in the general gallery rather than selecting a guessed color.
  Selecting a color or its photo updates the readable `color` query parameter,
  so reloading preserves the selected color.
  This logic applies to every listing and member; it contains no product-handle
  checks. New shades use Shopify's swatch metadata, including swatch-bearing
  options with a custom name. The fallback palette only supports older catalog
  data. A missing swatch or preview photo counts toward the card's **more colors**
  link instead of disappearing or producing a letter chip. Shared photos never
  override an explicitly requested color's variant.
  Floating previous/next buttons and Left/Right arrow keys cycle through the
  gallery and wrap at either end. Keyboard shortcuts apply while the gallery is
  visible and the page or gallery has focus; other controls keep their behavior.
  Thumbnails stay in a single horizontally scrolling row, with the selected
  photo kept in view. Each design's photos have a labelled border and photo
  count. Photos scroll inside each fixed frame, keeping its label and all four
  borders visible. On desktop,
  the gallery stays below the header while the
  product options and details scroll, and its image scales to fit shorter screens.
- The description's opening paragraph stays above the purchase options.
  Additional materials, sizing, disclaimers, and other supplied information
  remain available in **Product details** below the cart buttons. Shopify rich
  text and size tables are preserved; unfamiliar long HTML stays together in
  the disclosure rather than being split through its formatting.
- Products with multiple sizes start at **Choose a size**; adding stays disabled
  until the shopper chooses one. Photos never supply or replace that choice.
  A **Size guide** button beside the size control opens the selected product's
  Shopify-authored size tables, when supplied. One-size products need no choice.
- Production time, shipping destinations, and the final-sale notice appear, in that
  order, below Add to cart. Production guidance comes
  from the **Production time** section of Shopify's shipping policy, with a link
  to the full policy; missing guidance never creates a numeric delivery promise.
  The next line counts the countries and regions checkout ships to (from
  Shopify Markets); it is left out when Markets can't be read.
- Product reviews initially show four cards and the full rating total. **See all
  reviews** opens the existing paginated list; filters and direct review links
  also open that full view.
- The selected member supplies its description, options, variant price,
  availability, and displayed reviews. Family cards show the minimum variant
  price and use **From** when prices differ. The family is available when any
  member is available; unavailable selections cannot be added to the cart.
- Member product URLs redirect to the shared page with `?design=...` selecting
  that member. Cart links reopen the matching design. This parameter identifies
  the member product; color and size are selected separately on the page.
- A listing split across products by color (each member prints different
  colors and shoppers pick only a color) never shows `?design=`. Its URL names
  just `?color=...`, which picks the member. Review cards, cart lines, and
  member URLs link straight to that color (a cart line to its own color), and
  older `?design=` links redirect to it.
- Listing metadata uses one canonical shared URL, and the sitemap lists the
  listing once. Catalog discovery follows Shopify pagination to find every published
  member; product detail requests also load every image and variant.
- Existing compatibility mappings keep `?design=ryan` and the listing's former
  `/products/nametag-shirt` URL working; `?design=ryans-mom` names the Mom
  shirt. These mappings, Ryan as the default name tag design, and royal as the
  Super Ryan Shirt's default color are the only listing details kept in
  [lib/product-groups.ts](lib/product-groups.ts).

### Troubleshooting

| Symptom                                    | Check                                                                                                                                                                                     |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Product remains standalone                 | The product has a `listing:` tag with a name after the colon. A similar title or Type does not establish membership.                                                                      |
| Product is missing from a listing          | Active status, publication to the correct storefront channel, a `listing:` name that matches the others apart from capitalization and spacing, and cache refresh.                         |
| Listing is missing from a collection       | On a type page, at least one member has that exact Type. On a Shopify collection, at least one member belongs to it. Listing membership alone does not add a listing to every collection. |
| Style label is unexpected                  | The product title should contain the listing name; the label is whatever remains. Identical remainders produce identical labels.                                                          |
| Type filter or card category is unexpected | Member Types should match; the listing inherits its Type from the first member.                                                                                                           |
| Cart item or fulfillment is wrong          | Confirm the selected underlying product and variant, then its Shopify/Printful sync. The listing tag only controls presentation.                                                          |
| Store shows no products                    | Shopify credentials are missing or wrong; the store shows empty states rather than sample products. Tests use their own fixture shop and never reflect what is published in Shopify.      |

## Reviews

Product reviews are the store's own, stored in the shared Ryan Meetup backend
(RMT). A buyer signs in with their Shopify customer account to write one; it
shows a **Verified** badge when it matches one of their orders (imported Etsy
reviews get one too; the badge's info tooltip says which), and every review
waits for approval in Tasks. **Customer Reviews** (`/reviews`) lists
every published review across the shop, newest first, and **My reviews**
(`/reviews/mine`) lets a buyer edit or withdraw theirs.

Judge.me was retired on November 20, 2026: its code, the `REVIEWS_PROVIDER`
switch, and the localhost **Review mode** control were removed, and its
reviews were not kept. Remaining external app/settings cleanup is tracked in
[the roadmap](docs/planning/roadmap.md#14-store-reviews); recovery stays within
[the custom system](docs/how-to/review-operations.md#recovery-within-the-custom-system).

Without Shopify buyer sign-in configured, **Write a
review** stays disabled with a visible explanation. Locally, sign-in goes
through the HTTPS tunnel set in `SHOPIFY_CUSTOMER_ACCOUNT_REDIRECT_URI`; the
[Shopify sign-in setup](docs/reference/review-authentication.md) lists the Customer Account
client settings. See the [reviews overview](docs/reference/reviews.md) for the full
scope and remaining work.
