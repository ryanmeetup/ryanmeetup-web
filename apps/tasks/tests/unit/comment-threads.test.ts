import { describe, expect, it } from "vitest";
import {
  buildCommentThreads,
  visibleReplies,
  type CommentThread,
  type ThreadedComment,
} from "@/lib/comment-threads";
import type { TaskComment } from "@/lib/tasks/task-types";

function comment(
  id: string,
  createdAt: string,
  parentId: string | null = null,
): TaskComment {
  return {
    id,
    task_id: "task-1",
    parent_id: parentId,
    body: id,
    created_by: "profile-1",
    created_at: createdAt,
    edited_at: null,
  };
}

describe("comment threads", () => {
  it("nests replies beneath their direct parent", () => {
    const parent = comment("parent", "2026-08-20T12:00:00Z");
    const reply = comment("reply", "2026-08-20T12:01:00Z", parent.id);
    const nestedReply = comment(
      "nested-reply",
      "2026-08-20T12:02:00Z",
      reply.id,
    );

    expect(buildCommentThreads([nestedReply, parent, reply])).toEqual([
      {
        comment: parent,
        replies: [
          {
            comment: reply,
            replies: [{ comment: nestedReply, replies: [] }],
          },
        ],
      },
    ]);
  });

  it("shows orphaned replies as top-level comments", () => {
    const orphan = comment("orphan", "2026-08-20T12:00:00Z", "deleted-parent");
    expect(buildCommentThreads([orphan])).toEqual([
      { comment: orphan, replies: [] },
    ]);
  });

  it("orders newest threads first and replies oldest first", () => {
    const older = comment("older", "2026-08-20T12:00:00Z");
    const newer = comment("newer", "2026-08-20T13:00:00Z");
    const laterReply = comment("later", "2026-08-20T12:20:00Z", older.id);
    const earlierReply = comment("earlier", "2026-08-20T12:10:00Z", older.id);

    const threads = buildCommentThreads([
      older,
      laterReply,
      newer,
      earlierReply,
    ]);
    expect(threads.map((thread) => thread.comment.id)).toEqual([
      "newer",
      "older",
    ]);
    expect(threads[1].replies.map((thread) => thread.comment.id)).toEqual([
      "earlier",
      "later",
    ]);
  });
});

describe("folding long reply chains", () => {
  const thread = (
    id: string,
    replies: CommentThread<ThreadedComment>[] = [],
  ) => ({
    comment: {
      id,
      parent_id: null,
      body: id,
      created_by: "someone",
      created_at: "2026-12-01T00:00:00Z",
      edited_at: null,
    },
    replies,
  });
  const replies = ["r1", "r2", "r3", "r4", "r5"].map((id) => thread(id));
  const ids = (shown: { comment: { id: string } }[]) =>
    shown.map((entry) => entry.comment.id);

  it("shows every reply when there are only a few", () => {
    const { shown, hidden } = visibleReplies(replies.slice(0, 3), false);
    expect(ids(shown)).toEqual(["r1", "r2", "r3"]);
    expect(hidden).toBe(0);
  });

  it("folds all but the latest replies of a long chain", () => {
    const { shown, hidden } = visibleReplies(replies, false);
    expect(ids(shown)).toEqual(["r4", "r5"]);
    expect(hidden).toBe(3);
    expect(visibleReplies(replies, true).hidden).toBe(0);
  });

  it("keeps a reply someone is working on, nested or not, in view", () => {
    expect(ids(visibleReplies(replies, false, "r2").shown)).toEqual([
      "r2",
      "r3",
      "r4",
      "r5",
    ]);
    const nested = [thread("a", [thread("deep")]), ...replies];
    expect(ids(visibleReplies(nested, false, "deep").shown)[0]).toBe("a");
  });
});
