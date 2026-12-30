import { expect, test } from "@playwright/test";

import { isBryanCheckExempt } from "@/utils/bryan-check";

test("brand contacts skip the Bryan check, everyone else gets it", () => {
  expect(isBryanCheckExempt("/sponsors")).toBe(true);
  expect(isBryanCheckExempt("/sponsors/partnerships")).toBe(true);
  expect(isBryanCheckExempt("/contact", "sponsorship")).toBe(true);
  expect(isBryanCheckExempt("/goodbye")).toBe(true);

  expect(isBryanCheckExempt("/")).toBe(false);
  expect(isBryanCheckExempt("/events")).toBe(false);
  expect(isBryanCheckExempt("/contact")).toBe(false);
  expect(isBryanCheckExempt("/contact", "events")).toBe(false);
});
