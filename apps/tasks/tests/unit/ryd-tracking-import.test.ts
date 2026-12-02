import { describe, expect, it } from "vitest";
import {
  matchRydTracking,
  parseRydTrackingCsv,
  rydShipDate,
  type RydShippedOrder,
} from "@/lib/ryd/tracking-import";

const HEADER =
  "Recipient,Company,Tracking Number,Status,Error Message,Ship Date,City,State,Carrier,Service,Order ID";

function csv(...rows: string[]) {
  return [HEADER, ...rows].join("\n");
}

function order(
  orderId: string,
  name: string,
  location: string,
  extra: Partial<RydShippedOrder> = {},
): RydShippedOrder {
  return {
    orderId,
    salesOrder: "",
    name,
    cardName: "",
    location,
    stage: "done",
    tracking: null,
    ...extra,
  };
}

function labels(text: string) {
  const parsed = parseRydTrackingCsv(text);
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed;
}

describe("parseRydTrackingCsv", () => {
  it("reads purchased labels and explains rows without one", () => {
    const parsed = labels(
      csv(
        "Ryan Wright,,1ZXG9979YW55778590,Purchased,,11/30/26,Wayne,MI,UPS,UPS Ground Saver®,",
        "Ryan Tsui,,,Invalid,BC is not a valid US state,,Coquitlam,BC,,,",
        "Ryan Void,,1ZXG9979YW00000001,Voided,,11/30/26,Austin,TX,UPS,,",
        "Ryan Again,,1zxg 9979 yw55 778590,Purchased,,11/30/26,Wayne,MI,UPS,,",
        "Ryan Mail,,9400111899223197428490,Purchased,,2026-12-01,Erie,CO,,,",
        "Ryan Pigeon,,ABCDEFGH12,Purchased,,,Erie,CO,Pigeon Post,,",
        ",,,,,,,,,,",
      ),
    );
    expect(parsed.labels).toEqual([
      {
        row: 1,
        recipient: "Ryan Wright",
        city: "Wayne",
        state: "MI",
        orderRef: "",
        tracking: {
          carrier: "ups",
          number: "1ZXG9979YW55778590",
          service: "UPS Ground Saver®",
          shippedOn: "2026-11-30",
        },
      },
      expect.objectContaining({
        recipient: "Ryan Mail",
        tracking: expect.objectContaining({
          carrier: "usps",
          shippedOn: "2026-12-01",
        }),
      }),
    ]);
    expect(parsed.skipped).toEqual([
      { row: 2, recipient: "Ryan Tsui", reason: "BC is not a valid US state" },
      { row: 3, recipient: "Ryan Void", reason: "The label is voided." },
      {
        row: 4,
        recipient: "Ryan Again",
        reason: "1ZXG9979YW55778590 is repeated in this file.",
      },
      {
        row: 6,
        recipient: "Ryan Pigeon",
        reason: "Pigeon Post isn't a carrier RY-D can link to.",
      },
    ]);
  });

  it("refuses a file without the columns it needs", () => {
    expect(parseRydTrackingCsv("Name,Address\nRyan,1 Main St")).toEqual({
      ok: false,
      error: expect.stringContaining("Tracking Number"),
    });
  });

  it("reads ship dates without trusting impossible ones", () => {
    expect(rydShipDate("11/30/26 9:27 AM CST")).toBe("2026-11-30");
    expect(rydShipDate("2/3/2027")).toBe("2027-02-03");
    expect(rydShipDate("2/30/2027")).toBeNull();
    expect(rydShipDate("soon")).toBeNull();
  });
});

describe("matchRydTracking", () => {
  const orders = [
    order("1", "Ryan Johnson", "Richfield, MN"),
    order("2", "Ryan Johnson", "Coeur d'Alene, Idaho"),
    order("3", "Jamie Perez", "Minneapolis, MN", { cardName: "Ryan Pérez" }),
    order("4", "John Ryan Taylor", "Honolulu, HI", { cardName: "Ryan Taylor" }),
    order("5", "Ryan Bell", "Beverly Hills, MI"),
    order("6", "Ryan Bell", "Beverly Hills, MI"),
    order("7", "Ryan O'Shea", "Canandaigua, NY", {
      tracking: {
        carrier: "ups",
        number: "1ZXG9979YW64416838",
        service: null,
        shippedOn: null,
      },
    }),
    order("8", "Ryan Fox", "Louisville, KY", { salesOrder: "607227" }),
  ];

  function match(...rows: string[]) {
    return matchRydTracking(labels(csv(...rows)).labels, orders).map(
      ({ kind, orderId, candidates, reason }) => ({
        kind,
        orderId,
        candidates,
        reason,
      }),
    );
  }

  it("matches by billing or card name, accents and case aside", () => {
    for (const recipient of ["JAMIE PEREZ", "Ryan Perez"])
      expect(
        match(
          `${recipient},,1ZXG9979YW00050334,Purchased,,,Minneapolis,MN,UPS,,`,
        ),
      ).toEqual([expect.objectContaining({ kind: "matched", orderId: "3" })]);
    expect(
      match("Ryan Taylor,,1ZXG9979YW77337248,Purchased,,,Austin,TX,UPS,,"),
    ).toEqual([
      expect.objectContaining({
        kind: "matched",
        orderId: "4",
        reason: "Same name",
      }),
    ]);
  });

  it("settles a repeated name by the card's city or state", () => {
    expect(
      match(
        "Ryan Johnson,,1ZXG9979YW61618152,Purchased,,,Richfield,MN,UPS,,",
        "Ryan Johnson,,1ZXG9979YW23209148,Purchased,,,Coeur D Alene,ID,UPS,,",
      ),
    ).toEqual([
      expect.objectContaining({
        kind: "matched",
        orderId: "1",
        candidates: ["1", "2"],
        reason: "Same name and location",
      }),
      expect.objectContaining({ kind: "matched", orderId: "2" }),
    ]);
  });

  it("leaves a name it can't settle for a person", () => {
    expect(
      match("Ryan Bell,,1ZXG9979YW90876800,Purchased,,,Beverly Hills,MI,UPS,,"),
    ).toEqual([
      {
        kind: "ambiguous",
        orderId: null,
        candidates: ["5", "6"],
        reason: "2 shipped orders have this name",
      },
    ]);
    expect(
      match("Ryan Nobody,,1ZXG9979YW90876801,Purchased,,,Austin,TX,UPS,,"),
    ).toEqual([expect.objectContaining({ kind: "unmatched", candidates: [] })]);
  });

  it("prefers the order number, then an order already holding the label", () => {
    expect(
      match(
        "Someone Else,,1ZXG9979YW66075702,Purchased,,,Louisville,KY,UPS,,#607227",
        "Ryan O'Shea,,1ZXG9979YW64416838,Purchased,,,Canandaigua,NY,UPS,,",
      ),
    ).toEqual([
      expect.objectContaining({
        orderId: "8",
        reason: "Order number on the label",
      }),
      expect.objectContaining({
        orderId: "7",
        reason: "Already has this tracking number",
      }),
    ]);
  });

  it("never lets two labels claim one order", () => {
    expect(
      match(
        "Ryan Fox,,1ZXG9979YW66075702,Purchased,,,Louisville,KY,UPS,,",
        "Ryan Fox,,1ZXG9979YW66075703,Purchased,,,Louisville,KY,UPS,,",
      ).map(({ kind, reason }) => ({ kind, reason })),
    ).toEqual([
      {
        kind: "ambiguous",
        reason: "Another label in this file matches the same order",
      },
      {
        kind: "ambiguous",
        reason: "Another label in this file matches the same order",
      },
    ]);
  });
});
