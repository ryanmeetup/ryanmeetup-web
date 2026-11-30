// Components
import { Button, Card, Heading, Text } from "@ryanmeetup/ui";
import { FaArrowRight as ArrowRight } from "react-icons/fa6";

const Hero = () => {
  return (
    <section
      className="relative flex w-full overflow-hidden border-b border-gray-700 bg-center"
      style={{ height: "calc(100vh - 80px)" }}
    >
      <div className="flex h-full w-full items-center justify-center pb-32 text-3xl brightness-30">
        A VIDEO IS GOING TO GO HERE
      </div>

      <div className="absolute flex h-full w-full items-end p-4 xl:p-20">
        <div className="w-full">
          <div className="grid grid-cols-12">
            <div className="col-span-12 space-y-4 xl:col-span-6">
              <Heading className="text-display2" size="h1">
                RyanCon: the largest same name{" "}
                <span className="underline decoration-blue-500 underline-offset-8">
                  gathering of all time.
                </span>
              </Heading>

              <Text className="text-display3">
                A world record breaking event organized by Ryans, for Ryans.
                Brought to you by the Ryan Meetup.
              </Text>
            </div>

            <div className="lg:col-span-6" />
          </div>

          <div className="mt-8 grid grid-cols-2 items-end lg:mt-20">
            {/* Location, Date, Venue */}
            <Card className="inline-flex flex-col">
              <Text className="text-xs font-semibold tracking-caps-wide text-black/70 uppercase dark:text-white/70">
                Event details
              </Text>
              <div className="mt-3 flex flex-wrap space-x-16">
                <Text className="text-display4">🏙 LOCATION TBD</Text>
                <Text className="text-display4">🗓 DATE TBD</Text>
                <Text className="text-display4">📍 VENUE TBD</Text>
              </div>
            </Card>

            {/* CTA Button */}
            <div className="col-span-2 mt-8 flex items-center justify-end gap-20 lg:col-span-1 lg:mt-0">
              <Button.Link
                className="timing flex w-full items-center justify-center border bg-white p-4 font-semibold !text-black hover:scale-105 lg:w-auto"
                href="/register"
                size="md"
                rightIcon={<ArrowRight className="ml-4 fill-black" />}
              >
                Get tickets
              </Button.Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export { Hero };
