// Components
import { Layout } from "@/components/navigation";
import { Breadcrumbs } from "@ryanmeetup/ui";
import { PageNotFound } from "@/components/global";
import { ChapterInfo, ChapterUpdatesForm } from "@/components/chapters";
import { RequestQueryParams } from "@ryanmeetup/hooks";
import { EventsContainer } from "@/components/events";
import { FaCity as City } from "react-icons/fa";
import { MdGroup as Group } from "react-icons/md";

// Types
import type { RyanChapter, RyanEvent, ContentfulImage } from "@/lib/types";
import { buildPageMetadata } from "@/utils/metadata";

// Utilities
import {
  fetchChapters,
  fetchEvents,
  fetchSingleChapter,
} from "@/actions/fetchContent";
import { convertImageUrl, convertSlug } from "@ryanmeetup/utils";
import { getChapterSlugFixture } from "@/lib/test-fixtures/chapters";

const isContentfulImage = (value: unknown): value is ContentfulImage => {
  return (
    typeof value === "object" &&
    value !== null &&
    "fields" in value &&
    typeof value.fields === "object" &&
    value.fields !== null &&
    "file" in value.fields
  );
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const resolvedParams = await params;
  const fixture =
    process.env.E2E_TESTS === "true"
      ? getChapterSlugFixture(resolvedParams.slug)
      : null;
  const content =
    fixture?.chapter ?? (await fetchSingleChapter(resolvedParams.slug));

  if (content) {
    const { city, state, seoImage } = content;
    const chapterImageUrl = isContentfulImage(seoImage)
      ? (convertImageUrl(seoImage) ?? "/meta/chapters.jpg")
      : "/meta/chapters.jpg";
    const chapterImageSize = isContentfulImage(seoImage)
      ? seoImage.fields.file.details.image
      : null;

    return buildPageMetadata({
      title: `${city} Chapter`,
      description: `Keep up to date with Ryan Meetups in ${city}, ${state}.`,
      canonical: `/chapters/${resolvedParams.slug}`,
      image: {
        url: chapterImageUrl,
        width: chapterImageSize?.width ?? 4112,
        height: chapterImageSize?.height ?? 2324,
        alt: `${city} chapter photo`,
      },
      keywords: [
        "ryan meetup",
        `ryan meetup ${city}`,
        `ryan meetup ${state}`,
        "ryan meetup chapter",
        `ryan meetup ${city} events`,
        `ryan meetup ${city} chapter`,
      ],
    });
  }
}

const ChapterPage = async ({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ fixture?: string }>;
}) => {
  const resolvedParams = await params;
  const resolvedSearchParams = await searchParams;
  const fixture =
    process.env.E2E_TESTS === "true"
      ? getChapterSlugFixture(
          resolvedParams.slug,
          resolvedSearchParams?.fixture,
        )
      : null;
  const content =
    fixture?.chapter ?? (await fetchSingleChapter(resolvedParams.slug));
  const events = fixture?.events ?? (await fetchEvents());
  // The page's own chapter always heads the list, even if the chapter list
  // is cached from before it went active.
  const followableChapters = content?.active
    ? [
        { city: content.city as string, slug: resolvedParams.slug },
        ...((await fetchChapters()) as RyanChapter[])
          .filter(
            (chapter) => chapter.active && chapter.slug !== resolvedParams.slug,
          )
          .map(({ city, slug }) => ({ city, slug })),
      ].sort((a, b) => a.city.localeCompare(b.city))
    : [];

  const {
    chapterLeads: leaders,
    city,
    instagram,
    avatar,
    active: isActive,
    whatsAppLink,
  } = content || {};

  const iconStyle = "mr-2 fill-black h-4 w-4 shrink-0 dark:fill-white";

  const breadcrumbs = [
    {
      icon: <Group className={iconStyle} />,
      href: "/chapters",
      title: "Chapters",
    },
    {
      icon: <City className={iconStyle} />,
      href: `/chapters/${resolvedParams.slug}`,
      title: city as string,
    },
  ];

  return (
    <Layout>
      {content ? (
        <div className="flex flex-wrap">
          {/* LEFT PANEL (Sticky) */}
          <div className="w-full px-4 md:w-1/2 xl:w-1/3">
            <Breadcrumbs className="flex sm:hidden" crumbs={breadcrumbs} />
            <div className="sticky top-28">
              <ChapterInfo
                leaders={leaders as string[]}
                instagram={instagram as string}
                avatar={avatar as ContentfulImage}
                city={city as string}
                isActive={isActive as boolean}
                whatsApp={whatsAppLink as string}
              />
            </div>
          </div>

          {/* RIGHT PANEL (Scrollable) */}
          <div className="flex-1 p-4">
            <Breadcrumbs className="mb-1 hidden sm:flex" crumbs={breadcrumbs} />

            <div className="space-y-4">
              {isActive && (
                <ChapterUpdatesForm
                  chapters={followableChapters}
                  chapter={{
                    city: city as string,
                    slug: resolvedParams.slug,
                  }}
                />
              )}
              <RequestQueryParams>
                <EventsContainer
                  events={events as unknown as RyanEvent[]}
                  eventType={convertSlug(resolvedParams.slug)}
                  showUpcomingSection
                  showChapters={false}
                  showSearch={false}
                />
              </RequestQueryParams>
            </div>
          </div>
        </div>
      ) : (
        <PageNotFound />
      )}
    </Layout>
  );
};

export default ChapterPage;
