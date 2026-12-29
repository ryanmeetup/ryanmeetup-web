"use client";

import {
  Dialog,
  DialogDescription,
  DialogPanel,
  DialogTitle,
} from "@headlessui/react";
import { MdClose as Close } from "react-icons/md";
import { useLayoutEffect, useRef } from "react";
import type { FormEventHandler, ReactNode } from "react";
import { FiLoader } from "react-icons/fi";
import { EditorFooter, EditorHeader } from "./editorChrome";
import { IconButton } from "./IconButton";
import { ScrollRegion } from "./scrollRegion";

/** `fit` shrinks the panel around its content, such as a photo at its own aspect ratio. */
export type ModalSize = "sm" | "md" | "lg" | "xl" | "2xl" | "full" | "fit";

export type ModalProps = {
  open: boolean;
  setIsOpen: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  closable?: boolean;
  /**
   * While set, covers the whole dialog with a loader showing this message.
   * Nothing inside can be used, and the dialog cannot be closed.
   */
  busyLabel?: string;
  /**
   * Let a click on the dimmed area dismiss the dialog. Off by default so a
   * stray click can't discard a half-filled form: closing then takes an
   * explicit cancel or close. Opt in for read-only dialogs like image viewers.
   */
  dismissOnOutsideClick?: boolean;
  /**
   * The primary button group, right-aligned in the footer. Pass `ModalActions`
   * for the standard cancel/confirm pair.
   */
  actions?: ReactNode;
  /** Left-aligned footer actions — destructive or secondary escapes. */
  supportingActions?: ReactNode;
  /** Footer content that sits above the button rows. */
  footerContent?: ReactNode;
  panelClassName?: string;
  /** Classes for the padded body, including full-height column layouts. */
  bodyClassName?: string;
  /**
   * From `lg` the body stops scrolling and loses its padding, so each column
   * inside it can be a `ScrollRegion` with `scrolls="from-lg"`.
   */
  scrollColumns?: boolean;
  maxHeight?: string;
  /** An exact width, for the rare panel the `size` scale has no rung for. */
  maxWidth?: string;
  size?: ModalSize;
  formId?: string;
  onSubmit?: FormEventHandler<HTMLFormElement>;
};

const overlayStyles =
  "fixed inset-0 flex w-screen items-center justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]";

const sizeStyles: Record<ModalSize, string> = {
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-5xl",
  "2xl": "max-w-7xl",
  full: "max-w-[calc(100vw-2rem)]",
  fit: "max-w-[calc(100vw-2rem)]",
};

/**
 * Takes focus while the dialog is covered, since its own fields are inert and
 * would drop it, then hands it back to whichever field had it.
 */
function BusyOverlay({ label }: { label: string }) {
  const overlay = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const previous = document.activeElement;
    overlay.current?.focus({ preventScroll: true });
    return () => {
      // The fields stop being inert in this same commit.
      requestAnimationFrame(() => {
        if (previous instanceof HTMLElement && previous.isConnected)
          previous.focus({ preventScroll: true });
      });
    };
  }, []);
  return (
    <div
      ref={overlay}
      tabIndex={-1}
      role="status"
      className="absolute inset-0 z-30 grid place-items-center bg-white/80 p-6 backdrop-blur-sm outline-none dark:bg-[#181818]/80"
    >
      <span className="flex items-center gap-3 rounded-xl border border-black/15 bg-white px-5 py-3 text-sm font-semibold shadow-lg dark:border-white/15 dark:bg-[#181818]">
        <FiLoader
          aria-hidden
          className="h-5 w-5 shrink-0 animate-spin motion-reduce:animate-none"
        />
        {label}
      </span>
    </div>
  );
}

const Modal = ({
  open,
  setIsOpen,
  title,
  description,
  children,
  closable = true,
  busyLabel,
  dismissOnOutsideClick = false,
  actions,
  supportingActions,
  footerContent,
  panelClassName,
  bodyClassName,
  scrollColumns = false,
  maxHeight,
  maxWidth,
  size = "md",
  formId,
  onSubmit,
}: ModalProps) => {
  const cardStyle =
    maxHeight || maxWidth
      ? {
          ...(maxHeight ? { maxHeight } : {}),
          ...(maxWidth ? { maxWidth } : {}),
        }
      : undefined;
  const cardClassName = `relative mx-auto flex ${size === "fit" ? "w-fit" : "w-full"} min-h-0 flex-col ${maxWidth ? "" : sizeStyles[size]} ${maxHeight ? "" : "max-h-[min(42rem,calc(100dvh-max(1rem,env(safe-area-inset-top))-max(1rem,env(safe-area-inset-bottom))))] sm:max-h-[calc(100dvh-max(1rem,env(safe-area-inset-top))-max(1rem,env(safe-area-inset-bottom)))]"} overflow-hidden rounded-2xl border border-black/15 bg-white shadow-overlay ring-1 ring-black/5 dark:border-white/20 dark:bg-[#181818] dark:ring-white/10 ${panelClassName ?? ""}`;

  const cardContent = (
    <>
      {busyLabel && <BusyOverlay label={busyLabel} />}
      <div className="contents" inert={Boolean(busyLabel)}>
        <EditorHeader
          title={title}
          description={description}
          titleAs={DialogTitle}
          descriptionAs={DialogDescription}
          action={
            closable && (
              <IconButton label="Close dialog" onClick={() => setIsOpen(false)}>
                <Close className="h-5 w-5" />
              </IconButton>
            )
          }
        />
        <ScrollRegion
          contentClassName={bodyClassName}
          scrolls={scrollColumns ? "below-lg" : "always"}
          hasFooter={Boolean(actions || supportingActions || footerContent)}
        >
          {children}
        </ScrollRegion>
        <EditorFooter
          actions={actions}
          supportingActions={supportingActions}
          footerContent={footerContent}
        />
      </div>
    </>
  );

  /**
   * Headless UI dismisses on a click landing outside `DialogPanel`, so the
   * panel is the card only when outside clicks should dismiss. Otherwise the
   * panel is the full-screen overlay and no click can ever land outside it —
   * Escape and the close/cancel buttons stay the only ways out.
   */
  const card = dismissOnOutsideClick ? (
    <DialogPanel
      as={formId ? "form" : "div"}
      id={formId}
      onSubmit={onSubmit}
      style={cardStyle}
      className={cardClassName}
    >
      {cardContent}
    </DialogPanel>
  ) : formId ? (
    <form
      id={formId}
      onSubmit={onSubmit}
      style={cardStyle}
      className={cardClassName}
    >
      {cardContent}
    </form>
  ) : (
    <div style={cardStyle} className={cardClassName}>
      {cardContent}
    </div>
  );

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (closable && !busyLabel) setIsOpen(false);
      }}
      className="relative z-50"
    >
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-sm dark:bg-black/80"
        aria-hidden="true"
      />
      {dismissOnOutsideClick ? (
        <div className={overlayStyles}>{card}</div>
      ) : (
        <DialogPanel className={overlayStyles}>{card}</DialogPanel>
      )}
    </Dialog>
  );
};

export { Modal };
