"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { useQueryParamState } from "./useQueryParamState";

type DebouncedQueryParamOptions = {
  /** Null keeps the debounced value local to a picker instead of the URL. */
  queryParam?: string | null;
  debounceMs?: number;
  /** The field's starting text when the URL has no value, such as a legacy parameter. */
  initialValue?: string;
  /**
   * The URL value for what is typed, or null to hold the URL where it is
   * while the input is incomplete (a half-typed zip code, say).
   */
  toUrlValue?: (input: string) => string | null;
  /** Runs whenever a new value reaches the URL, for example to reset paging. */
  onCommit?: (value: string) => void;
};

const identity = (input: string) => input;

/**
 * The shared search-box state: the input updates on every keystroke, the URL
 * follows once typing pauses, and the input follows the URL when it changes
 * elsewhere (back button, a shared link, Clear filters). `isPending` is true
 * while the URL lags the input, so results can show the pending state.
 */
const useDebouncedQueryParam = (options: DebouncedQueryParamOptions = {}) => {
  const {
    queryParam = "q",
    debounceMs = 300,
    initialValue = "",
    toUrlValue = identity,
    onCommit,
  } = options;
  const [urlQuery, setUrlQuery] = useQueryParamState(queryParam);
  const [query, setQuery] = useState(urlQuery || initialValue);

  // Adjusted during render rather than in an effect, so the input never paints
  // a frame behind the URL. What is mid-way through being typed is kept when
  // it already stands for the new URL value.
  const [syncedUrlQuery, setSyncedUrlQuery] = useState(urlQuery);
  if (syncedUrlQuery !== urlQuery) {
    setSyncedUrlQuery(urlQuery);
    if (toUrlValue(query) !== urlQuery) setQuery(urlQuery);
  }

  const next = toUrlValue(query);

  const publish = useEffectEvent((value: string) => {
    setUrlQuery(value);
    onCommit?.(value);
  });

  useEffect(() => {
    if (next === null || next === urlQuery) return;

    const timer = window.setTimeout(() => publish(next), debounceMs);
    return () => window.clearTimeout(timer);
  }, [debounceMs, next, urlQuery]);

  /** Sets the input and sends it to the URL now, as a submit or clear does. */
  const commit = (value: string = query) => {
    setQuery(value);
    const urlValue = toUrlValue(value);
    if (urlValue === null || urlValue === urlQuery) return;
    setUrlQuery(urlValue);
    onCommit?.(urlValue);
  };

  return {
    query,
    setQuery,
    urlQuery,
    setUrlQuery,
    commit,
    isPending: next !== null && next !== urlQuery,
  };
};

export { useDebouncedQueryParam };
export type { DebouncedQueryParamOptions };
