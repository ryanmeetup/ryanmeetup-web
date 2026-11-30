"use client";

import { useCallback, useMemo, useEffect, useRef } from "react";
import type { ReactNode } from "react";

// Components
import { EmptyState, Pagination, SegmentedControl } from "@ryanmeetup/ui";
import { UpcomingEventsList } from "@/components/events";
import { EventsEmptyTable } from "@/components/events/EventsEmptyTable";
import {
  FaGrip as DetailsIcon,
  FaListUl as SummaryIcon,
} from "react-icons/fa6";

// Utilities
import { getEventEmptyMessage, getSortedEventsByView } from "@/utils/events";
import { formatEventCount } from "@/utils/date";
import type { RyanEvent } from "@/lib/types";
import { usePagination, useQueryParamState } from "@ryanmeetup/hooks";

type EventsListPagerProps = {
  events: RyanEvent[];
  view?: "upcoming" | "past";
  /** Page size choices; the first is the default unless `defaultPerPage` names another. */
  perPageOptions?: number[];
  defaultPerPage?: number;
  breadcrumbNode?: ReactNode;
  listTitle?: string;
  ctaLabel?: string;
  sortOrder?: "asc" | "desc";
  emptyStateVariant?: "text" | "table";
  showDisplayModeSwitch?: boolean;
  defaultDisplayMode?: "summary" | "details";
  resetKey?: string | number;
};

const DEFAULT_PER_PAGE_OPTIONS = [5, 10, 25];

const EventsListPager = (props: EventsListPagerProps) => {
  const {
    events,
    view = "upcoming",
    perPageOptions = DEFAULT_PER_PAGE_OPTIONS,
    defaultPerPage,
    breadcrumbNode,
    listTitle,
    ctaLabel,
    sortOrder,
    emptyStateVariant = "text",
    showDisplayModeSwitch = false,
    defaultDisplayMode = "summary",
    resetKey,
  } = props;

  // The shared list pagination keeps the page and size in `page` and `perPage`, as these links always have.
  const {
    page,
    pageSize: perPage,
    setPage,
    setPageSize,
  } = usePagination({
    pageParam: "page",
    pageSizeParam: "perPage",
    defaultPageSize: defaultPerPage ?? perPageOptions[0],
    pageSizeOptions: perPageOptions,
    storageKey: null,
  });
  const [displayModeParam, setDisplayModeParam] = useQueryParamState(
    "view",
    defaultDisplayMode,
  );
  const displayMode = displayModeParam === "details" ? "details" : "summary";
  const setDisplayMode = useCallback(
    (next: "summary" | "details") => setDisplayModeParam(next),
    [setDisplayModeParam],
  );
  const previousResetKey = useRef(resetKey);

  const sortedEvents = useMemo(
    () => getSortedEventsByView(events, view, sortOrder),
    [events, sortOrder, view],
  );

  const totalPages = Math.max(1, Math.ceil(sortedEvents.length / perPage));
  const currentPage = Math.min(page, totalPages);
  const pagedItems = sortedEvents.slice(
    (currentPage - 1) * perPage,
    currentPage * perPage,
  );
  // One page at the smallest size needs no paging controls.
  const showPagination = sortedEvents.length > Math.min(...perPageOptions);

  useEffect(() => {
    if (previousResetKey.current !== resetKey) {
      previousResetKey.current = resetKey;
      setPage(1);
    }
  }, [resetKey, setPage]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, setPage, totalPages]);

  const resolvedTitle =
    listTitle ?? (view === "upcoming" ? "Upcoming Events" : "Past Events");
  const resolvedCta = ctaLabel ?? (view === "upcoming" ? "RSVP" : "View event");
  const emptyMessage = getEventEmptyMessage(view);
  const displayModeSwitch = showDisplayModeSwitch ? (
    <SegmentedControl
      aria-label="Event view"
      variant="pill"
      options={[
        {
          value: "summary",
          label: "Summary",
          icon: <SummaryIcon aria-hidden />,
        },
        {
          value: "details",
          label: "Details",
          icon: <DetailsIcon aria-hidden />,
        },
      ]}
      value={displayMode}
      onChange={setDisplayMode}
    />
  ) : null;
  return (
    <div className="space-y-4">
      {breadcrumbNode ? (
        <div className="flex items-center">{breadcrumbNode}</div>
      ) : null}

      {sortedEvents.length === 0 ? (
        emptyStateVariant === "table" ? (
          <EventsEmptyTable
            title={resolvedTitle}
            countLabel={formatEventCount(0)}
            message={emptyMessage}
          />
        ) : (
          <EmptyState message={emptyMessage} />
        )
      ) : (
        <UpcomingEventsList
          events={pagedItems}
          title={resolvedTitle}
          sortOrder={sortOrder ?? (view === "upcoming" ? "asc" : "desc")}
          ctaLabel={resolvedCta}
          displayMode={displayMode}
          headerAction={displayModeSwitch}
        />
      )}

      {showPagination && (
        <Pagination
          page={currentPage}
          pageSize={perPage}
          totalCount={sortedEvents.length}
          pageSizeOptions={perPageOptions}
          itemLabel="events"
          itemLabelSingular="event"
          pageSizeLabel="Per page"
          inset={false}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      )}
    </div>
  );
};

export { EventsListPager };
