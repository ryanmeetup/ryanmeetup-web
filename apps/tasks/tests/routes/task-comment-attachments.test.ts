import { beforeEach, describe, expect, it, vi } from "vitest";

const authorize = vi.fn();
const single = vi.fn();
const insert = vi.fn();
const from = vi.fn();

vi.mock("@/lib/server/auth", () => ({ authorize }));

const taskId = "11111111-1111-4111-8111-111111111111";
const attachmentId = "22222222-2222-4222-8222-222222222222";

async function post(body: Record<string, unknown>) {
  const { POST } = await import("@/app/api/task-details/route");
  return POST(
    new Request("http://localhost/api/task-details", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "comment", taskId, value: "Hi", ...body }),
    }),
  );
}

describe("POST /api/task-details comments about an attachment", () => {
  beforeEach(() => {
    for (const mock of [authorize, single, insert, from]) mock.mockReset();
    insert.mockReturnValue({ select: () => ({ single }) });
    from.mockReturnValue({ insert });
    single.mockResolvedValue({ data: { id: "row" }, error: null });
    authorize.mockResolvedValue({ user: { id: "user" }, supabase: { from } });
  });

  it("stores the attachment with the comment", async () => {
    expect((await post({ attachmentId })).status).toBe(200);
    expect(insert.mock.calls[0][0]).toMatchObject({
      task_id: taskId,
      attachment_id: attachmentId,
    });
  });

  it("does not name the column for an ordinary comment", async () => {
    // The column may not exist yet on an instance awaiting its migration.
    expect((await post({})).status).toBe(200);
    expect(insert.mock.calls[0][0]).not.toHaveProperty("attachment_id");
  });

  it("refuses a malformed attachment id", async () => {
    expect((await post({ attachmentId: "nope" })).status).toBe(400);
    expect(insert).not.toHaveBeenCalled();
  });

  it("explains when the database has not been updated", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    single.mockResolvedValue({
      data: null,
      error: { code: "PGRST204", message: "missing column" },
    });
    const response = await post({ attachmentId });

    expect((await response.json()).error).toContain("database update");
  });
});
