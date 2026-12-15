"use client";

import {
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  ToastBar,
  Toaster,
  resolveValue,
  toast as hotToast,
  type Toast,
  type ToastOptions,
} from "react-hot-toast";
import { FiX } from "react-icons/fi";

export type ToastHostProps = {
  duration?: number;
};

/**
 * Above everything a page can stack, including the ryanmeetup mobile menu
 * (`z-[10000]`): a toast reports what just happened, so nothing should cover
 * it.
 */
const TOAST_Z_INDEX = 2147483647;

/**
 * The shape every toast shares. On a phone it spans the screen, so a message
 * and its action fit on one row instead of wrapping inside the library's
 * 350px default.
 */
const toastSurface =
  "!rounded-xl !border !px-4 !py-3 !font-semibold !shadow-xl max-sm:!w-full !max-w-md";

function DismissToastButton({ toast: t }: { toast: Toast }) {
  return (
    <button
      type="button"
      aria-label="Dismiss notification"
      onClick={() => hotToast.dismiss(t.id)}
      className="-my-1.5 -mr-2 inline-flex size-8 shrink-0 items-center justify-center self-center rounded-md text-current opacity-75 transition hover:bg-black/5 hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-current focus-visible:outline-none dark:hover:bg-white/10"
    >
      <FiX aria-hidden />
    </button>
  );
}

/** How far a toast must be dragged sideways before letting go dismisses it. */
const SWIPE_DISMISS_DISTANCE = 80;

/**
 * Lets a finger or pen fling a toast sideways to dismiss it, the gesture phones
 * teach for notifications. A mouse keeps the dismiss button, so a desktop drag
 * to select text still works.
 */
