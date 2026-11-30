// Components
import NextLink from "next/link";
import NextImage from "next/image";
import { Heading } from "@ryanmeetup/ui";
import { UpcomingEventRibbon } from "./UpcomingEventRibbon";

// Utilities
import { RyanChapter } from "@/lib/types";
import { convertImageUrl } from "@ryanmeetup/utils";

type ChapterTileProps = {
  chapter: RyanChapter;
  showBanner?: boolean;
};

const ChapterTile = (props: ChapterTileProps) => {
  const { city, slug, state, coverImage } = props.chapter;
  const { showBanner = false } = props;

  return (
    <NextLink href={`/chapters/${slug}`} className="group">
      <div className="timing relative flex h-52 flex-col items-center justify-center overflow-hidden rounded-2xl border border-black/15 bg-amber-50/80 shadow-sm backdrop-blur transition hover:-translate-y-1 hover:border-black/30 sm:h-72 dark:border-white/10 dark:bg-white/5 dark:hover:border-white/40">
        {showBanner && (
          <div className="absolute top-6 -left-[62px] z-10 -rotate-45 lg:top-12 lg:-left-[40px]">
            <UpcomingEventRibbon />
          </div>
        )}
        <div className="relative flex h-56 w-full items-center justify-center overflow-hidden rounded-2xl bg-center sm:h-80">
          <div className="h-full w-full brightness-30 transition group-hover:brightness-50">
            <NextImage
              src={
                convertImageUrl(coverImage) ?? "/group-photos/ryanroundup.png"
              }
              alt={`${city} Chapter`}
              fill
              style={{ objectFit: "cover" }}
            />
          </div>
          <div className="absolute inset-x-0 flex w-full flex-col items-center justify-center text-center text-xs leading-4 text-white sm:px-8 xl:px-6">
            <Heading className="text-lg text-white sm:text-3xl" size="h2">
              {city}
            </Heading>
            <Heading className="text-base text-white sm:text-xl" size="h3">
              {state}
            </Heading>
          </div>
        </div>
      </div>
    </NextLink>
  );
};

export { ChapterTile };
