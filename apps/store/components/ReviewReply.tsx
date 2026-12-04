import { Timestamp } from "@ryanmeetup/ui";
import type { PublicReviewReply } from "@ryanmeetup/reviews";
import { ReviewReplyContent } from "@ryanmeetup/reviews/ui";

/** The public response belongs to the store; private staff identities are never displayed. */
export function ReviewReply({ reply }: { reply: PublicReviewReply }) {
  return (
    <ReviewReplyContent
      official
      label="Reply from Ryan Meetup"
      body={reply.body}
      className="mt-4"
      metadata={
        <Timestamp
          format="date"
          timeZone="UTC"
          value={reply.publishedAt}
          className="text-xs whitespace-nowrap text-black/70 dark:text-white/70"
        />
      }
    />
  );
}
