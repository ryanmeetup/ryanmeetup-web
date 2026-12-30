"use client";

import { useMemo, useState, useSyncExternalStore } from "react";

// Componenets
import NextLink from "next/link";
import { Heading, Text } from "@ryanmeetup/ui";
import { useCampaignActive } from "@/components/global/useCampaignActive";

// Utilities
import { usePathname } from "next/navigation";

// Types
import type { ReactNode } from "react";

const subscribeToStorage = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
};

// A dismissal hides the CTA until it is older than the dismissal window.
// Blocked storage counts as never dismissed.
const wasDismissedRecently = (key: string, durationMs: number) => {
  try {
    const dismissedAt = Number(window.localStorage.getItem(key) ?? 0);
    return dismissedAt > 0 && Date.now() - dismissedAt < durationMs;
  } catch {
    return false;
  }
};

type FloatingCtaTheme = {
  panel?: string;
  border?: string;
  text?: string;
  subtext?: string;
  detailIcon?: string;
  iconPanel?: string;
  iconText?: string;
  dismissPanel?: string;
  glow?: string;
  halo?: string;
  focusRing?: string;
};

type FloatingCtaProps = {
  id: string;
  href: string;
  label: string;
  description?: string;
  action?: ReactNode;
  sublabel?: string;
  secondarySublabel?: string;
  details?: {
    title?: string;
    href?: string;
    rows: {
      icon?: ReactNode;
      text: string;
    }[];
  }[];
  icon?: ReactNode;
  hiddenRoutes?: string[];
  dismissDurationMs?: number;
  ariaLabel?: string;
  positionClassName?: string;
  theme?: FloatingCtaTheme;
  className?: string;
  expiresAt?: string;
};

const defaultTheme: Required<FloatingCtaTheme> = {
  panel: "bg-[#0f2741]",
  border: "border-[#d31145] hover:border-[#d31145]",
  text: "text-[#edf3f0]",
  subtext: "text-white dark:text-[#d31145]/90",
  detailIcon: "text-[#d31145]",
  iconPanel: "bg-[#0f2741]",
  iconText: "text-[#d31145]",
  dismissPanel:
    "border-[#d31145] bg-[#0f2741] text-[#edf3f0] hover:border-[#d31145]",
  glow: "bg-[radial-gradient(circle_at_top,_rgba(0,0,0,0.2),_transparent_60%)] dark:bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.25),_transparent_60%)]",
  halo: "bg-[conic-gradient(from_180deg,_rgba(0,0,0,0.35),_rgba(0,0,0,0.05),_rgba(0,0,0,0.35))] dark:bg-[conic-gradient(from_180deg,_rgba(255,255,255,0.35),_rgba(255,255,255,0.05),_rgba(255,255,255,0.35))]",
  focusRing: "focus-visible:ring-[#d31145]/70",
};

