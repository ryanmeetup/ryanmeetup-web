// A synthetic Shopify Storefront API for the store's Playwright suites. The
// app runs its real Shopify client against it (see shopify-preload.mjs), so
// tests exercise the GraphQL queries and response mapping that production
// uses, with a fixed catalog instead of whatever the live shop sells today.
// Each operation the client sends is named, and is answered by name below.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";

const port = Number(process.env.FAKE_SHOPIFY_PORT ?? 54380);
const origin = `http://127.0.0.1:${port}`;
const catalog = JSON.parse(
  readFileSync(new URL("./shopify-catalog.json", import.meta.url), "utf8"),
);

/** Shopify connections as the client reads them: one complete page. */
const connection = (nodes) => ({
  edges: nodes.map((node) => ({ node })),
  pageInfo: { endCursor: null, hasNextPage: false },
});

/** A catalog product as the Storefront API returns it. */
const productNode = ({ images, variants, ...product }) => ({
  ...product,
  images: connection(images),
  variants: connection(variants),
});

const products = catalog.products;
const collections = catalog.collections;
const byHandle = (handle) => products.find((p) => p.handle === handle);
const byId = (id) => products.find((p) => p.id === id);
const variantById = (id) => {
  for (const product of products) {
    const variant = product.variants.find((v) => v.id === id);
    if (variant) return { product, variant };
  }
  return null;
};

/** Shopify's `product_type:"Apparel"` search, the only filter the client sends. */
function search(query) {
  const type = /product_type:"([^"]+)"/.exec(query ?? "")?.[1];
  return type ? products.filter((p) => p.productType === type) : products;
}

const byTitle = (a, b) => a.title.localeCompare(b.title);

let carts, sequence, options;
function reset(next = {}) {
  carts = new Map();
  sequence = 0;
  options = next;
}
reset();

const money = (cents) => ({
  amount: (cents / 100).toFixed(2),
  currencyCode: "USD",
});
const cents = (amount) => Math.round(Number(amount) * 100);

function cartPayload(cart) {
  const lines = cart.lines.map(({ id, quantity, merchandiseId }) => {
    const { product, variant } = variantById(merchandiseId);
    return {
      id,
      quantity,
      merchandise: {
        ...variant,
        product: {
          id: product.id,
          handle: product.handle,
          title: product.title,
          tags: product.tags,
        },
      },
    };
  });
  const subtotal = lines.reduce(
    (sum, line) => sum + cents(line.merchandise.price.amount) * line.quantity,
    0,
  );
  return {
    id: cart.id,
    checkoutUrl: `${origin}/checkout/${encodeURIComponent(cart.id)}`,
    note: cart.note,
    totalQuantity: lines.reduce((sum, line) => sum + line.quantity, 0),
    cost: { subtotalAmount: money(subtotal), totalAmount: money(subtotal) },
    discountAllocations: [],
    lines: connection(lines),
  };
}

/** A cart mutation's payload, refusing variants the catalog doesn't sell. */
function changeCart(cart, change) {
  if (!cart)
    return { cart: null, userErrors: [{ message: "Cart not found." }] };
  const unknown = change.lines?.find(
    (line) => !variantById(line.merchandiseId),
  );
  if (unknown)
    return { cart: null, userErrors: [{ message: "Variant not found." }] };
  change.apply(cart);
  cart.lines = cart.lines.filter((line) => line.quantity > 0);
  return { cart: cartPayload(cart), userErrors: [] };
}

function addLines(cart, lines) {
  for (const { merchandiseId, quantity } of lines) {
    const existing = cart.lines.find((l) => l.merchandiseId === merchandiseId);
    if (existing) existing.quantity += quantity;
    else
      cart.lines.push({
        id: `gid://shopify/CartLine/${++sequence}`,
        merchandiseId,
        quantity,
      });
  }
}

// The fixture shop's own policies. The shipping policy carries the sections the
// storefront reads: production time and tracking.
const defaultPolicies = {
  shippingPolicy: {
    handle: "shipping-policy",
    title: "Shipping policy",
    body: "<h2>Production time</h2><p>Each fixture item takes 2-7 business days to make.</p><h2>Tracking</h2><p>Tracking arrives by email once an order ships.</p>",
  },
};

const policyFields = [
  "refundPolicy",
  "shippingPolicy",
  "privacyPolicy",
  "termsOfService",
  "termsOfSale",
  "legalNotice",
  "contactInformation",
];

