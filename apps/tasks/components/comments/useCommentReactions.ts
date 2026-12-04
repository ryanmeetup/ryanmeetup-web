"use client";

import { useEffect, useState } from "react";
import { toast } from "@ryanmeetup/ui";
import {
  withReaction,
  type CommentReaction,
  type CommentSubject,
} from "@/lib/comment-reactions";
import { mutate, parseMutationResponse } from "@/lib/mutation-client";
import { errorMessage } from "@/lib/presentation";

/**
 * Reactions load apart from the comments they belong to, so a live update that
 * replaces a comment row leaves its reactions alone.
 */
export function useCommentReactions({
  subject: { kind, id },
  currentProfileId,
  demoMode,
}: {
  subject: CommentSubject;
  currentProfileId: string;
  demoMode: boolean;
}) {
  const [reactions, setReactions] = useState<CommentReaction[]>([]);

  useEffect(() => {
    if (demoMode) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ kind, id });
    fetch(`/api/comment-reactions?${params}`, { signal: controller.signal })
      .then((response) =>
        parseMutationResponse<{ reactions: CommentReaction[] }>(response),
      )
      .then((result) => setReactions(result.reactions))
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          toast.error(errorMessage(error, "Reactions could not be loaded."));
      });
    return () => controller.abort();
  }, [demoMode, id, kind]);

  async function toggle(commentId: string, emoji: string) {
    const reaction = {
      comment_id: commentId,
      profile_id: currentProfileId,
      emoji,
    };
    const active = !reactions.some(
      (item) =>
        item.comment_id === commentId &&
        item.profile_id === currentProfileId &&
        item.emoji === emoji,
    );
    setReactions((current) => withReaction(current, reaction, active));
    if (demoMode) return;
    try {
      await mutate("/api/comment-reactions", {
        method: "PUT",
        body: JSON.stringify({ kind, commentId, emoji, active }),
      });
    } catch (error) {
      setReactions((current) => withReaction(current, reaction, !active));
      toast.error(errorMessage(error, "Your reaction could not be saved."));
    }
  }

  return { reactions, toggle };
}
