import { describe, expect, it } from "vitest";
import { nextPendingReviewId } from "@/lib/ryd/review-navigation";

const pending = (orderId: string) => ({
  orderId,
  status: "pending" as const,
  sentToFulfillment: false,
  productionSentAt: null,
});
describe("RY-D review navigation", () => {
  it("preserves the filtered list's sort order rather than storage order", () => {
    expect(
      nextPendingReviewId(["a", "c", "b"], "a", [
        pending("b"),
        pending("c"),
        pending("a"),
      ]),
    ).toBe("c");
  });
  it("skips removed, decided, and locked orders without wrapping to an earlier order", () => {
    const orders = [
      pending("a"),
      { ...pending("b"), status: "verified" as const },
      { ...pending("c"), sentToFulfillment: true },
      pending("d"),
    ];
    expect(
      nextPendingReviewId(["a", "missing", "b", "c", "d"], "a", orders),
    ).toBe("d");
    expect(nextPendingReviewId(["a", "d"], "d", orders)).toBeNull();
    expect(nextPendingReviewId(["a", "d"], "missing", orders)).toBeNull();
  });
  it("stays inside the opening filter even when other pending orders exist", () => {
    expect(
      nextPendingReviewId(["a"], "a", [pending("a"), pending("outside")]),
    ).toBeNull();
  });
});
