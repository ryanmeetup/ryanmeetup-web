"use client";

import {
  usePagination as useSharedPagination,
  type PaginationOptions,
} from "@ryansle/shared-utils/hooks";

/** The shared pagination hook, remembering one page size across Ryan Meetup lists. */
const usePagination = (options: PaginationOptions = {}) =>
  useSharedPagination({
    storageKey: "ryanmeetup.pagination.page-size",
    ...options,
  });

export { usePagination };
export type { PaginationOptions };
