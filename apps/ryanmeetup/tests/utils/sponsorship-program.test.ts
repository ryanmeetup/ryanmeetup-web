import { expect, test } from "@playwright/test";

import {
  getMonthlyBackerTierRank,
  monthlyBackerTiers,
} from "@/lib/sponsorship-program";

test("ranks Monthly Backer tiers by price, with unknown tiers last", () => {
  const byPrice = [...monthlyBackerTiers].sort((a, b) => b.price - a.price);
  const byRank = [...monthlyBackerTiers].sort(
    (a, b) =>
      getMonthlyBackerTierRank(b.slug) - getMonthlyBackerTierRank(a.slug),
  );
  expect(byRank).toEqual(byPrice);
  expect(getMonthlyBackerTierRank(undefined)).toBe(0);
  expect(getMonthlyBackerTierRank(byPrice.at(-1)!.slug)).toBeGreaterThan(0);
});
