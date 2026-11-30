import { Suspense } from "react";

// Components
import { Layout } from "@/components/navigation";
import { Mapbox, Info } from "@/components/map";

// Types
import type { Location } from "@/lib/types";
import { buildPageMetadata } from "@/utils/metadata";

// Utilities
import { fetchLocations } from "@/actions/fetchContent";
import { getMapFixtures } from "@/lib/test-fixtures/map";

export const metadata = buildPageMetadata({
  title: "Map",
  description: "Ryan Meetup around the world.",
  canonical: "/map",
  image: {
    url: "/meta/map.png",
    width: 1355,
    height: 692,
  },
  keywords: [
    "ryan meetup world map",
    "ryan meetup worldwide",
    "ryan meetup world",
    "ryan meetup us",
    "ryan meetup england",
    "ryan meetup germany",
    "ryan meetup canada",
    "ryan meetup australia",
    "ryan meetup america",
    "ryan meetup map",
    "ryan meetup locations",
    "ryan meetup cities",
  ],
});

type MapPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

const parseBooleanParam = (
  value: string | string[] | undefined,
  fallback: boolean,
) => {
  const normalized = Array.isArray(value) ? value[0] : value;
  if (!normalized) {
    return fallback;
  }

  if (normalized === "1" || normalized === "true") {
    return true;
  }

  if (normalized === "0" || normalized === "false") {
    return false;
  }

  return fallback;
};

const MapPage = async ({ searchParams }: MapPageProps) => {
  const resolvedSearchParams = await searchParams;
  const locations =
    process.env.E2E_TESTS === "true"
      ? getMapFixtures()
      : await fetchLocations();

  const showLegend = parseBooleanParam(resolvedSearchParams?.legend, true);
  const showMeetups = parseBooleanParam(resolvedSearchParams?.meetups, true);
  const showRyans = parseBooleanParam(resolvedSearchParams?.hubs, true);
  const showNamedBusinesses = parseBooleanParam(
    resolvedSearchParams?.named,
    true,
  );
  const showOwnedBusinesses = parseBooleanParam(
    resolvedSearchParams?.owned,
    true,
  );
  const showChapters = parseBooleanParam(
    resolvedSearchParams?.chapters,
    true,
  );

  return (
    <Layout fullscreen>
      <Suspense fallback={null}>
        <Mapbox
          locations={locations as unknown as Location[]}
          showLegend={showLegend}
          initialShowMeetups={showMeetups}
          initialShowRyans={showRyans}
          initialShowNamedBusinesses={showNamedBusinesses}
          initialShowOwnedBusinesses={showOwnedBusinesses}
          initialShowChapters={showChapters}
        />
      </Suspense>
      <Info locations={locations as unknown as Location[]} />
    </Layout>
  );
};

export default MapPage;
