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
