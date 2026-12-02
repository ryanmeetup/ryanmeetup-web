import { beforeEach, describe, expect, it, vi } from "vitest";

const authorize = vi.fn();
const getInstanceSettings = vi.fn();
const getAdminClient = vi.fn();
const loadRydGoogleIntegration = vi.fn();
const readRydSubmissions = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/auth", () => ({ authorize }));
vi.mock("@/lib/server/instance-settings", () => ({ getInstanceSettings }));
vi.mock("@/lib/server/admin-client", () => ({ getAdminClient }));
vi.mock("@/lib/server/ryd-google", () => ({
  loadRydGoogleIntegration,
  readRydSubmissions,
}));

function admin(statuses: string[], error: unknown = null) {
  const rows = statuses.map((status) => ({ status }));
  const builder = {
    select: vi.fn(() => builder),
    or: vi.fn(() => builder),
    order: vi.fn(() => builder),
    range: vi.fn(async (from: number, to: number) => ({
      data: error ? null : rows.slice(from, to + 1),
      error,
    })),
  };
  return { from: vi.fn(() => builder), builder };
}

describe("RY-D pending count", () => {
  beforeEach(() => {
    vi.resetModules();
    authorize.mockReset().mockResolvedValue({ user: { id: "member-1" } });
    getInstanceSettings.mockReset().mockResolvedValue({ rydEnabled: true });
    loadRydGoogleIntegration.mockReset().mockResolvedValue(null);
    readRydSubmissions
      .mockReset()
      .mockRejectedValue(new Error("Google said no"));
    getAdminClient
      .mockReset()
      .mockReturnValue(
        admin([
          "pending",
          "pending",
          "pending",
          "pending",
          "verified",
          "rejected",
        ]),
      );
  });

  it("counts all four pending orders without needing form submissions, privately", async () => {
    const { GET } = await import("@/app/api/ryd/pending-count/route");
    const response = await GET();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ pending: 4 });
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(authorize).toHaveBeenCalledWith({ onboarded: true, area: "ryd" });
    expect(loadRydGoogleIntegration).not.toHaveBeenCalled();
    expect(readRydSubmissions).not.toHaveBeenCalled();
    const database = getAdminClient.mock.results[0].value;
    expect(database.from).toHaveBeenCalledExactlyOnceWith("ryd_orders");
    expect(database.builder.select).toHaveBeenCalledWith("status");
    expect(database.builder.or).toHaveBeenCalledWith(
      "cleared_batch_id.is.null,status.eq.verified",
    );
    expect(database.builder.or).toHaveBeenCalledWith(
      expect.stringMatching(/^done_at.is.null,done_at.gte\./),
    );
  });

  it("clears the count once every order is reviewed", async () => {
    getAdminClient.mockReturnValue(admin(["verified", "rejected"]));
    const { GET } = await import("@/app/api/ryd/pending-count/route");
    expect(await (await GET()).json()).toEqual({ pending: 0 });
  });

  it("counts legacy needs-info orders as pending, like the queue", async () => {
    getAdminClient.mockReturnValue(
      admin(["pending", "needs_info", "verified"]),
    );
    const { GET } = await import("@/app/api/ryd/pending-count/route");
    expect(await (await GET()).json()).toEqual({ pending: 2 });
  });

  it("counts beyond the first page of orders", async () => {
    getAdminClient.mockReturnValue(admin(Array(501).fill("pending")));
    const { GET } = await import("@/app/api/ryd/pending-count/route");
    expect(await (await GET()).json()).toEqual({ pending: 501 });
  });

  it("propagates database failures instead of showing zero", async () => {
    const error = { code: "08006", message: "connection lost" };
    getAdminClient.mockReturnValue(admin([], error));
    const { GET } = await import("@/app/api/ryd/pending-count/route");
    await expect(GET()).rejects.toEqual(error);
  });

  it("follows the queue's gates", async () => {
    const { NextResponse } = await import("next/server");
    authorize.mockResolvedValueOnce({
      response: NextResponse.json({ error: "Denied" }, { status: 403 }),
    });
    const { GET } = await import("@/app/api/ryd/pending-count/route");
    expect((await GET()).status).toBe(403);

    getInstanceSettings.mockResolvedValue({ rydEnabled: false });
    expect((await GET()).status).toBe(404);
    expect(getAdminClient).not.toHaveBeenCalled();
  });
});
