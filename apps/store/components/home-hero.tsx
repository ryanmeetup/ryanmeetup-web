import { Button, Heading, NameTagSticker, Text } from "@ryanmeetup/ui";
import { FiArrowRight } from "react-icons/fi";
import { HomeMarquee } from "@/components/home-marquee";
import { PhotoWall } from "@/components/photo-wall";
import type { WallTile } from "@/components/photo-wall";
import { SaleTakeoverSwitch } from "@/components/sale-takeover";

// Desktop is a six-column, two-row wall: a big landscape takes half, the portrait tile stands
// full height beside it, and three smaller landscapes fill the rest. Phones use two columns:
// the big one across the top, the portrait and two landscapes beneath, and the last tile across
// the bottom, so the copy laid over the lower wall still has photos above it. Each tile cycles
// through its own photos, so a new photo only needs adding to the tile whose shape it suits. Every
// portrait goes in the tall tile. Check orientation as displayed: some files are stored sideways
// with an EXIF rotation, so their raw pixel size reads landscape.
const WALL: WallTile[] = [
  {
    className: "col-span-2 md:col-span-3 md:row-span-2",
    sizes: "(min-width: 768px) 50vw, 100vw",
    photos: [
      {
        src: "/hero/ryan-merch-booth.jpg",
        alt: "Ryan Meetup shirts hanging above a merch table, with a volunteer in a Ryan’s Father tee",
        objectPosition: "35% 50%",
      },
      {
        src: "/hero/i-heart-ry-crewneck-pair.jpg",
        alt: "Two Ryans posing deadpan in name tags, one in an I heart RY tee and cap, the other in a Ryan Meetup crewneck holding a pool cue",
        objectPosition: "50% 30%",
      },
    ],
  },
  {
    className: "row-span-2",
    sizes: "(min-width: 768px) 17vw, 50vw",
    photos: [
      {
        src: "/hero/ryan-name-tag-tee.jpg",
        alt: "A Ryan in sunglasses and a Ryans beanie, wearing a white tee with a Hello my name is Ryan name tag",
        objectPosition: "50% 40%",
      },
      {
        src: "/hero/ryan-super-tee.jpg",
        alt: "A Ryan tearing open a dress shirt to reveal a superhero-style R logo tee",
        objectPosition: "50% 40%",
      },
      {
        src: "/hero/ryan-meetup-hoodie.jpg",
        alt: "A Ryan in sunglasses under telephone wires, wearing a black Ryan Meetup hoodie",
        objectPosition: "50% 35%",
      },
      {
        src: "/hero/ryan-ryan-ryan-cap.jpg",
        alt: "A Ryan pulling down a black cap embroidered with Ryan three times in red, yellow, and blue",
        objectPosition: "50% 30%",
      },
      {
        src: "/hero/ryans-not-a-cult-beanie.jpg",
        alt: "A Ryan with a skateboard on one shoulder, wearing a black beanie stitched with Ryans and Not a cult",
        objectPosition: "50% 40%",
      },
      {
        src: "/hero/ryan-beanie-and-cap-pair.jpg",
        alt: "Two smiling Ryans by a chain-link fence, one in a name tag tee and beanie, the other in a yellow Ryan Meetup chain tee and cap",
        objectPosition: "50% 35%",
      },
    ],
  },
  {
    className: "md:col-span-2",
    sizes: "(min-width: 768px) 33vw, 50vw",
    photos: [
      {
        src: "/hero/ryan-hammock-crewneck.jpg",
        alt: "A Ryan in red heart sunglasses lounging in a hammock in a Ryan Meetup crewneck, phone in one hand and cash in the other",
        objectPosition: "65% 50%",
      },
    ],
  },
  {
    className: "",
    sizes: "(min-width: 768px) 17vw, 50vw",
    photos: [
      {
        src: "/hero/ryan-philadelphia-tee.jpg",
        alt: "A Ryan in mirrored sunglasses showing off an It’s Always Ryan in Philadelphia tee",
      },
      {
        src: "/hero/ryan-merch-table.jpg",
        alt: "A volunteer in a Ryan’s Father tee unpacking a shirt for a shopper at the merch table",
      },
    ],
  },
  {
    // A full-width bottom row on phones, so the copy laid over the wall has photo above it.
    className: "col-span-2 md:col-span-1",
    sizes: "(min-width: 768px) 17vw, 100vw",
    photos: [
      {
        src: "/hero/ryan-family-merch-table.jpg",
        alt: "Three volunteers in Ryan’s Mother, Ryan’s Sister, and Ryan’s Father tees behind a table of Ryan Meetup shirts and hats",
      },
    ],
  },
];

