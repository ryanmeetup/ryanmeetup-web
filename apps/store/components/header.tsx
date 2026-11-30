"use client";

import Link from "next/link";
import { trackStoreEvent } from "@/lib/analytics";
import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { FiChevronDown, FiMenu, FiShoppingBag, FiX } from "react-icons/fi";
import { AnimatedCollapse, NavMenu, Tooltip, Wordmark } from "@ryanmeetup/ui";
import {
  getCollectionMenuRoutes,
  getDepartmentMenuRoutes,
  getStoreNavigationSelection,
  storeNavigation,
} from "@/lib/navigation";
import type {
  StockedGarments,
  StoreMenu,
  StoreMenuCollection,
} from "@/lib/navigation";
import { AccountMenu } from "./account-menu";
import { useCart } from "./cart-provider";
import { useNavSection } from "./nav-section";

export function Header({
  collections,
  garments,
  accountUrl,
}: {
  collections: StoreMenuCollection[];
  garments: StockedGarments;
  accountUrl: string | null;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const section = useNavSection();
  const { path: currentPath, menu: activeMenu } = getStoreNavigationSelection(
    pathname,
    section,
  );
  const isCurrent = (href: string) => currentPath === href;
  const menuRoutes = useMemo(
    () => ({
      apparel: getDepartmentMenuRoutes("apparel", garments),
      accessories: getDepartmentMenuRoutes("accessories", garments),
      collections: getCollectionMenuRoutes(collections),
    }),
    [collections, garments],
  );
  // The menu holding the current page starts expanded so the mobile menu shows where you are.
  const [expandedMenu, setExpandedMenu] = useState<{
    path: string;
    menu: StoreMenu | null;
  } | null>(null);
  const openMenu =
    expandedMenu?.path === currentPath ? expandedMenu.menu : activeMenu;
  const { cart, drawerOpen, setDrawerOpen } = useCart();

  function closeNavigation() {
    setOpen(false);
    setExpandedMenu(null);
  }

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      setExpandedMenu(null);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      {/* A sibling rather than a child: the header's backdrop-blur makes it the
        containing block for fixed descendants, so a child could not cover the page. */}
      {open && (
        <div
          aria-hidden
          onClick={closeNavigation}
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-sm xl:hidden"
        />
      )}
      <header className="sticky top-0 z-40 border-b border-black/10 bg-white/80 backdrop-blur dark:border-white/10 dark:bg-black/70">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_20%_10%,rgba(0,0,0,0.06),transparent_60%),radial-gradient(45%_70%_at_80%_0%,rgba(0,0,0,0.04),transparent_55%)] dark:bg-[radial-gradient(60%_80%_at_20%_10%,rgba(255,255,255,0.08),transparent_60%),radial-gradient(45%_70%_at_80%_0%,rgba(255,255,255,0.05),transparent_55%)]"
        />
        <div className="store-container relative flex min-h-16 items-center gap-1 py-3 sm:gap-4">
          <Link
            href="/"
            className="w-fit rounded-sm transition hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 dark:focus-visible:ring-white/40"
          >
            <Wordmark
              name="RYAN MEETUP"
              tagline="Official Merch Store"
              compact
            />
          </Link>
          <nav
            aria-label="Main navigation"
            className="hidden min-w-0 flex-1 items-center justify-center xl:flex"
          >
            <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-black/10 bg-white/70 p-1 shadow-sm backdrop-blur dark:border-white/20 dark:bg-white/10 dark:ring-1 dark:ring-white/10 2xl:p-1.5">
              {/* Text only: six labels with icons overflow the pill at 1280px. The mobile menu keeps the icons. */}
              {storeNavigation.map(({ label, ...item }) =>
                "menu" in item ? (
                  <NavMenu
                    key={label}
                    title={label}
                    routes={menuRoutes[item.menu]}
                    pathname={currentPath}
                    active={activeMenu === item.menu}
                  />
                ) : (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isCurrent(item.href) ? "page" : undefined}
                    className={`flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold tracking-wide transition hover:bg-black/5 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-black/30 dark:hover:bg-white/10 dark:focus-visible:ring-white/40 2xl:text-sm ${isCurrent(item.href) ? "bg-black/15 shadow-sm ring-1 ring-black/10 dark:bg-white/25 dark:ring-white/20" : ""}`}
                  >
                    {label}
                  </Link>
                ),
              )}
            </div>
          </nav>
          {/* Labels drop wherever they would wrap the wordmark or push the main
            navigation into scrolling. Breakpoints sit on wrappers so they win
            over inline-flex. The account menu holds sign-in and Shopify orders. */}
          <div className="ml-auto flex flex-none items-center gap-1 sm:gap-4 xl:gap-2">
            <AccountMenu accountUrl={accountUrl} />
            {/* Opens the drawer rather than /cart: the page still works but stays
              unlinked while we hear which of the two shoppers prefer. */}
            <Tooltip content="View cart" placement="bottom">
              <button
                type="button"
                aria-label={`Cart with ${cart?.totalQuantity ?? 0} items`}
                aria-haspopup="dialog"
                aria-expanded={drawerOpen}
                onClick={() => setDrawerOpen(true)}
                className="relative inline-flex h-10 items-center justify-center gap-2 rounded-full bg-black px-3 text-xs font-semibold tracking-wide text-white shadow-sm transition hover:scale-[1.02] hover:bg-black/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 sm:px-4 dark:bg-white dark:text-black dark:hover:bg-white/90 dark:focus-visible:ring-white/40"
              >
                <FiShoppingBag aria-hidden className="text-base" />
                <span className="hidden sm:inline xl:hidden 3xl:inline">
                  Cart
                </span>
                {(cart?.totalQuantity ?? 0) > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-nametag px-1 text-2xs font-bold text-white">
                    {cart?.totalQuantity}
                  </span>
                )}
              </button>
            </Tooltip>
            <Tooltip
              content={open ? "Close navigation" : "Open navigation"}
              placement="bottom"
              triggerClassName="xl:hidden"
            >
              <button
                type="button"
                aria-label={open ? "Close navigation" : "Open navigation"}
                aria-expanded={open}
                onClick={() => {
                  setOpen(!open);
                  trackStoreEvent("mobile_navigation_toggled", {
                    expanded: !open,
                  });
                }}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg px-2 text-sm font-semibold tracking-wide transition hover:bg-black/5 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 sm:px-3 dark:hover:bg-white/10 dark:focus-visible:ring-white/40"
              >
                {open ? (
                  <FiX aria-hidden className="h-5 w-5" />
                ) : (
                  <FiMenu aria-hidden className="h-5 w-5" />
                )}
                <span className="hidden sm:inline">
                  {open ? "Close" : "Menu"}
                </span>
              </button>
            </Tooltip>
          </div>
        </div>
        {/* Floats over the page instead of pushing it down. The panel is opaque
          because the header's backdrop-blur stops a nested blur from seeing the page. */}
        {open && (
          <div className="store-container absolute inset-x-0 top-full pt-2 xl:hidden">
            <nav
              data-analytics-placement="mobile_navigation"
              aria-label="Mobile navigation"
              className="grid max-h-[calc(100dvh-6rem)] gap-1 overflow-y-auto overscroll-contain rounded-2xl border border-black/10 bg-white p-2 shadow-overlay dark:border-white/10 dark:bg-black"
            >
              {storeNavigation.map(
                ({ description, icon: Icon, label, ...item }) =>
                  "menu" in item ? (
                    <div
                      key={label}
                      className="rounded-2xl border border-black/10 bg-black/[0.02] p-1.5 dark:border-white/10 dark:bg-white/[0.04]"
                    >
                      <button
                        type="button"
                        aria-expanded={openMenu === item.menu}
                        aria-controls={`mobile-${item.menu}`}
                        onClick={() =>
                          setExpandedMenu({
                            path: currentPath,
                            menu: openMenu === item.menu ? null : item.menu,
                          })
                        }
                        className="grid w-full grid-cols-[auto_1fr_auto] items-start gap-3 rounded-xl border border-black/10 bg-white/70 px-3 py-3 text-left text-sm shadow-sm transition hover:border-black/20 hover:bg-black/5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 dark:border-white/15 dark:bg-white/5 dark:hover:border-white/30 dark:hover:bg-white/10 dark:focus-visible:ring-white/40"
                      >
                        <Icon aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>
                          <span className="block font-semibold tracking-wide">
                            {label}
                          </span>
                          <span className="mt-1 block text-xs font-normal leading-relaxed text-black/70 dark:text-white/70">
                            {description}
                          </span>
                        </span>
                        <FiChevronDown
                          aria-hidden
                          className={`mt-0.5 h-4 w-4 transition motion-reduce:transition-none ${openMenu === item.menu ? "-rotate-180" : ""}`}
                        />
                      </button>
                      <AnimatedCollapse
                        id={`mobile-${item.menu}`}
                        open={openMenu === item.menu}
                      >
                        <div className="flex flex-wrap gap-2 px-1.5 pb-1.5 pt-3">
                          {menuRoutes[item.menu].map((route) => (
                            <Link
                              key={route.href}
                              href={route.href}
                              aria-current={
                                activeMenu === item.menu &&
                                currentPath === route.href
                                  ? "page"
                                  : undefined
                              }
                              onClick={closeNavigation}
                              className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold tracking-wide shadow-sm transition hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 dark:focus-visible:ring-white/40 ${activeMenu === item.menu && currentPath === route.href ? "border-black/30 bg-black/5 dark:border-white/40 dark:bg-white/10" : "border-black/10 bg-white hover:border-black/20 hover:bg-black/5 dark:border-white/15 dark:bg-white/5 dark:hover:border-white/30 dark:hover:bg-white/10"}`}
                            >
                              {route.icon}
                              {route.text}
                            </Link>
                          ))}
                        </div>
                      </AnimatedCollapse>
                    </div>
                  ) : (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={isCurrent(item.href) ? "page" : undefined}
                      onClick={closeNavigation}
                      className={`grid grid-cols-[auto_1fr] items-start gap-3 rounded-xl border px-3 py-3 text-sm shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 dark:focus-visible:ring-white/40 ${isCurrent(item.href) ? "border-black/30 bg-black/5 dark:border-white/40 dark:bg-white/10" : "border-black/10 bg-white/70 hover:border-black/20 hover:bg-black/5 dark:border-white/15 dark:bg-white/5 dark:hover:border-white/30 dark:hover:bg-white/10"}`}
                    >
                      <Icon aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>
                        <span className="block font-semibold tracking-wide">
                          {label}
                        </span>
                        <span className="mt-1 block text-xs font-normal leading-relaxed text-black/70 dark:text-white/70">
                          {description}
                        </span>
                      </span>
                    </Link>
                  ),
              )}
            </nav>
          </div>
        )}
      </header>
    </>
  );
}
