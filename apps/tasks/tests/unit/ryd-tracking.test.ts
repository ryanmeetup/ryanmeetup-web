import { describe, expect, it } from "vitest";
import { rydTrackingFrom, rydTrackingUrl } from "@/lib/ryd/tracking";
import { rydTrackingDetail } from "@/components/ryd/RydTrackingLink";

describe("RY-D tracking", () => {
  it("links each carrier to its public tracking page", () => {
    expect(
      rydTrackingUrl({ carrier: "ups", number: "1ZXG9979YW88337718" }),
    ).toBe("https://www.ups.com/track?tracknum=1ZXG9979YW88337718");
    expect(
      rydTrackingUrl({ carrier: "usps", number: "9400111899223197428490" }),
    ).toBe(
      "https://tools.usps.com/go/TrackConfirmAction?tLabels=9400111899223197428490",
    );
    expect(
      rydTrackingUrl({ carrier: "fedex", number: "123456789012" }),
    ).toContain("trknbr=123456789012");
    expect(rydTrackingUrl({ carrier: "dhl", number: "1234567890" })).toContain(
      "tracking-id=1234567890",
    );
  });

  it("reads stored columns and ignores an order without a label", () => {
    expect(
      rydTrackingFrom({
        tracking_carrier: "ups",
        tracking_number: "1ZXG9979YW88337718",
        tracking_service: "UPS Ground Saver®",
        shipped_on: "2026-11-30",
      }),
    ).toEqual({
      carrier: "ups",
      number: "1ZXG9979YW88337718",
      service: "UPS Ground Saver®",
      shippedOn: "2026-11-30",
    });
    expect(
      rydTrackingFrom({
        tracking_carrier: null,
        tracking_number: null,
        tracking_service: null,
        shipped_on: null,
      }),
    ).toBeNull();
    expect(
      rydTrackingFrom({
        tracking_carrier: "pigeon",
        tracking_number: "1",
        tracking_service: null,
        shipped_on: null,
      }),
    ).toBeNull();
  });

  it("describes the service and ship day without shifting the date", () => {
    expect(
      rydTrackingDetail({
        carrier: "ups",
        number: "1ZXG9979YW88337718",
        service: "UPS Ground Saver®",
        shippedOn: "2026-11-30",
      }),
    ).toBe("UPS Ground Saver® · Shipped Nov 30");
    expect(
      rydTrackingDetail({
        carrier: "ups",
        number: "1Z",
        service: null,
        shippedOn: null,
      }),
    ).toBe("");
  });
});
