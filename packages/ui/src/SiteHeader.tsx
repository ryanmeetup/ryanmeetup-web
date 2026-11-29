"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { NavItem, NavMenu } from "./NavControls";
import { isRouteActive, sitePaddingX } from "./siteLayout";
import {
  SiteMobileMenu,
  type SiteCallToAction,
  type SiteRoute,
} from "./SiteMobileMenu";
import { Wordmark } from "./Wordmark";

export type SiteHeaderProps = {
  /** The name in the wordmark, e.g. "RYAN". */
  wordmark: string;
  /** Every route, home included; the desktop nav leaves home to the wordmark. */
  routes: SiteRoute[];
  cta?: SiteCallToAction;
  /** Controls after the menu, such as a ThemeToggle. */
  actions?: ReactNode;
  /** Positioned art drawn inside the header, behind nothing interactive. */
  decoration?: ReactNode;
  className?: string;
};

/**
 * The sticky header shared by the Ryan Meetup sites: wordmark, a pill nav with
 * dropdowns from xl, a call to action, and the mobile drawer below xl.
 */
export function SiteHeader({
  wordmark,
  routes,
  cta,
  actions,
  decoration,
  className,
}: SiteHeaderProps) {
  const pathname = usePathname();
  const desktopRoutes = routes.filter((route) => route.href !== "/");

  return (
    <header
      className={`relative sticky top-0 z-30 border-b border-black/10 bg-white/80 backdrop-blur dark:border-white/10 dark:bg-black/70 ${className ?? ""}`}
    >
      {decoration}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_20%_10%,rgba(0,0,0,0.06),transparent_60%),radial-gradient(45%_70%_at_80%_0%,rgba(0,0,0,0.04),transparent_55%)] dark:bg-[radial-gradient(60%_80%_at_20%_10%,rgba(255,255,255,0.08),transparent_60%),radial-gradient(45%_70%_at_80%_0%,rgba(255,255,255,0.05),transparent_55%)]" />
      <div className={`relative flex items-center gap-4 py-3 ${sitePaddingX}`}>
        <Link
          href="/"
          className="title group flex items-center tracking-caps timing hover:scale-105"
        >
          <Wordmark name={wordmark} />
        </Link>

        <nav className="hidden min-w-0 flex-1 items-center justify-center xl:flex">
          <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-black/10 bg-white/70 p-1 shadow-sm backdrop-blur dark:border-white/20 dark:bg-white/10 dark:ring-1 dark:ring-white/10 2xl:gap-2 2xl:p-1.5">
            {desktopRoutes.map((route) =>
              route.subroutes ? (
                <NavMenu
                  key={route.text}
                  icon={route.icon}
                  title={route.text}
                  routes={route.subroutes}
                  pathname={pathname}
                />
              ) : (
                <NavItem
                  key={route.text}
                  {...route}
                  active={isRouteActive(pathname, route.href)}
                />
              ),
            )}
          </div>
        </nav>

        <div className="ml-auto flex flex-none items-center gap-x-4">
          {cta && (
            <Link
              href={cta.href}
              className="hidden items-center gap-2 rounded-full bg-black px-4 py-2 text-xs font-semibold tracking-wide text-white shadow-sm transition hover:scale-[1.02] hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-white/90 xl:inline-flex xl:text-sm"
            >
              {cta.icon} {cta.label}
            </Link>
          )}
          <div className="xl:hidden">
            <SiteMobileMenu routes={routes} cta={cta} />
          </div>
          {actions}
        </div>
      </div>
    </header>
  );
}
