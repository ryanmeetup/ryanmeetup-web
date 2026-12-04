export const REACTIONS = [
  { emoji: "👍", name: "Thumbs up" },
  { emoji: "❤️", name: "Heart" },
  { emoji: "😂", name: "Laugh" },
  { emoji: "🎉", name: "Celebrate" },
  { emoji: "👀", name: "Looking" },
  { emoji: "✅", name: "Done" },
] as const;

export type CommentReaction = {
  comment_id: string;
  profile_id: string;
  emoji: string;
};

/** The task or note whose comments are being read. */
export type CommentSubject = { kind: "task" | "note"; id: string };

export const isReaction = (value: unknown): value is string =>
  REACTIONS.some(({ emoji }) => emoji === value);

const sameReaction = (a: CommentReaction, b: CommentReaction) =>
  a.comment_id === b.comment_id &&
  a.profile_id === b.profile_id &&
  a.emoji === b.emoji;

/** The reactions with this one present or absent, whichever `active` asks for. */
export function withReaction(
  reactions: CommentReaction[],
  reaction: CommentReaction,
  active: boolean,
) {
  const others = reactions.filter((item) => !sameReaction(item, reaction));
  return active ? [...others, reaction] : others;
}

/** One comment's reactions by emoji, in the order the picker offers them. */
export function groupReactions(
  reactions: CommentReaction[],
  commentId: string,
) {
  return REACTIONS.map((reaction) => ({
    ...reaction,
    profileIds: reactions
      .filter(
        (item) =>
          item.comment_id === commentId && item.emoji === reaction.emoji,
      )
      .map((item) => item.profile_id),
  })).filter(({ profileIds }) => profileIds.length > 0);
}
