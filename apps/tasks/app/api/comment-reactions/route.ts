import { NextResponse } from "next/server";
import { isJsonObject, isUuid } from "@/lib/api-schema/shared";
import {
  isReaction,
  type CommentReaction,
  type CommentSubject,
} from "@/lib/comment-reactions";
import { databaseFailure } from "@/lib/server/api-response";
import { authorize } from "@/lib/server/auth";
import { readJson } from "@/lib/server/request";

const isKind = (value: unknown): value is CommentSubject["kind"] =>
  value === "task" || value === "note";

/** Every reaction on one task's or note's comments. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const kind = params.get("kind");
  const id = params.get("id");
  if (!isKind(kind) || !isUuid(id))
    return NextResponse.json(
      { error: "A task or note is required." },
      { status: 400 },
    );
  const authorization = await authorize({ onboarded: true });
  if ("response" in authorization) return authorization.response;
  const { data, error } =
    kind === "task"
      ? await authorization.supabase
          .from("comment_reactions")
          .select(
            "comment_id:task_comment_id,profile_id,emoji,task_comments!inner()",
          )
          .eq("task_comments.task_id", id)
          .order("created_at")
      : await authorization.supabase
          .from("comment_reactions")
          .select(
            "comment_id:note_comment_id,profile_id,emoji,note_comments!inner()",
          )
          .eq("note_comments.note_id", id)
          .order("created_at");
  if (error)
    return databaseFailure(request, "comment_reaction.load", error, {
      error: "Reactions could not be loaded.",
    });
  return NextResponse.json({ reactions: data as unknown as CommentReaction[] });
}

/** Adds or removes the signed-in member's own reaction. */
export async function PUT(request: Request) {
  const parsed = await readJson(request, (value) =>
    isJsonObject(value)
      ? (value as {
          kind?: unknown;
          commentId?: unknown;
          emoji?: unknown;
          active?: unknown;
        })
      : null,
  );
  if ("response" in parsed) return parsed.response;
  const { kind, commentId, emoji, active } = parsed.data;
  if (
    !isKind(kind) ||
    !isUuid(commentId) ||
    !isReaction(emoji) ||
    typeof active !== "boolean"
  )
    return NextResponse.json({ error: "Invalid reaction." }, { status: 400 });
  const authorization = await authorize({ onboarded: true });
  if ("response" in authorization) return authorization.response;
  const column = kind === "task" ? "task_comment_id" : "note_comment_id";
  const row = {
    [column]: commentId,
    profile_id: authorization.user.id,
    emoji,
  };
  const table = authorization.supabase.from("comment_reactions");
  const { error } = active
    ? await table.upsert(row, {
        onConflict: `${column},profile_id,emoji`,
        ignoreDuplicates: true,
      })
    : await table.delete().match(row);
  if (error)
    return databaseFailure(request, "comment_reaction.save", error, {
      error: "Your reaction could not be saved.",
    });
  return NextResponse.json({ ok: true });
}
