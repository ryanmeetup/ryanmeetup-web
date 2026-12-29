import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import {
  CLICK_ZOOM,
  MIN_ZOOM,
  UNZOOMED,
  ZOOM_STEP,
  fittedSize,
  isOnImage,
  swipeStep,
  zoomImage,
  type ImageZoom,
  type Point,
} from "@/lib/tasks/image-zoom";

/** Movement under this many pixels is still a click or tap. */
const CLICK_TOLERANCE = 6;

const midpoint = ([a, b]: Point[]): Point => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
});
const distance = ([a, b]: Point[]) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Zoom, pan, and swipe for one image at a time inside a stage. Zoom belongs to
 * `imageId`, so moving to another image starts it unzoomed.
 */
export function useImageZoom({
  imageId,
  zoomable,
  onSwipe,
}: {
  imageId: string;
  zoomable: boolean;
  onSwipe: (step: -1 | 1) => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<{
    start: Point;
    /** Started on the picture, not the empty space around it. */
    onImage: boolean;
    moved: boolean;
    pinched: boolean;
  }>(null);
  const [hovering, setHovering] = useState(false);
  const [state, setState] = useState({
    imageId,
    zoom: UNZOOMED,
    animate: false,
  });
  const current = state.imageId === imageId;
  const zoom = current && zoomable ? state.zoom : UNZOOMED;

  function measure() {
    const stage = stageRef.current;
    const image = imageRef.current;
    if (!zoomable || !stage || !image?.naturalWidth) return null;
    const bounds = stage.getBoundingClientRect();
    return {
      bounds,
      fitted: fittedSize(
        { width: image.naturalWidth, height: image.naturalHeight },
        bounds,
      ),
      fromCenter: (point: Point): Point => ({
        x: point.x - bounds.left - bounds.width / 2,
        y: point.y - bounds.top - bounds.height / 2,
      }),
    };
  }

  function onImage(point: Point) {
    const measured = measure();
    return Boolean(
      measured && isOnImage(measured.fromCenter(point), zoom, measured.fitted),
    );
  }

  /** Applies a zoom change, with points given in viewport coordinates. */
  function change(
    scaleOf: (zoom: ImageZoom) => number,
    {
      from,
      to = from,
      animate = false,
    }: Partial<Record<"from" | "to", Point>> & {
      animate?: boolean;
    } = {},
  ) {
    const measured = measure();
    if (!measured) return;
    const { bounds, fitted, fromCenter } = measured;
    setState((previous) => {
      const base = previous.imageId === imageId ? previous.zoom : UNZOOMED;
      return {
        imageId,
        animate,
        zoom: zoomImage(
          base,
          scaleOf(base),
          fitted,
          bounds,
          from && fromCenter(from),
          to && fromCenter(to),
        ),
      };
    });
  }

  const onWheel = useEffectEvent((event: WheelEvent) => {
    // A trackpad pinch arrives as a wheel event with Control held.
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
      const point = { x: event.clientX, y: event.clientY };
      if (onImage(point))
        change(({ scale }) => scale * Math.exp(-event.deltaY * 0.01), {
          from: point,
        });
    } else if (zoom.scale > MIN_ZOOM) {
      event.preventDefault();
      change(({ scale }) => scale, {
        from: { x: event.clientX, y: event.clientY },
        to: {
          x: event.clientX - event.deltaX,
          y: event.clientY - event.deltaY,
        },
      });
    }
  });

  const onResize = useEffectEvent(() => change(({ scale }) => scale));

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    // React listens for wheel passively, which cannot stop the browser's zoom.
    const handleWheel = (event: WheelEvent) => onWheel(event);
    stage.addEventListener("wheel", handleWheel, { passive: false });
    const observer = new ResizeObserver(() => onResize());
    observer.observe(stage);
    return () => {
      stage.removeEventListener("wheel", handleWheel);
      observer.disconnect();
    };
  }, []);

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const point = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, point);
    if (pointers.current.size === 1)
      gesture.current = {
        start: point,
        onImage: onImage(point),
        moved: false,
        pinched: false,
      };
    else if (gesture.current && pointers.current.size === 2) {
      gesture.current.pinched = true;
      gesture.current.onImage = onImage(
        midpoint([...pointers.current.values()]),
      );
    }
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    setHovering(onImage({ x: event.clientX, y: event.clientY }));
    const active = gesture.current;
    const last = pointers.current.get(event.pointerId);
    if (!active || !last) return;
    const point = { x: event.clientX, y: event.clientY };
    const before = [...pointers.current.values()];
    pointers.current.set(event.pointerId, point);
    const after = [...pointers.current.values()];

    if (after.length === 2) {
      if (!active.onImage) return;
      const ratio = distance(after) / Math.max(1, distance(before));
      change(({ scale }) => scale * ratio, {
        from: midpoint(before),
        to: midpoint(after),
      });
      return;
    }
    if (after.length > 2) return;
    if (!active.moved && distance([active.start, point]) < CLICK_TOLERANCE)
      return;
    active.moved = true;
    if (active.onImage && zoom.scale > MIN_ZOOM)
      change(({ scale }) => scale, { from: last, to: point });
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    const active = gesture.current;
    if (!pointers.current.delete(event.pointerId) || !active) return;
    if (pointers.current.size > 0) return;
    gesture.current = null;
    if (active.pinched) return;
    const point = { x: event.clientX, y: event.clientY };
    if (!active.moved) {
      if (!active.onImage) return;
      change(({ scale }) => (scale > MIN_ZOOM ? MIN_ZOOM : CLICK_ZOOM), {
        from: point,
        animate: true,
      });
    } else if (event.pointerType !== "mouse" && zoom.scale === MIN_ZOOM) {
      const step = swipeStep(active.start, point);
      if (step) onSwipe(step);
    }
  }

  function onPointerCancel(event: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size === 0) gesture.current = null;
  }

  return {
    stageRef,
    imageRef,
    zoom,
    hovering: hovering && zoomable,
    animate: current && state.animate,
    zoomIn: () => change(({ scale }) => scale * ZOOM_STEP, { animate: true }),
    zoomOut: () => change(({ scale }) => scale / ZOOM_STEP, { animate: true }),
    reset: () => change(() => MIN_ZOOM, { animate: true }),
    stageHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
    },
  };
}
