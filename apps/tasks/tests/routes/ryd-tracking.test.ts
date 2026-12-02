import { beforeEach, describe, expect, it, vi } from "vitest";

const authorize = vi.fn();
const getInstanceSettings = vi.fn();
const getAdminClient = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/auth", () => ({ authorize }));
vi.mock("@/lib/server/instance-settings", () => ({ getInstanceSettings }));
vi.mock("@/lib/server/admin-client", () => ({ getAdminClient }));
vi.mock("@/lib/server/ryd-google", () => ({
  loadRydGoogleIntegration: vi.fn(),
  readRydSubmissions: vi.fn(),
}));

const shippedRow = {
  order_id: "9377266",
  sales_order: "607227",
  first_name: "Shannon",
  last_name: "Weisenburger",
  raw: {
    "Options Detail":
      "[First Name : Ryan] [Last Name : Weisenburger] [Location : Waukesha, WI] [Full Birthday : 1990]",
  },
  cleared_batch_id: null,
  production_sent_at: "2026-10-20T00:00:00Z",
  production_started_at: null,
  done_at: "2026-11-30T00:00:00Z",
  card_first_name: null,
  card_last_name: null,
  card_location: null,
  card_ryan_since: null,
  tracking_carrier: null,
  tracking_number: null,
  tracking_service: null,
  shipped_on: null,
};

function admin({
  rows = [shippedRow],
  rpc = { data: { savedCount: 1, orderIds: ["9377266"] }, error: null },
}: { rows?: unknown[]; rpc?: { data: unknown; error: unknown } } = {}) {
  const builder = {
    select: vi.fn(() => builder),
    not: vi.fn(() => builder),
    order: vi.fn(() => builder),
    range: vi.fn(async (from: number, to: number) => ({
      data: rows.slice(from, to + 1),
      error: null,
    })),
  };
  return {
    from: vi.fn(() => builder),
    rpc: vi.fn(async () => rpc),
    builder,
  };
}

const entry = {
  orderId: "9377266",
  carrier: "ups",
  number: "1ZXG9979YW88337718",
  service: "UPS Ground Saver®",
  shippedOn: "2026-11-30",
};

function post(body: unknown) {
  return new Request("http://localhost/api/ryd/tracking", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "http://localhost" },
    body: JSON.stringify(body),
  });
}

describe("RY-D tracking route", () => {
  beforeEach(() => {
    vi.resetModules();
    authorize.mockReset().mockResolvedValue({ user: { id: "member-1" } });
    getInstanceSettings.mockReset().mockResolvedValue({ rydEnabled: true });
    getAdminClient.mockReset().mockReturnValue(admin());
  });

  it("lists every order fulfillment has, with its card name and location", async () => {
    const { GET } = await import("@/app/api/ryd/tracking/route");
    const response = await GET(
      new Request("http://localhost/api/ryd/tracking"),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(await response.json()).toEqual({
      orders: [
        {
          orderId: "9377266",
          salesOrder: "607227",
          name: "Shannon Weisenburger",
          cardName: "Ryan Weisenburger",
          location: "Waukesha, WI",
          stage: "done",
          tracking: null,
        },
      ],
    });
    const database = getAdminClient.mock.results[0].value;
    expect(database.builder.not).toHaveBeenCalledWith(
      "production_sent_at",
      "is",
      null,
    );
  });

  it("saves confirmed labels through the batch RPC as the signed-in member", async () => {
    const { POST } = await import("@/app/api/ryd/tracking/route");
    const response = await POST(post({ entries: [entry] }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      savedCount: 1,
      orderIds: ["9377266"],
    });
    const database = getAdminClient.mock.results[0].value;
    expect(database.rpc).toHaveBeenCalledExactlyOnceWith("ryd_set_tracking", {
      requested_actor: "member-1",
      requested_tracking: [entry],
    });
  });

  it.each([
    ["no entries", { entries: [] }],
    ["an unknown carrier", { entries: [{ ...entry, carrier: "pigeon" }] }],
    ["a lowercase number", { entries: [{ ...entry, number: "1zxg9979" }] }],
    [
      "a repeated order",
      { entries: [entry, { ...entry, number: "1ZXG99790" }] },
    ],
    ["an extra field", { entries: [{ ...entry, status: "Delivered" }] }],
    ["a bad date", { entries: [{ ...entry, shippedOn: "11/30/26" }] }],
  ])("refuses %s before the database", async (_, body) => {
    const { POST } = await import("@/app/api/ryd/tracking/route");
    const response = await POST(post(body));
    expect(response.status).toBe(400);
    expect(getAdminClient.mock.results[0].value.rpc).not.toHaveBeenCalled();
  });

  it("shows the database's own refusal", async () => {
    getAdminClient.mockReturnValue(
      admin({
        rpc: {
          data: null,
          error: {
            code: "RY409",
            message: "Order 9377266 is not with fulfillment yet.",
          },
        },
      }),
    );
    const { POST } = await import("@/app/api/ryd/tracking/route");
    const response = await POST(post({ entries: [entry] }));
    expect(response.status).toBe(409);
    expect(JSON.stringify(await response.json())).toContain(
      "is not with fulfillment yet",
    );
  });

  it("answers 404 when RY-D is off", async () => {
    getInstanceSettings.mockResolvedValue({ rydEnabled: false });
    const { GET, POST } = await import("@/app/api/ryd/tracking/route");
    expect(
      (await GET(new Request("http://localhost/api/ryd/tracking"))).status,
    ).toBe(404);
    expect((await POST(post({ entries: [entry] }))).status).toBe(404);
    expect(getAdminClient).not.toHaveBeenCalled();
  });
});
