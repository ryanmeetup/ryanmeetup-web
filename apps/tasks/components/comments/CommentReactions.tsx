"use client";

import {
  DropdownMenu,
  DropdownMenuButton,
  DropdownMenuItem,
  DropdownMenuItems,
  Tooltip,
} from "@ryanmeetup/ui";
import { FiSmile } from "react-icons/fi";
import {
  groupReactions,
  REACTIONS,
  type CommentReaction,
} from "@/lib/comment-reactions";
import { profileDisplayName } from "@/lib/presentation";
import type { Profile } from "@/lib/workspace/workspace-types";

/** A comment's reactions, and the menu that adds one. */
export function CommentReactions({
  commentId,
  reactions,
  currentProfileId,
  profiles,
  onToggle,
}: {
  commentId: string;
  reactions: CommentReaction[];
  currentProfileId: string;
  profiles: Profile[];
  onToggle: (emoji: string) => void;
}) {
  return (
    <>
      <DropdownMenu>
        <DropdownMenuButton
          unstyled
          aria-label="Add a reaction"
          className="inline-flex size-7 items-center justify-center rounded-full text-black/70 transition hover:bg-black/5 hover:text-black focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none data-open:bg-black/5 dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-white dark:focus-visible:ring-white/30 dark:data-open:bg-white/10"
        >
          <FiSmile aria-hidden />
        </DropdownMenuButton>
        <DropdownMenuItems align="start" className="!w-auto !flex-row">
          {REACTIONS.map(({ emoji, name }) => (
            <DropdownMenuItem
              key={emoji}
              aria-label={name}
              className="!size-9 justify-center !p-0 !text-lg"
              onClick={() => onToggle(emoji)}
            >
              {emoji}
            </DropdownMenuItem>
          ))}
        </DropdownMenuItems>
      </DropdownMenu>
      {groupReactions(reactions, commentId).map(
        ({ emoji, name, profileIds }) => {
          const mine = profileIds.includes(currentProfileId);
          return (
            <Tooltip
              key={emoji}
              content={profileIds
                .map((id) =>
                  id === currentProfileId
                    ? "You"
                    : profileDisplayName(
                        profiles.find((profile) => profile.id === id),
                      ),
                )
                .join(", ")}
            >
              <button
                type="button"
                aria-label={`${name}, ${profileIds.length}`}
                aria-pressed={mine}
                onClick={() => onToggle(emoji)}
                className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border px-2 text-xs font-semibold transition focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none dark:focus-visible:ring-white/30 ${mine ? "border-black/50 bg-black/10 dark:border-white/50 dark:bg-white/15" : "border-black/10 hover:bg-black/5 dark:border-white/10 dark:hover:bg-white/10"}`}
              >
                <span aria-hidden>{emoji}</span>
                {profileIds.length}
              </button>
            </Tooltip>
          );
        },
      )}
    </>
  );
}
