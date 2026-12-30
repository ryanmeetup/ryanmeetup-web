import {
  fetchArticles,
  fetchChapters,
  fetchEvents,
} from "@/actions/fetchContent";
import type { RyanChapter, RyanEvent } from "@/lib/types";
import { countEventsInPastYear } from "@/utils/date";

/** The reach figures Contentful can count, shared by both sponsor pages. */
const fetchReachCounts = async () => {
  const [events, chapters, articles] = await Promise.all([
    fetchEvents() as unknown as Promise<RyanEvent[]>,
    fetchChapters() as unknown as Promise<RyanChapter[]>,
    fetchArticles(),
  ]);

  return {
    activeChapters: chapters.filter((chapter) => chapter.active).length,
    eventsPastYear: countEventsInPastYear(events),
    pressFeatures: articles.length,
  };
};

export { fetchReachCounts };
