const unsafeEntryPrefixes = [
  "/account-error",
  "/auth/",
  "/forgot-password",
  "/login",
  "/profile",
  "/reset-password",
] as const;

const localOrigin = "http://workspace.invalid";

/**
 * A root-relative path as the browser will resolve it, or null when it would
 * leave the site. Browsers read `/\host` as `//host` and drop tabs and
 * newlines, so `/<tab>/host` leaves too; checking prefixes misses these.
 */
export function resolveLocalPath(value: unknown): string | null {
  if (typeof value !== "string" || !value.startsWith("/")) return null;
  let url: URL;
  try {
    url = new URL(value, localOrigin);
  } catch {
    return null;
  }
  if (url.origin !== localOrigin) return null;
  return `${url.pathname}${url.search}${url.hash}`;
}

/** Only workspace-local destinations may survive an auth/onboarding redirect. */
export function safeWorkspaceReturnPath(value: unknown): string {
  const path = resolveLocalPath(value);
  if (!path) return "/";
  if (unsafeEntryPrefixes.some((prefix) => path.startsWith(prefix))) return "/";
  return path;
}

export function onboardingHref(returnTo: unknown): string {
  const destination = safeWorkspaceReturnPath(returnTo);
  return `/profile?reason=onboarding&next=${encodeURIComponent(destination)}`;
}

export function authCallbackDestination(next: unknown): string {
  if (next === "/reset-password") return next;
  return next ? safeWorkspaceReturnPath(next) : onboardingHref("/");
}

export function workspaceEntryRedirect({
  allowIncomplete,
  hasProfile,
  onboardingCompleted,
  returnTo,
}: {
  allowIncomplete: boolean;
  hasProfile: boolean;
  onboardingCompleted: boolean;
  returnTo: unknown;
}): string | null {
  if (!hasProfile) return "/account-error?reason=profile";
  if (!allowIncomplete && !onboardingCompleted) return onboardingHref(returnTo);
  return null;
}
