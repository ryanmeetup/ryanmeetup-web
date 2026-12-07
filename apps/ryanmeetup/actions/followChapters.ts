"use server";

import type { RyanChapter } from "@/lib/types";
import { fetchChapters } from "@/actions/fetchContent";
import { ensureTag, subscribeToTags } from "@/lib/kit";
import { chapterTagName } from "@/utils/chapter-digest";
import { SITE_URL } from "@/utils/metadata";

type FollowChaptersResult = { ok: true } | { ok: false; error: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Follow one or more active chapters' weekly emails. New addresses get Kit's
 * confirmation email before anything else is sent to them.
 */
const followChapters = async (input: {
  email: string;
  chapters: string[];
  /** Honeypot: people never see this field, so anything in it is a bot. */
  website?: string;
}): Promise<FollowChaptersResult> => {
  if (input.website) return { ok: true };

  const email = input.email.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    return { ok: false, error: "That email doesn't look right." };
  }

  const chapters = (await fetchChapters()) as RyanChapter[];
  const wanted = new Set(input.chapters);
  const cities = chapters
    .filter((chapter) => chapter.active && wanted.has(chapter.slug))
    .map((chapter) => chapter.city);
  if (cities.length === 0) {
    return { ok: false, error: "Pick at least one chapter to follow." };
  }

  try {
    const tagIds = await Promise.all(
      cities.map((city) => ensureTag(chapterTagName(city))),
    );
    await subscribeToTags({
      email,
      tagIds,
      referrer: `${SITE_URL}/chapters`,
    });
    return { ok: true };
  } catch (error) {
    console.error(
      JSON.stringify({
        event: "follow_chapters_failed",
        message: error instanceof Error ? error.message : String(error),
      }),
    );
    return {
      ok: false,
      error: "We couldn't sign you up just now. Try again in a minute.",
    };
  }
};

export { followChapters };
