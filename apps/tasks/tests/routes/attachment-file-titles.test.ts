import { beforeEach, describe, expect, it, vi } from "vitest";

const authorize = vi.fn();
const rpc = vi.fn();
const insert = vi.fn();
const upload = vi.fn();
const sign = vi.fn();
const remove = vi.fn();

vi.mock("@/lib/server/auth", () => ({ authorize }));
vi.mock("@/lib/server/admin-client", () => ({
  getAdminClient: () => ({
    storage: { from: () => ({ upload, createSignedUrl: sign, remove }) },
  }),
}));
vi.mock("@/lib/server/resource-attachment-storage", () => ({
  attachmentObjectPath: (parent: string, id: string, filename: string) =>
    `${parent}/${id}-${filename}`,
  uploadAttachmentObject: (...args: unknown[]) => upload(...args),
  signAttachmentObject: (...args: unknown[]) => sign(...args),
  removeAttachmentObject: (...args: unknown[]) => remove(...args),
}));

const parentId = "11111111-1111-4111-8111-111111111111";

function request(kind: string, title?: string | File) {
  const body = new FormData();
  body.set(`${kind}Id`, parentId);
  body.set(
    "file",
    new File(["photo bytes"], "IMG_0123.txt", { type: "text/plain" }),
  );
  if (title !== undefined) body.set("title", title);
  return new Request(`http://localhost/api/${kind}-attachments`, {
    method: "POST",
    body,
  });
}

for (const kind of ["task", "project", "category"]) {
  describe(`${kind} attachment file titles`, () => {
    beforeEach(() => {
      vi.resetAllMocks();
      rpc.mockResolvedValue({ data: true, error: null });
      insert.mockImplementation((row: unknown) =>
        kind === "task"
          ? { error: null }
          : Promise.resolve({ error: null, data: row }),
      );
      upload.mockResolvedValue({ error: null });
      sign.mockResolvedValue({
        data: { signedUrl: "https://example.com/signed" },
        error: null,
      });
      authorize.mockResolvedValue({
        user: { id: "member-1" },
        supabase: {
          rpc,
          from: (table: string) =>
            table === "task_activity"
              ? {
                  insert: (row: unknown) => ({
                    select: () => ({
                      single: async () => ({ data: row, error: null }),
                    }),
                  }),
                }
              : { insert },
        },
      });
    });

    async function post(input: Request) {
      const route =
        kind === "task"
          ? await import("@/app/api/task-attachments/route")
          : await import("@/lib/server/resource-attachments-route");
      return route.POST(input);
    }

    it("stores the chosen title and keeps the original storage filename", async () => {
      const response = await post(request(kind, "  Venue entrance  "));
      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result.attachment).toMatchObject({ name: "Venue entrance" });
      expect(result.attachment.file_path).toContain("IMG_0123.txt");
      expect(insert).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Venue entrance" }),
      );
      if (kind === "task")
        expect(result.activity.action).toBe("attached “Venue entrance”");
    });

    it("preserves filenames for clients that omit a title", async () => {
      const response = await post(request(kind));
      expect(response.status).toBe(200);
      expect((await response.json()).attachment.name).toBe("IMG_0123.txt");
    });

    it.each(["", "   ", "x".repeat(201), new File(["invalid"], "title.txt")])(
      "rejects invalid titles before uploading: %s",
      async (title) => {
        expect((await post(request(kind, title))).status).toBe(400);
        expect(upload).not.toHaveBeenCalled();
        expect(insert).not.toHaveBeenCalled();
      },
    );

    it("requires edit permission", async () => {
      rpc.mockResolvedValue({ data: false, error: null });
      expect((await post(request(kind, "Venue entrance"))).status).toBe(403);
      expect(upload).not.toHaveBeenCalled();
      expect(insert).not.toHaveBeenCalled();
    });
  });
}
