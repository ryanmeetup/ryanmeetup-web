"use client";

import {
  Dialog,
  DialogPanel,
  Disclosure,
  DisclosureButton,
  Transition,
  TransitionChild,
} from "@headlessui/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useState, type ReactNode } from "react";
import { FaChevronDown as ChevronDown } from "react-icons/fa6";
import { GiHamburgerMenu as Hamburger } from "react-icons/gi";
import { MdClose as Close } from "react-icons/md";
import { AnimatedDisclosurePanel } from "./AnimatedDisclosurePanel";
import { IconButton } from "./IconButton";
import type { NavRoute } from "./NavControls";
import { activeRouteHref, isRouteActive } from "./siteLayout";

export type SiteRoute = NavRoute & { subroutes?: NavRoute[] };

export type SiteCallToAction = {
  href: string;
  label: string;
  icon?: ReactNode;
};

export type SiteMobileMenuProps = {
  routes: SiteRoute[];
  cta?: SiteCallToAction;
};

// One card per top-level route, whether it is a link or a group of links.
const cardStyles = (active: boolean) =>
  active
    ? "border-black/30 bg-black/5 dark:border-white/40 dark:bg-white/10"
    : "border-black/10 bg-white dark:border-white/10 dark:bg-white/5";
const focusRing =
  "focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none dark:focus-visible:ring-white/30";
const rowStyles = (active: boolean) =>
  `${cardStyles(active)} ${focusRing} text-black dark:text-white ${
    active
      ? ""
      : "hover:border-black/20 hover:bg-black/5 dark:hover:border-white/30 dark:hover:bg-white/10"
  }`;

function RouteLabel({ route }: { route: NavRoute }) {
  return (
    <span className="flex flex-col gap-1">
      <span className="flex items-center gap-2">
        {route.icon} {route.text}
      </span>
      {route.description && (
        <span className="text-xs leading-relaxed font-normal text-black/70 dark:text-white/70">
          {route.description}
        </span>
      )}
    </span>
  );
}

/** The site's routes in a slide-in drawer, for widths without the header nav. */
export function SiteMobileMenu({ routes, cta }: SiteMobileMenuProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const close = () => setOpen(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-x-2 rounded-lg px-3 py-1.5 text-sm font-semibold tracking-wide text-black transition hover:bg-black/5 hover:shadow-sm focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none dark:text-white dark:hover:bg-white/10 dark:focus-visible:ring-white/30"
        aria-label="Open menu"
        aria-expanded={open}
        aria-controls="site-menu-drawer"
      >
        <Hamburger aria-hidden />
        Menu
      </button>
      <Transition show={open} as={Fragment}>
        <Dialog onClose={setOpen} className="relative z-[10000]">
          <TransitionChild
            as={Fragment}
            enter="transition-opacity duration-200"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="transition-opacity duration-150"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" />
          </TransitionChild>
          <div className="fixed inset-0 flex justify-end">
            <TransitionChild
              as={Fragment}
              enter="transition ease-out duration-200 motion-reduce:transition-none"
              enterFrom="translate-x-full"
              enterTo="translate-x-0"
              leave="transition ease-in duration-150 motion-reduce:transition-none"
              leaveFrom="translate-x-0"
              leaveTo="translate-x-full"
            >
              <DialogPanel
                id="site-menu-drawer"
                className="relative flex h-full w-[92vw] max-w-sm flex-col border-l border-black/10 bg-white/95 p-4 pb-0 shadow-overlay backdrop-blur dark:border-white/10 dark:bg-black/95"
              >
                <div className="sticky top-0 z-10 -mx-4 mb-4 flex items-center justify-between border-b border-black/10 bg-white/95 px-4 pb-3 backdrop-blur dark:border-white/10 dark:bg-black/95">
                  <p className="text-sm font-semibold tracking-caps text-black/70 uppercase dark:text-white/70">
                    Menu
                  </p>
                  <IconButton onClick={close} label="Close menu">
                    <Close className="h-5 w-5" />
                  </IconButton>
                </div>
                <div className="mt-4 flex-1 overflow-y-auto pr-1">
                  {cta && (
                    <Link
                      href={cta.href}
                      onClick={close}
                      className="mb-3 flex w-full items-center justify-center gap-2 rounded-xl bg-black px-3 py-2.5 text-sm font-semibold tracking-wide text-white shadow-sm transition hover:bg-black/90 active:scale-[0.99] dark:bg-white dark:text-black dark:hover:bg-white/90"
                    >
                      {cta.icon} {cta.label}
                    </Link>
                  )}
                  <div className="grid gap-3">
                    {routes.map((route) =>
                      !route.subroutes ? (
                        <Link
                          key={route.text}
                          href={route.href}
                          onClick={close}
                          aria-current={
                            isRouteActive(pathname, route.href)
                              ? "page"
                              : undefined
                          }
                          className={`group flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-sm font-semibold tracking-wide shadow-sm transition hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99] motion-reduce:transform-none ${rowStyles(isRouteActive(pathname, route.href))}`}
                        >
                          <RouteLabel route={route} />
                          <span
                            aria-hidden
                            className="text-xs opacity-0 transition group-hover:opacity-100"
                          >
                            →
                          </span>
                        </Link>
                      ) : (
                        <Disclosure key={route.text}>
                          {({ open: expanded }) => (
                            // The group is a single card like a link row; its
                            // links unfold inside it rather than in a second frame.
                            <div
                              className={`rounded-xl border shadow-sm transition ${cardStyles(
                                Boolean(
                                  activeRouteHref(pathname, route.subroutes),
                                ),
                              )}`}
                            >
                              <DisclosureButton
                                className={`flex w-full items-center justify-between gap-3 ${expanded ? "rounded-t-xl" : "rounded-xl"} px-3 py-2.5 text-left text-sm font-semibold tracking-wide text-black transition hover:bg-black/5 dark:text-white dark:hover:bg-white/10 ${focusRing}`}
                              >
                                <RouteLabel route={route} />
                                <ChevronDown
                                  aria-hidden
                                  className={`h-3 w-3 text-black/70 transition dark:text-white/70 ${expanded ? "-rotate-180" : ""}`}
                                />
                              </DisclosureButton>
                              <AnimatedDisclosurePanel
                                open={expanded}
                                className="mx-3 flex flex-wrap gap-2 border-t border-black/10 py-3 dark:border-white/10"
                              >
                                {route.subroutes?.map((subroute) => (
                                  <Link
                                    key={subroute.text}
                                    href={subroute.href}
                                    onClick={close}
                                    aria-current={
                                      subroute.href ===
                                      activeRouteHref(pathname, route.subroutes)
                                        ? "page"
                                        : undefined
                                    }
                                    className={`group inline-flex items-center gap-3 rounded-full border px-3 py-2 text-xs font-semibold tracking-wide shadow-sm transition hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99] motion-reduce:transform-none ${rowStyles(subroute.href === activeRouteHref(pathname, route.subroutes))}`}
                                  >
                                    <span className="flex items-center gap-2">
                                      {subroute.icon} {subroute.text}
                                    </span>
                                    <span
                                      aria-hidden
                                      className="text-xs opacity-0 transition group-hover:opacity-100"
                                    >
                                      →
                                    </span>
                                  </Link>
                                ))}
                              </AnimatedDisclosurePanel>
                            </div>
                          )}
                        </Disclosure>
                      ),
                    )}
                  </div>
                </div>
              </DialogPanel>
            </TransitionChild>
          </div>
        </Dialog>
      </Transition>
    </>
  );
}
