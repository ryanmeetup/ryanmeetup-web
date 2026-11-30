"use client";

import { useEffect, useMemo, useState } from "react";

// Components
import Map, { Marker, Popup } from "react-map-gl/mapbox";
import NextImage from "next/image";
import { Heading } from "@ryanmeetup/ui";
import { Legend } from "@/components/map";
import { FaMapPin as Pin } from "react-icons/fa";
import NextLink from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

// Types
import type { Location } from "@/lib/types";

// Utilities
import "mapbox-gl/dist/mapbox-gl.css";
import { convertImageUrl } from "@ryanmeetup/utils";
import { formatEventDate } from "@/utils/date";

type MapboxProps = {
  locations: Location[];
  showLegend?: boolean;
  initialShowMeetups?: boolean;
  initialShowRyans?: boolean;
  initialShowNamedBusinesses?: boolean;
  initialShowOwnedBusinesses?: boolean;
  initialShowChapters?: boolean;
};

const MAP_HEIGHT = "h-[600px] md:h-[700px]";

const FALLBACK_ICON = "/icons/map/ryanicon.png";

const ICON_BY_LOCATION_TYPE: Record<string, string> = {
  "Event Location": "/icons/map/ryanicon.png",
  "Community Event": "/icons/map/ryanicon.png",
  "Ryan Hub": "/icons/map/house.jpeg",
  "Ryan-Owned Business": "/icons/map/owned.png",
  "Ryan-Named Business": "/icons/map/ryannamed.png",
  Chapter: "/icons/map/Rchap.png",
};

const MARKER_WRAP_CLASS =
  "flex items-center justify-center rounded-full border border-black/15 bg-white shadow-md transition-transform hover:scale-110";

const convertToSlug = (city: string) => {
  const commaIndex = city.indexOf(",");
  const sanitized = (
    commaIndex === -1 ? city : city.substring(0, commaIndex)
  ).toLowerCase();

  return sanitized.trim().replaceAll(" ", "-");
};