const operations = {
  CatalogProductSummaries: () => ({
    products: connection(
      [...products].sort(byTitle).map(({ handle, title, tags, updatedAt }) => ({
        handle,
        title,
        tags,
        updatedAt,
      })),
    ),
  }),
  CatalogCollectionProducts: ({ query }) => ({
    products: connection(search(query).map(productNode)),
  }),
  BestSellingHandles: () => ({
    products: connection(products.map(({ handle }) => ({ handle }))),
  }),
  // Best Sellers (frontpage), the home spotlight, and two browsing collections.
  CollectionMemberships: () => ({
    collections: connection(
      [...collections]
        .sort(byTitle)
        .map(({ productHandles, ...collection }) => ({
          ...collection,
          products: connection(productHandles.map((handle) => ({ handle }))),
        })),
    ),
  }),
  CollectionHandles: () => ({
    collections: connection(collections.map(({ handle }) => ({ handle }))),
  }),
  Collection: ({ handle }) => {
    const found = collections.find(
      (collection) => collection.handle === handle,
    );
    if (!found) return { collection: null };
    const { productHandles, ...collection } = found;
    return {
      collection: {
        ...collection,
        products: connection(productHandles.map(byHandle).map(productNode)),
      },
    };
  },
  RelatedProducts: ({ handle }) => ({
    productRecommendations: (options.recommendations?.[handle] ?? []).map(
      (related) => ({ handle: related }),
    ),
  }),
  ProductCards: ({ ids }) => ({
    nodes: ids.map((id) => {
      const product = byId(id);
      return product
        ? {
            id: product.id,
            handle: product.handle,
            title: product.title,
            tags: product.tags,
            featuredImage: product.featuredImage,
            options: product.options.map(({ name }) => ({ name })),
          }
        : null;
    }),
  }),
  ProductTitle: ({ id }) => {
    const product = byId(id);
    return { product: product ? { title: product.title } : null };
  },
  Product: ({ handle }) => {
    const product = byHandle(handle);
    return { product: product ? productNode(product) : null };
  },
  // Answers a client that thinks a product has more images or variants than
  // one page held; the fixture never paginates, so this stays empty.
  ProductConnection: () => ({ product: { items: connection([]) } }),
  Policies: () => ({
    shop: Object.fromEntries(
      policyFields.map((field) => [
        field,
        (options.policies ?? defaultPolicies)[field] ?? null,
      ]),
    ),
  }),
  ShippingCountries: () => ({
    localization: {
      availableCountries: (options.countries ?? ["US", "CA"]).map(
        (isoCode) => ({ isoCode }),
      ),
    },
  }),
  CustomerAccount: () => ({
    shop: { id: "gid://shopify/Shop/123456", customerAccountUrl: null },
  }),
  Cart: ({ cartId }) => {
    const cart = carts.get(cartId);
    return { cart: cart ? cartPayload(cart) : null };
  },
  CartCreate: ({ input }) => {
    const cart = {
      id: `gid://shopify/Cart/fixture-${++sequence}`,
      note: "",
      lines: [],
    };
    const payload = changeCart(cart, {
      lines: input.lines,
      apply: (c) => addLines(c, input.lines),
    });
    if (payload.cart) carts.set(cart.id, cart);
    return { cartCreate: payload };
  },
  CartLinesAdd: ({ cartId, lines }) => ({
    cartLinesAdd: changeCart(carts.get(cartId), {
      lines,
      apply: (c) => addLines(c, lines),
    }),
  }),
  CartLinesUpdate: ({ cartId, lines }) => ({
    cartLinesUpdate: changeCart(carts.get(cartId), {
      apply: (c) => {
        for (const { id, quantity } of lines) {
          const line = c.lines.find((l) => l.id === id);
          if (line) line.quantity = quantity;
        }
      },
    }),
  }),
  CartNoteUpdate: ({ cartId, note }) => ({
    cartNoteUpdate: changeCart(carts.get(cartId), {
      apply: (c) => {
        c.note = note;
      },
    }),
  }),
  CartLinesRemove: ({ cartId, lineIds }) => ({
    cartLinesRemove: changeCart(carts.get(cartId), {
      apply: (c) => {
        c.lines = c.lines.filter((l) => !lineIds.includes(l.id));
      },
    }),
  }),
};

function json(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(body === undefined ? "" : JSON.stringify(body));
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString();
  return text ? JSON.parse(text) : {};
}

createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? "/", origin);
    if (url.pathname === "/health") return json(res, 200, { ok: true });
    if (url.pathname === "/__reset") {
      reset(await readBody(req));
      return json(res, 200, { ok: true });
    }
    if (url.pathname === "/__state")
      return json(res, 200, { carts: [...carts.values()].map(cartPayload) });
    if (url.pathname.startsWith("/checkout/")) {
      res.writeHead(200, { "Content-Type": "text/html" });
      return res.end(
        "<!doctype html><title>Fixture checkout</title><h1>Fixture checkout</h1>",
      );
    }
    if (/^\/api\/[^/]+\/graphql\.json$/.test(url.pathname)) {
      const { query = "", variables = {} } = await readBody(req);
      const name = /\b(?:query|mutation)\s+(\w+)/.exec(query)?.[1];
      const operation = name && operations[name];
      if (!operation)
        return json(res, 200, {
          errors: [{ message: `The fixture shop has no operation ${name}.` }],
        });
      return json(res, 200, { data: operation(variables) });
    }
    return json(res, 404, { message: "Not a fixture route" });
  } catch (error) {
    return json(res, 500, {
      errors: [{ message: `Fixture failed: ${error}` }],
    });
  }
}).listen(port, "127.0.0.1");
