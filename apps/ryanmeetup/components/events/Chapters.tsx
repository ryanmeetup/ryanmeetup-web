// Components
import NextLink from "next/link";
import NextImage from "next/image";
import { Heading, Text } from "@ryanmeetup/ui";

const Chapters = () => {
  return (
    <NextLink href="/chapters" className="group">
      <div className="timing flex h-full min-h-96 flex-col items-center justify-center rounded-2xl border border-white/10 shadow-xl hover:scale-102 hover:border-white">
        <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl bg-center">
          <div className="h-96 w-full brightness-30 md:h-full">
            <NextImage
              src={"/group-photos/ryanroundup.png"}
              alt="Check out Ryan Meetup Local Chapters"
              fill
              style={{ objectFit: "cover" }}
            />
          </div>
          <div className="absolute inset-x-0 flex w-full flex-col items-center justify-center px-8 text-center text-xs leading-4 text-white">
            <Heading className="text-3xl text-white" size="h2">
              Ryan Meetup Chapters
            </Heading>
            <Text className="mt-4 text-xl text-white">
              We&apos;re expanding the Ryan Meetup!
            </Text>
            <Text className="mt-4 text-xl text-white">
              Check out our local chapters and join the community in your city.
            </Text>
            <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/10 px-5 py-2 text-xs font-semibold text-white transition group-hover:bg-white group-hover:text-black">
              Explore chapters
            </div>
          </div>
        </div>
      </div>
    </NextLink>
  );
};

export { Chapters };
