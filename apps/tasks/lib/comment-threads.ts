/** What task and note comments have in common. */
export type ThreadedComment = {
  id: string;
  parent_id: string | null;
  body: string;
  created_by: string;
  created_at: string;
  edited_at: string | null;
};

export type CommentThread<T extends ThreadedComment> = {
  comment: T;
  replies: CommentThread<T>[];
};

/** Nests replies under their parents: newest thread first, oldest reply first. */
export function buildCommentThreads<T extends ThreadedComment>(
  comments: T[],
): CommentThread<T>[] {
  const nodes = new Map<string, CommentThread<T>>(
    comments.map((comment) => [comment.id, { comment, replies: [] }]),
  );
  const roots: CommentThread<T>[] = [];

  for (const comment of comments) {
    const node = nodes.get(comment.id)!;
    const parent = comment.parent_id ? nodes.get(comment.parent_id) : undefined;
    if (parent && parent !== node) parent.replies.push(node);
    else roots.push(node);
  }

  const byOldest = (a: CommentThread<T>, b: CommentThread<T>) =>
    a.comment.created_at.localeCompare(b.comment.created_at);
  for (const node of nodes.values()) node.replies.sort(byOldest);
  roots.sort((a, b) => byOldest(b, a));

  return roots;
}

/** Replies past this many fold behind "Show earlier replies". */
export const FOLD_REPLIES_OVER = 3;
/** How many of the latest replies stay visible while the rest are folded. */
export const LATEST_REPLIES_SHOWN = 2;

/**
 * The replies to show under a comment: all of them when there are few or the
 * reader unfolded them, otherwise the latest two. A reply someone is editing
 * or answering is never folded away from under them.
 */
export function visibleReplies<T extends ThreadedComment>(
  replies: CommentThread<T>[],
  expanded: boolean,
  activeId?: string,
) {
  if (expanded || replies.length <= FOLD_REPLIES_OVER)
    return { shown: replies, hidden: 0 };
  let start = replies.length - LATEST_REPLIES_SHOWN;
  const contains = (thread: CommentThread<T>): boolean =>
    thread.comment.id === activeId || thread.replies.some(contains);
  if (activeId) {
    const activeIndex = replies.findIndex(contains);
    if (activeIndex >= 0) start = Math.min(start, activeIndex);
  }
  return { shown: replies.slice(start), hidden: start };
}
