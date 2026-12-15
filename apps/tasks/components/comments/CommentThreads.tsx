"use client";

import { useState, type ReactNode } from "react";
import {
  Avatar,
  Button,
  FormattedText,
  IconButton,
  Timestamp,
} from "@ryanmeetup/ui";
import { FiCornerUpLeft, FiEdit2, FiTrash2 } from "react-icons/fi";
import {
  buildCommentThreads,
  visibleReplies,
  type CommentThread,
  type ThreadedComment,
} from "@/lib/comment-threads";
import { ShowMoreToggle } from "@/components/global";
import { profileDisplayName } from "@/lib/presentation";
import type { Profile } from "@/lib/workspace/workspace-types";
import type { CommentSubject } from "@/lib/comment-reactions";
import { CommentComposer } from "./CommentComposer";
import { CommentReactions } from "./CommentReactions";
import { useCommentReactions } from "./useCommentReactions";

/** Deeper replies stop indenting, so they stay readable on a phone. */
const MAX_INDENT = 3;

/** Task and note comments, each with its replies and reactions. */
export function CommentThreads<T extends ThreadedComment>({
  subject,
  comments,
  currentProfileId,
  demoMode,
  profiles,
  maxLength,
  renderText,
  onReply,
  onEdit,
  onDelete,
}: {
  subject: CommentSubject;
  comments: T[];
  currentProfileId: string;
  demoMode: boolean;
  profiles: Profile[];
  maxLength?: number;
  renderText?: (text: string) => ReactNode;
  onReply: (parent: T, body: string) => Promise<boolean>;
  onEdit: (comment: T, body: string) => Promise<boolean>;
  onDelete: (comment: T) => void;
}) {
  const { reactions, toggle } = useCommentReactions({
    subject,
    currentProfileId,
    demoMode,
  });
  const [open, setOpen] = useState<{
    id: string;
    action: "reply" | "edit";
  } | null>(null);
  // Comments whose long reply chains the reader unfolded.
  const [unfolded, setUnfolded] = useState<ReadonlySet<string>>(
    () => new Set(),
  );

  async function closeWhenSaved(write: Promise<boolean>) {
    const saved = await write;
    // Another comment may have been opened while this one saved.
    if (saved) setOpen((current) => (current === open ? null : current));
    return saved;
  }

  function renderReplies(
    parentId: string,
    replies: CommentThread<T>[],
    depth: number,
  ) {
    const expanded = unfolded.has(parentId);
    const { shown, hidden } = visibleReplies(replies, expanded, open?.id);
    const foldable = replies.length > shown.length || expanded;
    return (
      <>
        {foldable && (
          <ShowMoreToggle
            className={
              depth <= MAX_INDENT ? "ml-3 pl-3 sm:ml-4 sm:pl-4" : undefined
            }
            expanded={expanded}
            total={replies.length}
            noun="replies"
            label={`Show ${hidden} earlier ${hidden === 1 ? "reply" : "replies"}`}
            onToggle={() =>
              setUnfolded((current) => {
                const next = new Set(current);
                if (expanded) next.delete(parentId);
                else next.add(parentId);
                return next;
              })
            }
          />
        )}
        {shown.map((reply) => renderThread(reply, depth))}
      </>
    );
  }

  function renderThread(thread: CommentThread<T>, depth = 0): ReactNode {
    const { comment, replies } = thread;
    const profile = profiles.find((entry) => entry.id === comment.created_by);
    const author = profileDisplayName(profile);
    const action = open?.id === comment.id ? open.action : null;

    return (
      <div
        key={comment.id}
        className={
          depth > 0 && depth <= MAX_INDENT
            ? "ml-3 border-l-2 border-black/10 pl-3 sm:ml-4 sm:pl-4 dark:border-white/10"
            : undefined
        }
      >
        <article className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 text-sm">
          <Avatar
            className="mt-0.5"
            name={author}
            size="sm"
            src={profile?.avatar_url}
          />
          {action === "edit" ? (
            <div className="col-span-2">
              <CommentComposer
                id={`edit-comment-${comment.id}`}
                label="Edit comment"
                submitLabel="Save"
                initialBody={comment.body}
                maxLength={maxLength}
                autoFocus
                onSubmit={(body) => closeWhenSaved(onEdit(comment, body))}
                onCancel={() => setOpen(null)}
              />
            </div>
          ) : (
            <>
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <strong className="font-semibold">{author}</strong>
                  <span className="text-xs text-black/70 dark:text-white/70">
                    <Timestamp value={comment.created_at} />
                    {comment.edited_at && " · Edited"}
                  </span>
                </div>
                <FormattedText
                  compact
                  linkify
                  text={comment.body}
                  className="mt-1 leading-relaxed break-words text-black/80 dark:text-white/80"
                  renderText={renderText}
                />
                <div className="mt-1 flex flex-wrap items-center gap-1">
                  {action !== "reply" && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      className="-ml-3 text-black/70 dark:text-white/70"
                      leftIcon={<FiCornerUpLeft aria-hidden />}
                      onClick={() =>
                        setOpen({ id: comment.id, action: "reply" })
                      }
                    >
                      Reply
                    </Button>
                  )}
                  <CommentReactions
                    commentId={comment.id}
                    reactions={reactions}
                    currentProfileId={currentProfileId}
                    profiles={profiles}
                    onToggle={(emoji) => void toggle(comment.id, emoji)}
                  />
                </div>
              </div>
              {comment.created_by === currentProfileId && (
                <span className="flex gap-1">
                  <IconButton
                    label={`Edit comment by ${author}`}
                    variant="edit"
                    onClick={() => setOpen({ id: comment.id, action: "edit" })}
                  >
                    <FiEdit2 />
                  </IconButton>
                  <IconButton
                    label={`Delete comment by ${author}`}
                    variant="danger"
                    onClick={() => onDelete(comment)}
                  >
                    <FiTrash2 />
                  </IconButton>
                </span>
              )}
            </>
          )}
          {action === "reply" && (
            <div className="col-span-2 col-start-2 mt-3">
              <CommentComposer
                id={`reply-comment-${comment.id}`}
                label={`Reply to ${author}`}
                placeholder={`Reply to ${author}…`}
                submitLabel="Reply"
                maxLength={maxLength}
                autoFocus
                onSubmit={(body) => closeWhenSaved(onReply(comment, body))}
                onCancel={() => setOpen(null)}
              />
            </div>
          )}
        </article>

        {replies.length > 0 && (
          <div className="mt-3 space-y-3">
            {renderReplies(comment.id, replies, depth + 1)}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {buildCommentThreads(comments).map((thread) => renderThread(thread))}
    </div>
  );
}
