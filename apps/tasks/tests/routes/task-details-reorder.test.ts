import { beforeEach, describe, expect, it, vi } from "vitest";

const authorize = vi.fn();
const rpc = vi.fn();

vi.mock("@/lib/server/auth", () => ({ authorize }));

const taskId = "11111111-1111-4111-8111-111111111111";
const first = "22222222-2222-4222-8222-222222222222";
const second = "33333333-3333-4333-8333-333333333333";
const request = (body: unknown) =>
  new Request("http://localhost/api/task-details", {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

describe("PATCH /api/task-details checklist order", () => {
  beforeEach(() => {
    authorize.mockReset();
    rpc.mockReset();
    authorize.mockResolvedValue({ user: { id: "user" }, supabase: { rpc } });
  });

  it("refuses an order that is not a list of item ids", async () => {
    const { PATCH } = await import("@/app/api/task-details/route");

    for (const body of [
      { kind: "subtask-order", taskId, ids: [] },
      { kind: "subtask-order", taskId, ids: [first, "nope"] },
      { kind: "subtask-order", taskId: "nope", ids: [first] },
    ])
      expect((await PATCH(request(body))).status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("saves the whole order in one transaction", async () => {
    rpc.mockResolvedValue({
      data: { subtasks: [{ id: second }, { id: first }], activity: null },
      error: null,
    });
    const { PATCH } = await import("@/app/api/task-details/route");
    const response = await PATCH(
      request({ kind: "subtask-order", taskId, ids: [second, first] }),
    );

    expect(response.status).toBe(200);
    expect(rpc).toHaveBeenCalledWith("reorder_subtasks_with_activity", {
      parent_task_id: taskId,
      ordered_ids: [second, first],
    });
  });

  it("reports a checklist that changed meanwhile as a conflict", async () => {
    rpc.mockResolvedValue({
      data: null,
      error: { code: "40001", message: "changed" },
    });
    const { PATCH } = await import("@/app/api/task-details/route");
    const response = await PATCH(
      request({ kind: "subtask-order", taskId, ids: [second, first] }),
    );

    expect(response.status).toBe(409);
    expect((await response.json()).error).toMatch(/Reload and try again/);
  });
});
