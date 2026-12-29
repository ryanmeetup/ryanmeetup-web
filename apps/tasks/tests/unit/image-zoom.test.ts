import { describe, expect, it } from "vitest";
import {
  MAX_ZOOM,
  UNZOOMED,
  fittedSize,
  isOnImage,
  swipeStep,
  zoomImage,
} from "@/lib/tasks/image-zoom";

const stage = { width: 800, height: 600 };
const fitted = { width: 800, height: 600 };

describe("fittedSize", () => {
  it("contains a tall image by its height", () => {
    expect(fittedSize({ width: 1000, height: 2000 }, stage)).toEqual({
      width: 300,
      height: 600,
    });
  });
});

describe("zoomImage", () => {
  it("keeps the chosen spot in place", () => {
    const point = { x: 100, y: -50 };
    const zoom = zoomImage(UNZOOMED, 2, fitted, stage, point);
    expect({
      x: point.x * zoom.scale + zoom.x,
      y: point.y * zoom.scale + zoom.y,
    }).toEqual(point);
  });

  it("stops at the image's edge when dragged too far", () => {
    const zoom = zoomImage(
      { scale: 2, x: 0, y: 0 },
      2,
      fitted,
      stage,
      { x: 0, y: 0 },
      { x: 5000, y: 0 },
    );
    expect(zoom).toEqual({ scale: 2, x: 400, y: 0 });
  });

  it("keeps an image narrower than the stage centered", () => {
    const zoom = zoomImage(
      { scale: 2, x: 0, y: 0 },
      2,
      { width: 300, height: 600 },
      stage,
      { x: 0, y: 0 },
      { x: 200, y: 0 },
    );
    expect(zoom.x).toBe(0);
  });

  it("limits zoom in both directions", () => {
    expect(zoomImage(UNZOOMED, 100, fitted, stage).scale).toBe(MAX_ZOOM);
    expect(zoomImage({ scale: 2, x: 50, y: 50 }, 0.5, fitted, stage)).toEqual(
      UNZOOMED,
    );
  });
});

describe("isOnImage", () => {
  const narrow = { width: 300, height: 600 };
  it("excludes the empty space beside a narrow image until zoom fills it", () => {
    const beside = { x: 200, y: 0 };
    expect(isOnImage({ x: 100, y: 0 }, UNZOOMED, narrow)).toBe(true);
    expect(isOnImage(beside, UNZOOMED, narrow)).toBe(false);
    expect(isOnImage(beside, { scale: 2, x: 0, y: 0 }, narrow)).toBe(true);
  });
});

describe("swipeStep", () => {
  const start = { x: 200, y: 200 };
  it("moves next on a left swipe and back on a right swipe", () => {
    expect(swipeStep(start, { x: 100, y: 210 })).toBe(1);
    expect(swipeStep(start, { x: 300, y: 190 })).toBe(-1);
  });
  it("ignores short and mostly vertical drags", () => {
    expect(swipeStep(start, { x: 170, y: 200 })).toBe(0);
    expect(swipeStep(start, { x: 140, y: 300 })).toBe(0);
  });
});