const FloatingCta = (props: FloatingCtaProps) => {
  const {
    id,
    href,
    label,
    description,
    action,
    sublabel,
    secondarySublabel,
    details,
    icon,
    hiddenRoutes = [],
    dismissDurationMs = 1000 * 60 * 60 * 24 * 7,
    ariaLabel = label,
    positionClassName = "bottom-[max(1.5rem,env(safe-area-inset-bottom))]",
    theme,
    className,
    expiresAt,
  } = props;

  const resolvedTheme = { ...defaultTheme, ...theme };
  const isCampaignActive = useCampaignActive({ expiresAt });
  const pathname = usePathname();
  const dismissKey = useMemo(() => `floatingCtaDismissedAt:${id}`, [id]);
  const [dismissedHere, setDismissedHere] = useState(false);
  // Hidden on the server, which cannot see the visitor's dismissal.
  const dismissedEarlier = useSyncExternalStore(
    subscribeToStorage,
    () => wasDismissedRecently(dismissKey, dismissDurationMs),
    () => true,
  );
  const isVisible = !dismissedHere && !dismissedEarlier;
  const hasDetailLinks = details?.some((detail) => detail.href) ?? false;

  if (!isCampaignActive || !isVisible || hiddenRoutes.includes(pathname)) {
    return null;
  }

  return (
    <div
      className={`fixed ${positionClassName} pointer-events-auto right-6 z-[9999] ${className ?? ""}`}
    >
      <div className="group relative">
        {hasDetailLinks || action ? (
          <aside aria-label={ariaLabel}>
            <div className="relative">
              <div
                className={`absolute -inset-2 rounded-3xl opacity-0 blur-xl transition-opacity duration-300 group-hover:opacity-100 ${resolvedTheme.glow}`}
              />
              <div
                className={`absolute -inset-1 rounded-3xl opacity-40 blur-md ${resolvedTheme.halo}`}
              />
              <div
                className={`relative flex min-h-[78px] w-[min(18.75rem,calc(100vw-3rem))] flex-col gap-4 rounded-2xl border px-3 py-3 shadow-drop transition group-hover:-translate-y-1 hover:-translate-y-1 sm:min-h-[92px] sm:w-112 sm:max-w-[calc(100vw-3rem)] sm:px-5 sm:py-4 sm:shadow-drop-lg ${resolvedTheme.panel} ${resolvedTheme.border} ${resolvedTheme.text}`}
              >
                <div className="flex items-start gap-3 sm:gap-4">
                  {icon && (
                    <NextLink
                      href={href}
                      className={`mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl shadow-md transition hover:scale-105 focus-visible:ring-2 focus-visible:outline-none sm:h-11 sm:w-11 ${resolvedTheme.iconPanel} ${resolvedTheme.iconText} ${resolvedTheme.focusRing}`}
                      aria-label={label}
                    >
                      {icon}
                    </NextLink>
                  )}
                  <div className="min-w-0 flex-1">
                    <NextLink
                      href={href}
                      className={`inline-block focus-visible:ring-2 focus-visible:outline-none ${resolvedTheme.focusRing}`}
                    >
                      <Heading
                        className={`text-lg sm:text-2xl ${resolvedTheme.text}`}
                        size="h4"
                        ignoreColorMode
                      >
                        {label}
                      </Heading>
                    </NextLink>
                    {description && (
                      <div className={resolvedTheme.subtext}>
                        <Text className="mt-1 text-sm! text-inherit! dark:text-inherit!">
                          {description}
                        </Text>
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    {details && details.length > 0 ? (
                      <div className="grid gap-4 sm:max-w-[42rem] sm:auto-cols-max sm:grid-flow-col sm:gap-8">
                        {details.map((detail) => {
                          const content = (
                            <>
                              {detail.title && (
                                <p
                                  className={`text-sm leading-tight font-semibold ${resolvedTheme.subtext}`}
                                >
                                  {detail.title}
                                </p>
                              )}
                              <div className="space-y-1">
                                {detail.rows.map((row) => (
                                  <div
                                    key={`${detail.title}-${row.text}`}
                                    className="flex min-w-0 items-center gap-1.5"
                                  >
                                    {row.icon && (
                                      <span
                                        className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center ${resolvedTheme.detailIcon}`}
                                      >
                                        {row.icon}
                                      </span>
                                    )}
                                    <p
                                      className={`text-xs leading-tight ${resolvedTheme.subtext}`}
                                    >
                                      {row.text}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            </>
                          );

                          return detail.href ? (
                            <NextLink
                              key={
                                detail.title ??
                                detail.rows.map((row) => row.text).join("|")
                              }
                              href={detail.href}
                              className={`-m-1 flex min-w-0 flex-col rounded-lg p-1 transition hover:bg-white/10 focus-visible:ring-2 focus-visible:outline-none ${resolvedTheme.focusRing}`}
                            >
                              {content}
                            </NextLink>
                          ) : (
                            <div
                              key={
                                detail.title ??
                                detail.rows.map((row) => row.text).join("|")
                              }
                              className="flex min-w-0 flex-col"
                            >
                              {content}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      (sublabel || secondarySublabel) && (
                        <div className="space-y-0.5">
                          {sublabel && (
                            <p
                              className={`text-xs leading-relaxed tracking-caps-tight uppercase md:text-sm ${resolvedTheme.subtext}`}
                            >
                              {sublabel}
                            </p>
                          )}
                          {secondarySublabel && (
                            <p
                              className={`text-xs leading-relaxed tracking-caps-tight uppercase sm:whitespace-nowrap md:text-sm ${resolvedTheme.subtext}`}
                            >
                              {secondarySublabel}
                            </p>
                          )}
                        </div>
                      )
                    )}
                  </div>
                  {action && <div className="shrink-0">{action}</div>}
                </div>
              </div>
            </div>
          </aside>
        ) : (
          <NextLink
            href={href}
            aria-label={ariaLabel}
            className={`block rounded-2xl focus-visible:ring-2 focus-visible:outline-none ${resolvedTheme.focusRing}`}
          >
            <div className="relative">
              <div
                className={`absolute -inset-2 rounded-3xl opacity-0 blur-xl transition-opacity duration-300 group-hover:opacity-100 ${resolvedTheme.glow}`}
              />
              <div
                className={`absolute -inset-1 rounded-3xl opacity-40 blur-md ${resolvedTheme.halo}`}
              />
              <div
                className={`relative inline-flex min-h-[78px] w-[min(18.75rem,calc(100vw-3rem))] items-start gap-3 rounded-2xl border px-3 py-3 shadow-drop transition group-hover:-translate-y-1 hover:-translate-y-1 sm:min-h-[92px] sm:w-fit sm:max-w-[calc(100vw-3rem)] sm:gap-4 sm:px-5 sm:py-4 sm:shadow-drop-lg ${resolvedTheme.panel} ${resolvedTheme.border} ${resolvedTheme.text}`}
              >
                {icon && (
                  <div
                    className={`mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl shadow-md sm:h-11 sm:w-11 ${resolvedTheme.iconPanel} ${resolvedTheme.iconText}`}
                  >
                    {icon}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <Heading
                    className={`text-lg sm:text-2xl ${resolvedTheme.text}`}
                    size="h4"
                    ignoreColorMode
                  >
                    {label}
                  </Heading>
                  {description && (
                    <div className={resolvedTheme.subtext}>
                      <Text className="mt-1 text-sm! text-inherit! dark:text-inherit!">
                        {description}
                      </Text>
                    </div>
                  )}
                  {details && details.length > 0 ? (
                    <div className="mt-1.5 grid gap-4 sm:max-w-[42rem] sm:grid-cols-[repeat(3,max-content)] sm:gap-8">
                      {details.map((detail) => (
                        <div
                          key={
                            detail.title ??
                            detail.rows.map((row) => row.text).join("|")
                          }
                          className="flex min-w-0 flex-col"
                        >
                          {detail.title && (
                            <p
                              className={`text-sm leading-tight font-semibold ${resolvedTheme.subtext}`}
                            >
                              {detail.title}
                            </p>
                          )}
                          <div className="mt-auto space-y-1 pt-1">
                            {detail.rows.map((row) => (
                              <div
                                key={`${detail.title}-${row.text}`}
                                className="flex min-w-0 items-center gap-1.5"
                              >
                                {row.icon && (
                                  <span
                                    className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center ${resolvedTheme.detailIcon}`}
                                  >
                                    {row.icon}
                                  </span>
                                )}
                                <p
                                  className={`text-xs leading-tight ${resolvedTheme.subtext}`}
                                >
                                  {row.text}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    (sublabel || secondarySublabel) && (
                      <div className="space-y-0.5">
                        {sublabel && (
                          <p
                            className={`text-xs leading-relaxed tracking-caps-tight uppercase md:text-sm ${resolvedTheme.subtext}`}
                          >
                            {sublabel}
                          </p>
                        )}
                        {secondarySublabel && (
                          <p
                            className={`text-xs leading-relaxed tracking-caps-tight uppercase sm:whitespace-nowrap md:text-sm ${resolvedTheme.subtext}`}
                          >
                            {secondarySublabel}
                          </p>
                        )}
                      </div>
                    )
                  )}
                </div>
              </div>
            </div>
          </NextLink>
        )}
        <button
          type="button"
          onClick={() => {
            setDismissedHere(true);
            try {
              window.localStorage.setItem(dismissKey, Date.now().toString());
            } catch {
              // Ignore storage access errors.
            }
          }}
          className={`absolute -top-1.5 -right-1.5 flex h-7 w-7 items-center justify-center rounded-full border text-2xs font-semibold shadow-md transition group-hover:-translate-y-1 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:outline-none sm:-top-2 sm:-right-2 sm:h-8 sm:w-8 sm:text-xs ${resolvedTheme.dismissPanel} ${resolvedTheme.focusRing}`}
          aria-label="Dismiss"
        >
          ×
        </button>
      </div>
    </div>
  );
};

export { FloatingCta };