// The takeover fades the merch booth behind the sale and keeps three cycling tiles beside it, so
// it still looks like the store. Its tiles come from the wall above, so a photo added there shows
// in both: every portrait in the tall tile, and every other landscape dealt between the two
// small tiles. The backdrop stays out of the tiles: one photo, one place.
const PORTRAIT_TILE = WALL[1];
const TAKEOVER_BACKDROP = WALL[0].photos[0];
const TAKEOVER_LANDSCAPES = WALL.filter((tile) => tile !== PORTRAIT_TILE)
  .flatMap((tile) => tile.photos)
  .filter((photo) => photo !== TAKEOVER_BACKDROP);
const TAKEOVER_WALL: WallTile[] = [
  { className: "row-span-2", sizes: "18vw", photos: PORTRAIT_TILE.photos },
  {
    className: "",
    sizes: "26vw",
    photos: TAKEOVER_LANDSCAPES.filter((_, index) => index % 2 === 0),
  },
  {
    className: "",
    sizes: "26vw",
    photos: TAKEOVER_LANDSCAPES.filter((_, index) => index % 2 === 1),
  },
];

/**
 * The home page opener (or the running sale's takeover, when it asks for one): community photos edge to edge, the name tag and headline set large
 * over a dark fade. Phones get the band underneath, standing in for the support and shipping
 * cards that wider screens show further down.
 */
export function HomeHero({ bandFacts }: { bandFacts: string[] }) {
  return (
    <section
      data-analytics-placement="home_hero"
      data-analytics-section="home_hero"
      aria-label="Ryan Meetup merch"
      className="relative border-b border-black/10 dark:border-white/10"
    >
      <SaleTakeoverSwitch backdrop={TAKEOVER_BACKDROP} tiles={TAKEOVER_WALL}>
        <PhotoWall
          tiles={WALL}
          className="grid grid-cols-2 grid-rows-[min(44vw,15rem)_min(36vw,12rem)_min(36vw,12rem)_min(48vw,14rem)] gap-1 bg-black md:grid-cols-6 md:grid-rows-[repeat(2,clamp(11rem,21vw,20rem))]"
        >
          {/* The fade sits under the copy: from the bottom on phones and tablets, then from the
              bottom-left corner once the buttons stack under the copy, so the right tiles stay bright. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/95 via-black/75 via-45% to-transparent to-80% md:from-black/90 md:via-black/50 md:via-35% md:to-transparent md:to-70% xl:bg-[radial-gradient(ellipse_75%_130%_at_0%_100%,rgb(0_0_0/0.92),rgb(0_0_0/0.72)_45%,rgb(0_0_0/0.3)_70%,transparent_90%)]"
          />
          <div className="absolute inset-x-0 bottom-0">
            <div className="store-container flex flex-col gap-5 py-6 sm:py-8 md:flex-row md:items-end md:justify-between md:gap-8 lg:py-10 xl:flex-col xl:items-start xl:gap-6">
              <div className="min-w-0">
                <NameTagSticker
                  sizes="(min-width: 1536px) 144px, (min-width: 1280px) 112px, (min-width: 768px) 96px, 80px"
                  className="mb-4 ml-1 w-20 sm:mb-5 md:w-24 xl:w-28 2xl:w-36"
                />
                <Heading
                  size="h1"
                  ignoreColorMode
                  className="max-w-[11ch] text-[clamp(2.5rem,11vw,3.75rem)] leading-[0.95] text-white [text-shadow:0_2px_30px_rgb(0_0_0/0.4)] md:text-6xl 2xl:text-7xl"
                >
                  Merch with your name on it.
                </Heading>
                <Text className="mt-3 max-w-md text-base text-balance !text-white sm:mt-4 sm:text-lg">
                  Shirts, hats, and everyday goods for the world’s most
                  organized first name.
                </Text>
              </div>
              {/* Phones stack the pair at full width, with the link centred under the button. */}
              <div className="flex shrink-0 flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                <Button.Link
                  href="/collections/all"
                  size="lg"
                  className="!w-full sm:!w-auto"
                  rightIcon={<FiArrowRight aria-hidden />}
                >
                  Shop all merch
                </Button.Link>
                <Button.Link
                  href="#collections"
                  size="lg"
                  variant="link"
                  className="!w-full sm:!w-auto"
                >
                  Browse collections
                </Button.Link>
              </div>
            </div>
          </div>
        </PhotoWall>
      </SaleTakeoverSwitch>
      {/* The breakpoint sits on a wrapper so it can't lose to the band's own display classes. */}
      <div className="sm:hidden">
        <HomeMarquee facts={bandFacts} />
      </div>
    </section>
  );
}
