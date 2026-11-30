"use client";

import { StoreError } from "@/components/StoreError";

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return <StoreError error={error} retry={retry} />;
}