const Mapbox = (props: MapboxProps) => {
  const {
    locations,
    showLegend = true,
    initialShowMeetups = true,
    initialShowRyans = true,
    initialShowNamedBusinesses = true,
    initialShowOwnedBusinesses = true,
    initialShowChapters = true,
  } = props;

  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  const isTestMode = process.env.NEXT_PUBLIC_E2E_TESTS === "true";
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [selectedLocation, setSelectedLocation] = useState<Location | null>(
    null,
  );
  const [showRyans, setShowRyans] = useState<boolean>(initialShowRyans);
  const [showMeetups, setShowMeetups] = useState<boolean>(initialShowMeetups);
  const [showNamedBusinesses, setShowNamedBusinesses] = useState<boolean>(
    initialShowNamedBusinesses,
  );
  const [showOwnedBusinesses, setShowOwnedBusinesses] = useState<boolean>(
    initialShowOwnedBusinesses,
  );
  const [showChapters, setShowChapters] =
    useState<boolean>(initialShowChapters);
  const [legendCollapsed, setLegendCollapsed] = useState<boolean>(false);
  const [currentZoom, setCurrentZoom] = useState<number>(3.5);

  useEffect(() => {
    if (isTestMode) {
      return;
    }

    const params = new URLSearchParams(searchParams?.toString());
    const filters = [
      ["legend", showLegend],
      ["meetups", showMeetups],
      ["hubs", showRyans],
      ["named", showNamedBusinesses],
      ["owned", showOwnedBusinesses],
      ["chapters", showChapters],
    ] as const;

    let hasChanges = false;
    filters.forEach(([key, isVisible]) => {
      if (isVisible && params.has(key)) {
        params.delete(key);
        hasChanges = true;
      } else if (!isVisible && params.get(key) !== "0") {
        params.set(key, "0");
        hasChanges = true;
      }
    });

    if (!hasChanges) {
      return;
    }

    const nextQuery = params.toString();
    const nextUrl = nextQuery ? `${pathname}?${nextQuery}` : pathname;
    window.history.replaceState(null, "", nextUrl);
  }, [
    showMeetups,
    showRyans,
    showNamedBusinesses,
    showOwnedBusinesses,
    showChapters,
    showLegend,
    pathname,
    searchParams,
    isTestMode,
  ]);

  const groupedLocations = useMemo(() => {
    return locations.reduce(
      (acc, location) => {
        switch (location.locationType) {
          case "Event Location":
          case "Community Event":
            acc.meetups.push(location);
            break;
          case "Ryan Hub":
            acc.hubs.push(location);
            break;
          case "Ryan-Named Business":
            acc.namedBusinesses.push(location);
            break;
          case "Ryan-Owned Business":
            acc.ownedBusinesses.push(location);
            break;
          case "Chapter":
            acc.chapters.push(location);
            break;
        }
        return acc;
      },
      {
        meetups: [] as Location[],
        hubs: [] as Location[],
        namedBusinesses: [] as Location[],
        ownedBusinesses: [] as Location[],
        chapters: [] as Location[],
      },
    );
  }, [locations]);

  const markerGroups = useMemo(() => {
    return [
      {
        id: "hub",
        locations: groupedLocations.hubs,
        isVisible: showRyans,
      },
      {
        id: "meetup",
        locations: groupedLocations.meetups,
        isVisible: showMeetups,
      },
      {
        id: "named-business",
        locations: groupedLocations.namedBusinesses,
        isVisible: showNamedBusinesses,
      },
      {
        id: "owned-business",
        locations: groupedLocations.ownedBusinesses,
        isVisible: showOwnedBusinesses,
      },
      {
        id: "chapter",
        locations: groupedLocations.chapters,
        isVisible: showChapters,
      },
    ].filter((group) => group.isVisible);
  }, [
    groupedLocations,
    showRyans,
    showMeetups,
    showNamedBusinesses,
    showOwnedBusinesses,
    showChapters,
  ]);

  const isBusiness =
    selectedLocation?.locationType === "Ryan-Named Business" ||
    selectedLocation?.locationType === "Ryan-Owned Business";
  const isChapter = selectedLocation?.locationType === "Chapter";

  const markerSize = useMemo(() => {
    if (currentZoom <= 2) {
      return 22;
    }

    if (currentZoom <= 2.5) {
      return 25;
    }

    if (currentZoom <= 3) {
      return 28;
    }

    if (currentZoom <= 4) {
      return 32;
    }

    return 36;
  }, [currentZoom]);

  const markerIconSize = useMemo(() => {
    return Math.max(16, Math.round(markerSize * 0.65));
  }, [markerSize]);

  const legend = showLegend ? (
    <Legend
      showMeetups={showMeetups}
      showRyans={showRyans}
      showNamedBusinesses={showNamedBusinesses}
      showOwnedBusinesses={showOwnedBusinesses}
      showChapters={showChapters}
      isCollapsed={legendCollapsed}
      onToggleCollapse={() => setLegendCollapsed((prev) => !prev)}
      setShowMeetups={setShowMeetups}
      setShowRyans={setShowRyans}
      setShowNamedBusinesses={setShowNamedBusinesses}
      setShowOwnedBusinesses={setShowOwnedBusinesses}
      setShowChapters={setShowChapters}
    />
  ) : null;

  if (isTestMode) {
    return (
      <div className={`relative w-full ${MAP_HEIGHT}`}>
        <div data-testid="map-markers" className="space-y-2 p-4">
          {markerGroups.map((group) =>
            group.locations.map((location) => (
              <div
                key={`${group.id}-${location.locationName}`}
                data-testid={`marker-${group.id}`}
              >
                {location.locationName}
              </div>
            )),
          )}
        </div>

        {legend}
      </div>
    );
  }

  return (
    <div
      className={`w-full ${MAP_HEIGHT} border-b-4 border-black/20 dark:border-white/10`}
    >
      <Map
        mapboxAccessToken={token}
        initialViewState={{
          latitude: 40,
          longitude: -100,
          zoom: 3.5,
          bearing: 0,
          pitch: 0,
        }}
        mapStyle="mapbox://styles/mapbox/streets-v9"
        onZoom={(event) => setCurrentZoom(event.viewState.zoom)}
      >
        {markerGroups.map((group) =>
          group.locations.map((location) => (
            <Marker
              key={`${group.id}-${location.locationName}`}
              latitude={location.coordinates.lat}
              longitude={location.coordinates.lon}
              onClick={(e) => {
                e.originalEvent.stopPropagation();
                setSelectedLocation(location);
              }}
            >
              <button
                type="button"
                className={MARKER_WRAP_CLASS}
                style={{ width: markerSize, height: markerSize }}
                aria-label={location.locationName ?? location.city}
              >
                <NextImage
                  src={
                    ICON_BY_LOCATION_TYPE[location.locationType] ??
                    FALLBACK_ICON
                  }
                  alt={location.locationType}
                  width={markerIconSize}
                  height={markerIconSize}
                  className="object-contain"
                />
              </button>
            </Marker>
          )),
        )}

        {selectedLocation && (
          <Popup
            latitude={selectedLocation.coordinates.lat}
            longitude={selectedLocation.coordinates.lon}
            onClose={() => setSelectedLocation(null)}
            closeButton={false}
            className="map-popup"
          >
            <div className="rounded-[20px] bg-white p-4 text-black">
              {selectedLocation.image && (
                <NextImage
                  className="mb-3 rounded-2xl"
                  src={
                    convertImageUrl(selectedLocation.image) ?? "/trophy.webp"
                  }
                  alt={selectedLocation.eventName}
                  width={180}
                  height={180}
                />
              )}

              <Heading
                className="text-base text-black"
                size="h3"
                ignoreColorMode
              >
                {isChapter
                  ? (selectedLocation.locationName ?? selectedLocation.city)
                  : isBusiness
                    ? selectedLocation.locationName
                    : (selectedLocation.eventName ?? selectedLocation.city)}
              </Heading>
              <p className="text-xs leading-relaxed tracking-wide text-black/70">
                {isChapter && (
                  <span className="mt-1 flex items-center gap-1">
                    <Pin className="fill-red-500" /> {selectedLocation.city}
                  </span>
                )}
                {isBusiness && (
                  <>
                    <span>{selectedLocation.locationType}</span>
                    <span className="mt-1 flex items-center gap-1">
                      <Pin className="fill-red-500" /> {selectedLocation.city}
                    </span>
                  </>
                )}
                {selectedLocation.eventDate && (
                  <span className="-mt-1 text-black/70">
                    {formatEventDate(selectedLocation.eventDate)} •
                  </span>
                )}{" "}
                {selectedLocation.eventName ? selectedLocation.city : ""}
              </p>
              {isChapter && (
                <NextLink
                  className="mt-4 inline-flex items-center font-sans text-sm font-semibold tracking-wide text-black transition hover:text-black/70"
                  href={`/chapters/${convertToSlug(selectedLocation.city)}`}
                >
                  View chapter
                </NextLink>
              )}
            </div>
          </Popup>
        )}

        {legend}
      </Map>
    </div>
  );
};

export { Mapbox };
