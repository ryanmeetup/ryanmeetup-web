export type Point = { x: number; y: number };
export type Size = { width: number; height: number };
/** How far an image is scaled, and moved from the center of its stage. */
export type ImageZoom = Point & { scale: number };

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 6;
/** What a click on an unzoomed image zooms to. */
export const CLICK_ZOOM = 2.5;
export const ZOOM_STEP = 1.5;
export const UNZOOMED: ImageZoom = { scale: MIN_ZOOM, x: 0, y: 0 };

/** The size an image takes when it is contained in the stage. */
export function fittedSize(image: Size, stage: Size): Size {
  if (!image.width || !image.height) return stage;
  const ratio = Math.min(
    stage.width / image.width,
    stage.height / image.height,
  );
  return { width: image.width * ratio, height: image.height * ratio };
}

function clamp(value: number, limit: number) {
  return Math.min(limit, Math.max(-limit, value));
}

/** Keeps the image covering the stage, so it can never be dragged out of view. */
function withinStage(zoom: ImageZoom, fitted: Size, stage: Size): ImageZoom {
  return {
    scale: zoom.scale,
    x: clamp(
      zoom.x,
      Math.max(0, (fitted.width * zoom.scale - stage.width) / 2),
    ),
    y: clamp(
      zoom.y,
      Math.max(0, (fitted.height * zoom.scale - stage.height) / 2),
    ),
  };
}

/**
 * Scales the image while the spot under `from` ends up under `to`. Both are
 * measured from the stage's center. They differ only while a pinch also moves.
 */
export function zoomImage(
  zoom: ImageZoom,
  scale: number,
  fitted: Size,
  stage: Size,
  from: Point = { x: 0, y: 0 },
  to: Point = from,
): ImageZoom {
  const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, scale));
  if (next === MIN_ZOOM) return UNZOOMED;
  const ratio = next / zoom.scale;
  return withinStage(
    {
      scale: next,
      x: to.x - (from.x - zoom.x) * ratio,
      y: to.y - (from.y - zoom.y) * ratio,
    },
    fitted,
    stage,
  );
}

/** Whether a point, measured from the stage's center, is on the picture itself. */
export function isOnImage(point: Point, zoom: ImageZoom, fitted: Size) {
  return (
    Math.abs(point.x - zoom.x) <= (fitted.width * zoom.scale) / 2 &&
    Math.abs(point.y - zoom.y) <= (fitted.height * zoom.scale) / 2
  );
}

const SWIPE_DISTANCE = 48;

/** The step a finished drag asks for: 1 for next, -1 for previous, 0 for neither. */
export function swipeStep(start: Point, end: Point): -1 | 0 | 1 {
  const x = end.x - start.x;
  const y = end.y - start.y;
  if (Math.abs(x) < SWIPE_DISTANCE || Math.abs(x) < Math.abs(y) * 1.5) return 0;
  return x < 0 ? 1 : -1;
}
