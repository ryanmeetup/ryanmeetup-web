import type { InlineNode } from "@ryansle/shared-utils/rich-text";
import { Fragment, type ReactNode } from "react";
import {
  getMarkdownPreview,
  isThematicBreak,
  linkClassName,
  normalizeRichTextValue,
  parseHeadingLine,
  parseInlineMarkdown,
  parseListLine,
  toggleTaskLine,
  type MarkdownPreviewOptions,
} from "./richTextMarkdown";
import { Checkbox } from "./Checkbox";

export type FormattedTextProps = {
  text: string;
  className?: string;
  onChange?: (value: string) => void;
  linkify?: boolean;
  /**
   * Tightens block spacing and renders headings as emphasized lines, for
   * previews, comments, and other dense surfaces.
   */
  compact?: boolean;
  /**
   * Renders each run of plain text, after emphasis and links are parsed. Use it
   * to turn references inside the text into links without losing formatting.
   */
  renderText?: (text: string) => ReactNode;
};

const bullets = ["•", "◦", "▪", "▫"];
const headingClasses = [
  "text-xl font-bold",
  "text-lg font-bold",
  "text-base font-semibold",
  "text-sm font-semibold",
  "text-sm font-semibold",
  "text-xs font-semibold uppercase tracking-caps-tight",
];
const headingTags = ["h1", "h2", "h3", "h4", "h5", "h6"] as const;

const plainText = (text: string) => text;

function renderInline(
  nodes: InlineNode[],
  renderText: (text: string) => ReactNode,
  keyPrefix = "i",
): ReactNode[] {
  return nodes.map((node, index) => {
    const key = `${keyPrefix}-${index}`;
    if (node.type === "text")
      return <Fragment key={key}>{renderText(node.text)}</Fragment>;
    if (node.type === "link")
      return (
        <a
          key={key}
          href={node.href}
          target="_blank"
          rel="noopener noreferrer"
          className={linkClassName}
        >
          {node.href}
        </a>
      );
    const children = renderInline(node.children, renderText, key);
    return node.type === "strong" ? (
      <strong key={key}>{children}</strong>
    ) : (
      <em key={key}>{children}</em>
    );
  });
}

const FormattedText = ({
  text,
  className,
  onChange,
  linkify = false,
  compact = false,
  renderText = plainText,
}: FormattedTextProps) => {
  const normalized = normalizeRichTextValue(text);
  const lines = normalized.split("\n");
  const inline = (value: string) =>
    renderInline(parseInlineMarkdown(value, { linkify }), renderText);

  return (
    <div className={className}>
      {lines.map((line, index) => {
        const heading = parseHeadingLine(line);
        if (heading) {
          const content = <span>{inline(heading.text)}</span>;
          if (compact) {
            return (
              <p key={index} className="font-semibold">
                {content}
              </p>
            );
          }
          const Heading = headingTags[heading.level - 1];
          return (
            <Heading key={index} className={headingClasses[heading.level - 1]}>
              {content}
            </Heading>
          );
        }
        if (isThematicBreak(line))
          return (
            <hr
              key={index}
              className={`${compact ? "my-1.5" : "my-3"} border-0 border-t border-zinc-600`}
            />
          );
        const listItem = parseListLine(line);
        if (listItem) {
          const task = listItem.kind === "task";
          const { checked } = listItem;
          const marker = task
            ? null
            : /^\d/.test(listItem.marker)
              ? listItem.marker
              : bullets[listItem.depth % bullets.length];
          return (
            <div
              key={index}
              className="flex items-start gap-2"
              style={{ paddingLeft: `${listItem.depth * 1.25}rem` }}
            >
              {task ? (
                onChange ? (
                  <Checkbox
                    checked={checked}
                    onChange={() =>
                      onChange(toggleTaskLine(normalized, index, !checked))
                    }
                    className="mt-1"
                  />
                ) : (
                  <span
                    aria-hidden
                    className={`mt-1 grid h-4 w-4 shrink-0 place-items-center rounded border text-2xs ${
                      checked
                        ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black"
                        : "border-black/50 dark:border-white/50"
                    }`}
                  >
                    {checked ? "✓" : ""}
                  </span>
                )
              ) : (
                <span aria-hidden className="w-4 shrink-0 text-center">
                  {marker}
                </span>
              )}
              <span
                className={`min-w-0 break-words ${
                  checked ? "text-black/70 line-through dark:text-white/70" : ""
                }`}
              >
                {inline(listItem.text)}
              </span>
            </div>
          );
        }
        return (
          <Fragment key={index}>
            <span className="whitespace-pre-wrap">{inline(line)}</span>
            {index < lines.length - 1 && <br />}
          </Fragment>
        );
      })}
    </div>
  );
};

export type FormattedTextPreviewProps = Omit<
  FormattedTextProps,
  "compact" | "onChange"
> &
  MarkdownPreviewOptions;

/**
 * Read-only snippet of stored Markdown for cards and lists. It shortens by
 * whole lines, so bullets, checklists, and dividers keep rendering as
 * structure. Clamping a formatted block with `line-clamp` cannot do that: list
 * rows are flex containers, which the clamp does not count, so a list either
 * shows in full or is cut off with no ellipsis.
 */
const FormattedTextPreview = ({
  text,
  maxLength,
  maxLines,
  ...props
}: FormattedTextPreviewProps) => (
  <FormattedText
    {...props}
    compact
    text={getMarkdownPreview(text, { maxLength, maxLines }).text}
  />
);

export { FormattedText, FormattedTextPreview };
