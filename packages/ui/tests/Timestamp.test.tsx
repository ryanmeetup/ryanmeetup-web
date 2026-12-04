import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Timestamp } from "../src/Timestamp";

describe("Timestamp", () => {
  it("keeps the day of the given time zone", () => {
    const value = "2026-08-28T02:30:00Z";
    const day = (timeZone: string) =>
      renderToStaticMarkup(
        <Timestamp value={value} format="date" timeZone={timeZone} />,
      );

    expect(day("UTC")).toContain("Aug 28, 2026");
    expect(day("America/New_York")).toContain("Aug 27, 2026");
  });

  it("gives machines an ISO time when the value is a number", () => {
    const value = Date.UTC(2026, 7, 27, 14, 30);

    expect(renderToStaticMarkup(<Timestamp value={value} />)).toContain(
      "2026-08-27T14:30:00.000Z",
    );
  });
});
