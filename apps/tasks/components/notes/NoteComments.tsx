"use client";

import { useId } from "react";
import { Card, MetaLabel, toast } from "@ryanmeetup/ui";
import {
  CommentComposer,
  CommentThreads,
  useCommentReactions,
} from "@/components/comments";
import { CountBadge } from "@/components/global";
import { mutate } from "@/lib/mutation-client";
import { errorMessage } from "@/lib/presentation";
import type { NoteComment } from "@/lib/resources/resource-types";
import type { Profile } from "@/lib/workspace/workspace-types";

const maxLength = 5000;

export function NoteComments({
  noteId,
  comments,
  currentProfileId,
  profiles,
  demoMode,
  onChange,
}: {
  noteId: string;
  comments: NoteComment[];
  currentProfileId: string;
  profiles: Profile[];
  demoMode: boolean;
  onChange: (update: (current: NoteComment[]) => NoteComment[]) => void;
}) {
  const headingId = useId();
  const reactions = useCommentReactions({
    subject: { kind: "note", id: noteId },
    currentProfileId,
    enabled: !demoMode && comments.length > 0,
  });

  async function add(body: string, parent?: NoteComment) {
    try {
      const comment: NoteComment = demoMode
        ? {
            id: crypto.randomUUID(),
            note_id: noteId,
            parent_id: parent?.id ?? null,
            body,
            created_by: currentProfileId,
            created_at: new Date().toISOString(),
            edited_at: null,
          }
        : (
            await mutate<{ comment: NoteComment }>("/api/note-comments", {
              method: "POST",
              body: JSON.stringify({ noteId, parentId: parent?.id, body }),
            })
          ).comment;
      onChange((current) => [...current, comment]);
      return true;
    } catch (error) {
      toast.error(errorMessage(error, "The comment could not be added."));
      return false;
    }
  }

  async function edit(original: NoteComment, body: string) {
    try {
      const comment: NoteComment = demoMode
        ? { ...original, body, edited_at: new Date().toISOString() }
        : (
            await mutate<{ comment: NoteComment }>("/api/note-comments", {
              method: "PATCH",
              body: JSON.stringify({ id: original.id, body }),
            })
          ).comment;
      onChange((current) =>
        current.map((item) => (item.id === comment.id ? comment : item)),
      );
      toast.success("Comment updated.");
      return true;
    } catch (error) {
      toast.error(errorMessage(error, "The comment could not be updated."));
      return false;
    }
  }

  async function remove(comment: NoteComment) {
    try {
      if (!demoMode)
        await mutate("/api/note-comments", {
          method: "DELETE",
          body: JSON.stringify({ id: comment.id }),
        });
      onChange((current) => current.filter((item) => item.id !== comment.id));
      toast.success("Comment deleted.");
    } catch (error) {
      toast.error(errorMessage(error, "The comment could not be deleted."));
    }
  }

  return (
    <section aria-labelledby={headingId}>
      <Card size="lg" className="min-w-0 space-y-4">
        <MetaLabel as="h2" id={headingId} className="flex items-center gap-2">
          Comments <CountBadge>{comments.length}</CountBadge>
        </MetaLabel>
        <CommentComposer
          id={`note-comment-${noteId}`}
          label="Comment"
          placeholder="Share an update or ask a question…"
          submitLabel="Comment"
          maxLength={maxLength}
          onSubmit={(body) => add(body)}
        />
        {comments.length > 0 && (
          <CommentThreads
            reactions={reactions}
            comments={comments}
            currentProfileId={currentProfileId}
            profiles={profiles}
            maxLength={maxLength}
            onReply={(parent, body) => add(body, parent)}
            onEdit={edit}
            onDelete={(comment) => void remove(comment)}
          />
        )}
      </Card>
    </section>
  );
}
