"use client";

import type { ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { QueryParamsProvider } from "@ryansle/shared-utils/hooks";

/**
 * Lets the server apply the search, filters, and page in the URL, so a list
 * doesn't arrive unfiltered and jump. Only for pages rendered per request; a
 * static page has no query string on the server and fails to build with this.
 */
const RequestQueryParams = ({ children }: { children: ReactNode }) => (
  <QueryParamsProvider search={useSearchParams().toString()}>
    {children}
  </QueryParamsProvider>
);

export { RequestQueryParams };
