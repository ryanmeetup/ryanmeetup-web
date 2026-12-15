import { beforeEach, describe, expect, it, vi } from "vitest";

const authorize = vi.fn();
const maybeSingle = vi.fn();
const createSignedUrl = vi.fn();
const from = vi.fn();
const storageFrom = vi.fn();

vi.mock("@/lib/server/auth", () => ({ authorize }));

const id = "11111111-1111-4111-8111-111111111111";
const request = (query: string) =>
  new Request(`http://localhost/api/attachment-files?${query}`);

describe("GET /api/attachment-files", () => {
  beforeEach(() => {
    for (const mock of [
      authorize,
      maybeSingle,
      createSignedUrl,
      from,
      storageFrom,
    ])
      mock.mockReset();
    from.mockReturnValue({
      select: () => ({ eq: () => ({ maybeSingle }) }),
    });
    storageFrom.mockReturnValue({ createSignedUrl });
    authorize.mockResolvedValue({
      user: { id: "user" },
      supabase: { from, storage: { from: storageFrom } },
    });
  });

  it("requires a signed-in reader", async () => {
    authorize.mockResolvedValue({
      response: Response.json({ error: "Sign in" }, { status: 401 }),
    });
    const { GET } = await import("@/app/api/attachment-files/route");

    expect((await GET(request(`kind=task&id=${id}`))).status).toBe(401);
    expect(from).not.toHaveBeenCalled();
  });

  it("rejects an unknown kind or a malformed id", async () => {
    const { GET } = await import("@/app/api/attachment-files/route");

    expect((await GET(request(`kind=notes&id=${id}`))).status).toBe(400);
    expect((await GET(request("kind=task&id=nope"))).status).toBe(400);
    expect(from).not.toHaveBeenCalled();
  });

  it("answers 404 for an attachment the reader cannot see", async () => {
    maybeSingle.mockResolvedValue({ data: null, error: null });
    const { GET } = await import("@/app/api/attachment-files/route");

    expect((await GET(request(`kind=project&id=${id}`))).status).toBe(404);
    expect(createSignedUrl).not.toHaveBeenCalled();
  });

  it("redirects to a freshly signed URL from the kind's own bucket", async () => {
    maybeSingle.mockResolvedValue({
      data: { file_path: "task/brief.pdf" },
      error: null,
    });
    createSignedUrl.mockResolvedValue({
      data: { signedUrl: "https://storage.example/brief.pdf?token=1" },
      error: null,
    });
    const { GET } = await import("@/app/api/attachment-files/route");
    const response = await GET(request(`kind=task&id=${id}`));

    expect(from).toHaveBeenCalledWith("task_attachments");
    expect(storageFrom).toHaveBeenCalledWith("task-attachments");
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe(
      "https://storage.example/brief.pdf?token=1",
    );
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });
});
