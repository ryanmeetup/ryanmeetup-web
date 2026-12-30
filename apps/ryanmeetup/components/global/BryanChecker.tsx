"use client";

import { Suspense } from "react";

// Components
import { BryanModal } from "@/components/global";

// Utilities
import { usePathname, useSearchParams } from "next/navigation";
import useBryanChecker from "@/hooks/useBryanChecker";
import { isBryanCheckExempt } from "@/utils/bryan-check";

const BryanGate = () => {
  const bryanChecked = useBryanChecker();
  const pathname = usePathname();
  const topic = useSearchParams().get("topic");

  if (bryanChecked || isBryanCheckExempt(pathname, topic)) return null;

  return <BryanModal />;
};

// Reading the query string needs a Suspense boundary, or every static page
// would opt out of prerendering.
const BryanChecker = () => (
  <Suspense fallback={null}>
    <BryanGate />
  </Suspense>
);

export { BryanChecker };
