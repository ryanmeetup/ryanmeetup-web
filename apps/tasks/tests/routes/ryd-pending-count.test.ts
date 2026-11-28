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

function table(result: unknown) {
  const builder: Record<string, unknown> = {};
  for (const method of ["select", "order", "range"])
    builder[method] = () => builder;
  builder.maybeSingle = () => Promise.resolve(result);
  builder.then = (resolve: (value: unknown) => unknown) =>
    Promise.resolve(result).then(resolve);
  return builder;
}

function admin(rows: Record<string, unknown>) {
  return {
    from: (name: string) => table({ data: rows[name] ?? null, error: null }),
  };
}

const submission = (key: string, email: string) => ({
  key,
  email,
  fileIds: [],
});

describe("RY-D pending count", () => {
  beforeEach(() => {
    vi.resetModules();
    authorize.mockReset().mockResolvedValue({ user: { id: "member-1" } });
    getInstanceSettings.mockReset().mockResolvedValue({ rydEnabled: true });
    loadRydGoogleIntegration
      .mockReset()
      .mockResolvedValue({ account_email: "form@example.com" });
    readRydSubmissions.mockReset().mockResolvedValue({
      submissions: [
        submission("linked", "ryan@example.com"),
        // Same person again: handled once any of their responses is.
        submission("repeat", "Ryan@Example.com"),
        submission("set-aside", "dupe@example.com"),
        submission("new-1", "new@example.com"),
        submission("new-2", "new@example.com"),
        submission("new-3", "other@example.com"),
      ],
    });
    getAdminClient.mockReset().mockReturnValue(
      admin({
        ryd_settings: { form_id: "f".repeat(30) },
        ryd_order_submissions: [{ order_id: "1001", submission_key: "linked" }],
        ryd_dismissed_submissions: [{ submission_key: "set-aside" }],
      }),
    );
  });

  it("counts submitters with no linked or set-aside response, privately", async () => {
    const { GET } = await import("@/app/api/ryd/pending-count/route");
    const response = await GET();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ pending: 2 });
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(authorize).toHaveBeenCalledWith({ onboarded: true, area: "ryd" });
  });

  it("shows no count when the form is unavailable", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    readRydSubmissions.mockRejectedValue(new Error("Google said no"));
    const { GET } = await import("@/app/api/ryd/pending-count/route");
    expect(await (await GET()).json()).toEqual({ pending: null });

    loadRydGoogleIntegration.mockResolvedValue(null);
    expect(await (await GET()).json()).toEqual({ pending: null });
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
    expect(readRydSubmissions).not.toHaveBeenCalled();
  });
});
