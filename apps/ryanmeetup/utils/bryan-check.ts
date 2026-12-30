/**
 * Pages where a brand contact lands skip the "not a Bryan" pop-up: a sponsor
 * named Brian cannot honestly get past it. That covers the sponsor pages and
 * the contact form when a sponsor link opened it.
 */
const isBryanCheckExempt = (pathname: string, topic?: string | null) =>
  pathname === "/goodbye" ||
  pathname === "/sponsors" ||
  pathname.startsWith("/sponsors/") ||
  (pathname === "/contact" && topic === "sponsorship");

export { isBryanCheckExempt };
