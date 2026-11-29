/**
 * Side padding for a site's page content: content stays within 90rem while
 * full-width section backgrounds span the page.
 */
export const sitePaddingX =
  "px-4 lg:px-32 2xl:px-56 3xl:px-[max(20rem,calc((100%-90rem)/2))]";

/** Whether a nav link points at the current page or one of its sub-pages. */
export function isRouteActive(pathname: string, href: string) {
  if (!href) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
