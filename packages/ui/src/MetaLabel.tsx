import clsx from "clsx";
import type { ComponentPropsWithoutRef, ElementType } from "react";

export type MetaLabelSize = "xs" | "2xs";

const sizeStyles: Record<MetaLabelSize, string> = {
  xs: "text-xs tracking-caps",
  // The dense step for chips, menu group headings and table labels.
  "2xs": "text-2xs tracking-caps-tight",
};

export type MetaLabelProps<T extends ElementType = "p"> = {
  /** The element to render; defaults to a paragraph. Use `dt` in a description list. */
  as?: T;
  size?: MetaLabelSize;
} & Omit<ComponentPropsWithoutRef<T>, "as">;

/**
 * A short uppercase label you read, never one you click: a section label, a
 * menu group heading, a description-list term or a field caption. A `Kicker`
 * is the wider-tracked variant that sits above a heading.
 */
export function MetaLabel<T extends ElementType = "p">({
  as,
  size = "xs",
  className,
  ...props
}: MetaLabelProps<T>) {
  const Component: ElementType = as ?? "p";
  return (
    <Component
      {...props}
      className={clsx(
        sizeStyles[size],
        "font-semibold uppercase text-black/70 dark:text-white/70",
        className,
      )}
    />
  );
}
