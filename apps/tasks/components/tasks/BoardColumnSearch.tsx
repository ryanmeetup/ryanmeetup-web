"use client";

import { FiLoader, FiSearch, FiX } from "react-icons/fi";

export function BoardColumnSearch({
  statusName,
  query,
  setQuery,
  isPending,
}: {
  statusName: string;
  query: string;
  setQuery: (query: string) => void;
  isPending: boolean;
}) {
  return (
    <div className="relative">
      <FiSearch
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-black/70 sm:left-3 sm:text-base dark:text-white/70"
      />
      <input
        type="search"
        aria-label={`Search ${statusName} tasks`}
        aria-busy={isPending}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search by title, ID, or description..."
        className={`h-8 w-full rounded-lg border border-black/20 bg-white pl-8 text-sm text-ellipsis outline-none placeholder:text-black/70 focus:border-black/40 focus:ring-2 focus:ring-black/20 sm:h-10 sm:pl-10 dark:border-white/20 dark:bg-white/10 dark:placeholder:text-white/70 dark:focus:border-white/50 dark:focus:ring-white/20 [&::-webkit-search-cancel-button]:hidden ${isPending || query ? "pr-8 sm:pr-10" : "pr-4"}`}
      />
      {isPending && (
        <FiLoader
          aria-label={`Filtering ${statusName} tasks`}
          className="absolute top-1/2 right-2.5 -translate-y-1/2 animate-spin text-black/70 motion-reduce:animate-none sm:right-3 dark:text-white/70"
        />
      )}
      {!isPending && query && (
        <button
          type="button"
          aria-label={`Clear ${statusName} search`}
          onClick={() => setQuery("")}
          className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-sm text-black/70 hover:text-black focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none sm:right-3 dark:text-white/70 dark:hover:text-white dark:focus-visible:ring-white/30"
        >
          <FiX aria-hidden />
        </button>
      )}
    </div>
  );
}
