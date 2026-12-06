import {
  getMarkdownPreview as shortenMarkdown,
  type MarkdownPreviewOptions,
} from "@ryansle/shared-utils/markdown-preview";
import {
  editorJsonToMarkdown,
  inlineMarkdownToHtml as sharedInlineMarkdownToHtml,
  markdownToHtml as sharedMarkdownToHtml,
  normalizeRichText,
  type RichTextOptions,
} from "@ryansle/shared-utils/rich-text";
import type { JSONContent } from "@tiptap/core";

export {
  isThematicBreak,
  parseHeadingLine,
  parseInlineMarkdown,
  parseListLine,
  toggleTaskLine,
  tokenizeLinks,
} from "@ryansle/shared-utils/rich-text";

/** RMT stores one block per line, so every blank line is an empty paragraph. */
const rmtFormat: RichTextOptions = { blockGap: "none", headings: true };

const linkClassName =
  "relative z-10 font-medium text-blue-700 underline underline-offset-2 hover:text-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 dark:text-blue-300 dark:hover:text-blue-200";

const normalizeRichTextValue = (value: unknown) => normalizeRichText(value);

const inlineMarkdownToHtml = (
  value: string,
  { linkify = false }: { linkify?: boolean } = {},
) =>
  sharedInlineMarkdownToHtml(value, {
    linkify,
    linkAttributes: { class: linkClassName },
  });

const markdownToHtml = (markdown: unknown) =>
  sharedMarkdownToHtml(markdown, rmtFormat);

const tiptapJsonToMarkdown = (json: JSONContent) =>
  editorJsonToMarkdown(json, rmtFormat);

/** Shortens stored text for cards. */
const getMarkdownPreview = (value: string, options?: MarkdownPreviewOptions) =>
  shortenMarkdown(normalizeRichTextValue(value), options);

export type { MarkdownPreviewOptions };
export {
  getMarkdownPreview,
  inlineMarkdownToHtml,
  linkClassName,
  markdownToHtml,
  normalizeRichTextValue,
  tiptapJsonToMarkdown,
};
