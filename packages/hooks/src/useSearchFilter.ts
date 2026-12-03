"use client";

import { useMemo } from "react";
import { useDebouncedQueryParam } from "./useDebouncedQueryParam";

type SearchFilterOptions<T> = {
  data: T[];
  buildHaystack: (item: T) => string;
  queryParam?: string | null;
  debounceMs?: number;
};

/**
 * `useDebouncedQueryParam` plus a case-insensitive substring filter. A search
 * that needs its own matching, or holds partial input out of the URL, uses
 * `useDebouncedQueryParam` directly.
 */
const useSearchFilter = <T>(options: SearchFilterOptions<T>) => {
  const { data, buildHaystack, queryParam = "q", debounceMs = 300 } = options;
  const { query, setQuery, urlQuery, isPending } = useDebouncedQueryParam({
    queryParam,
    debounceMs,
  });

  const filtered = useMemo(() => {
    const needle = urlQuery.trim().toLowerCase();
    if (!needle) return data;
    return data.filter((item) => buildHaystack(item).includes(needle));
  }, [data, buildHaystack, urlQuery]);

  return { query, setQuery, filtered, isPending };
};

export { useSearchFilter };
export type { SearchFilterOptions };