function SwipeToDismiss({ children, id }: { children: ReactNode; id: string }) {
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiping = useRef(false);

  function reset() {
    start.current = null;
    swiping.current = false;
    setDragging(false);
  }

  return (
    <div
      // Vertical scrolling stays with the page; sideways movement is the swipe.
      className={`touch-pan-y ${dragging ? "" : "transition-[transform,opacity] duration-150 motion-reduce:transition-none"}`}
      style={{
        transform: offset ? `translateX(${offset}px)` : undefined,
        opacity: offset
          ? Math.max(0.2, 1 - Math.abs(offset) / (SWIPE_DISMISS_DISTANCE * 2))
          : undefined,
      }}
      onPointerDown={(event: PointerEvent<HTMLDivElement>) => {
        if (event.pointerType === "mouse") return;
        start.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerMove={(event: PointerEvent<HTMLDivElement>) => {
        if (!start.current) return;
        const dx = event.clientX - start.current.x;
        const dy = event.clientY - start.current.y;
        if (!swiping.current) {
          if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
          // Only now, so a plain tap still reaches the button or link under it.
          swiping.current = true;
          setDragging(true);
          event.currentTarget.setPointerCapture(event.pointerId);
        }
        setOffset(dx);
      }}
      onPointerUp={() => {
        const dismissed =
          swiping.current && Math.abs(offset) >= SWIPE_DISMISS_DISTANCE;
        reset();
        if (dismissed) hotToast.dismiss(id);
        else setOffset(0);
      }}
      onPointerCancel={() => {
        reset();
        setOffset(0);
      }}
    >
      {children}
    </div>
  );
}

/**
 * Every toast carries a dismiss button, since a toast that can only time out
 * sits on top of a phone's limited screen until it does. This covers the
 * standard types; `toast.custom` skips the Toaster's renderer entirely, so it
 * is framed at creation instead (see `CustomToastFrame`).
 */
function renderToast(t: Toast) {
  const bar = (
    <ToastBar toast={t}>
      {({ icon, message }) => (
        <>
          {icon}
          {message}
          {t.type !== "loading" && <DismissToastButton toast={t} />}
        </>
      )}
    </ToastBar>
  );
  // A loading toast is waiting on work, so it is not for dismissing.
  return t.type === "loading" ? (
    bar
  ) : (
    <SwipeToDismiss id={t.id}>{bar}</SwipeToDismiss>
  );
}

/**
 * A custom toast brings its own surface, so the dismiss button is pinned to
 * its corner, and the surface's right edge is reserved so a long message never
 * runs underneath it.
 */
function CustomToastFrame({
  children,
  toast: t,
}: {
  children: ReactNode;
  toast: Toast;
}) {
  return (
    <SwipeToDismiss id={t.id}>
      <div
        className={`relative transition-opacity motion-reduce:transition-none [&>:first-child]:!pr-12 ${t.visible ? "opacity-100" : "opacity-0"}`}
      >
        {children}
        <span className="absolute top-3 right-3">
          <DismissToastButton toast={t} />
        </span>
      </div>
    </SwipeToDismiss>
  );
}

/** Nothing to subscribe to: the client-only snapshot never changes. */
const subscribeToNothing = () => () => {};

function ToastHost({ duration = 4000 }: ToastHostProps) {
  // Portalled to the end of <body> so it is a sibling of the app tree, not a
  // descendant. That keeps it above any stacking context the page creates and
  // lets a Headless UI dialog treat it as its own root container, so tapping
  // a toast's dismiss button does not close the dialog behind it.
  // False on the server and through hydration, true once the client owns the
  // tree; document.body is only safe to portal into after that.
  const mounted = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
  if (!mounted) return null;
  return createPortal(
    <Toaster
      position="bottom-center"
      gutter={8}
      containerStyle={{ bottom: 24, zIndex: TOAST_Z_INDEX }}
      toastOptions={{
        duration,
        className: `${toastSurface} !border-black/10 !bg-white !text-black dark:!border-white/15 dark:!bg-zinc-900 dark:!text-white`,
        success: {
          className: `${toastSurface} !border-emerald-500/35 !bg-emerald-50 !text-emerald-800 dark:!border-emerald-400/35 dark:!bg-emerald-950 dark:!text-emerald-100`,
          iconTheme: { primary: "#16a34a", secondary: "#ffffff" },
        },
        error: {
          duration: Math.max(duration, 5000),
          className: `${toastSurface} !border-red-500/35 !bg-red-50 !text-red-800 dark:!border-red-400/35 dark:!bg-red-950 dark:!text-red-100`,
          iconTheme: { primary: "#dc2626", secondary: "#ffffff" },
        },
      }}
    >
      {renderToast}
    </Toaster>,
    document.body,
  );
}

function LinkedToastMessage({
  children,
  href,
  linkLabel,
  leading = false,
}: {
  children: ReactNode;
  href: string;
  linkLabel: ReactNode;
  /** Put the link first, as the sentence's subject: "RMT-5 moved to Done." */
  leading?: boolean;
}) {
  const link = (
    <a
      className="underline decoration-current/50 underline-offset-2 hover:decoration-current focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
      href={href}
    >
      {linkLabel}
    </a>
  );
  return leading ? (
    <span>
      {link} {children}
    </span>
  ) : (
    <span>
      {children} {link}
    </span>
  );
}

// A copy of react-hot-toast's API rather than additions to it: overriding
// `custom` on the library's own object would wrap it again on every module
// re-evaluation, and would change it for code that imports the library
// directly.
const customToast = hotToast.custom;

const toast = Object.assign(
  (...args: Parameters<typeof hotToast>) => hotToast(...args),
  hotToast,
  {
    custom(message: Parameters<typeof customToast>[0], options?: ToastOptions) {
      return customToast(
        (t) => (
          <CustomToastFrame toast={t}>
            {resolveValue(message, t)}
          </CustomToastFrame>
        ),
        options,
      );
    },
    successWithLink(
      message: ReactNode,
      {
        href,
        linkLabel,
        ...options
      }: ToastOptions & { href: string; linkLabel: ReactNode },
    ) {
      return hotToast.success(
        <LinkedToastMessage href={href} linkLabel={linkLabel}>
          {message}
        </LinkedToastMessage>,
        options,
      );
    },
    successWithAction(
      message: ReactNode,
      {
        actionLabel,
        actionIcon,
        onAction,
        link,
        ...options
      }: ToastOptions & {
        actionLabel: string;
        /** Shows the action as an icon beside the dismiss X; `actionLabel` names it. */
        actionIcon?: ReactNode;
        onAction: () => void;
        link?: { href: string; label: ReactNode; leading?: boolean };
      },
    ) {
      return hotToast.success(
        (t) => (
          // The action sits at the end of the row, beside the dismiss X and
          // styled like it, so the two read as one group of controls. Each
          // uses a compact target without extra space between them. A minimum
          // width gives the message room.
          <span className="flex w-full min-w-0 items-center gap-3 sm:min-w-80">
            <span className="min-w-0 flex-1">
              {link ? (
                <LinkedToastMessage
                  href={link.href}
                  linkLabel={link.label}
                  leading={link.leading}
                >
                  {message}
                </LinkedToastMessage>
              ) : (
                message
              )}
            </span>
            <button
              type="button"
              aria-label={actionIcon ? actionLabel : undefined}
              title={actionIcon ? actionLabel : undefined}
              className={`-my-1.5 -mr-2.5 inline-flex h-8 shrink-0 items-center justify-center rounded-md text-sm font-semibold transition hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-current focus-visible:outline-none dark:hover:bg-white/10 ${actionIcon ? "w-8 opacity-75 hover:opacity-100 focus-visible:opacity-100" : "px-3"}`}
              onClick={() => {
                hotToast.dismiss(t.id);
                onAction();
              }}
            >
              {actionIcon ?? actionLabel}
            </button>
          </span>
        ),
        options,
      );
    },
  },
);

export { ToastHost, toast };
