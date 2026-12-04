"use client";

import {
  focusNextField,
  indentListItem,
  ListEditing,
  outdentListItem,
} from "@ryansle/shared-utils/list-editing";
import TaskItem from "@tiptap/extension-task-item";
import TaskList from "@tiptap/extension-task-list";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  forwardRef,
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useRef,
  useState,
  type ChangeEvent,
  type TextareaHTMLAttributes,
} from "react";
import { FiCornerDownRight } from "react-icons/fi";
import { LuIndentDecrease, LuIndentIncrease } from "react-icons/lu";
import { IconButton } from "./IconButton";
import {
  markdownToHtml,
  normalizeRichTextValue,
  tiptapJsonToMarkdown,
} from "./richTextMarkdown";

export type RichTextareaProps = Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  "children"
> & {
  /** Start one line tall and grow with the text, for comments and replies. */
  compact?: boolean;
};

const RichTextarea = forwardRef<HTMLTextAreaElement, RichTextareaProps>(
  (
    {
      value,
      defaultValue,
      onChange,
      onBlur,
      placeholder,
      className,
      disabled,
      compact = false,
      autoFocus = false,
      ...textareaProps
    },
    forwardedRef,
  ) => {
    const controlled = value !== undefined;
    const initialValue = useRef(
      normalizeRichTextValue(value ?? defaultValue ?? ""),
    );
    const hiddenTextarea = useRef<HTMLTextAreaElement>(null);
    const editorReference = useRef<ReturnType<typeof useEditor>>(null);
    const textReference = useRef(initialValue.current);
    const [textValue, setTextValue] = useState(initialValue.current);
    const [focused, setFocused] = useState(false);
    const [, setSelectionVersion] = useState(0);

    useImperativeHandle(forwardedRef, () => hiddenTextarea.current!, []);

    const editor = useEditor({
      content: markdownToHtml(initialValue.current),
      immediatelyRender: false,
      autofocus: autoFocus ? "end" : false,
      extensions: [
        StarterKit.configure({
          heading: {
            levels: [1, 2, 3, 4, 5, 6],
          },
          bulletList: {
            HTMLAttributes: { class: "my-2 list-disc pl-6" },
          },
          orderedList: {
            HTMLAttributes: { class: "my-2 list-decimal pl-6" },
          },
          listItem: {
            HTMLAttributes: { class: "my-1" },
          },
        }),
        TaskList,
        TaskItem.configure({ nested: true }),
        ListEditing.configure({ textToHtml: markdownToHtml }),
      ],
      editorProps: {
        attributes: {
          class: `${compact ? "min-h-11" : "min-h-[120px]"} ProseMirror px-4 py-2.5 text-sm leading-[var(--field-control-line-height,1.5rem)] text-black outline-none [&_h1]:text-2xl [&_h1]:font-bold [&_h2]:text-xl [&_h2]:font-bold [&_h3]:text-lg [&_h3]:font-semibold [&_h4]:text-base [&_h4]:font-semibold [&_h5]:text-sm [&_h5]:font-semibold [&_h6]:text-xs [&_h6]:font-semibold [&_h6]:uppercase [&_h6]:tracking-caps-tight [&_p]:min-h-[var(--field-control-line-height,1.5rem)] dark:text-white`,
          "aria-label":
            typeof textareaProps["aria-label"] === "string"
              ? textareaProps["aria-label"]
              : placeholder || "Rich text editor",
        },
        handleKeyDown: (_view, event) => {
          const currentEditor = editorReference.current;
          if (event.key === "Escape" && currentEditor?.isActive("bulletList")) {
            event.preventDefault();
            event.stopPropagation();
            focusNextField(currentEditor, hiddenTextarea.current);
            return true;
          }
          return false;
        },
      },
      onUpdate: ({ editor: currentEditor }) => {
        const markdown = tiptapJsonToMarkdown(currentEditor.getJSON());
        textReference.current = markdown;
        setTextValue(markdown);
        const textarea = hiddenTextarea.current;
        if (!textarea) return;
        textarea.value = markdown;
        onChange?.({
          target: textarea,
          currentTarget: textarea,
        } as ChangeEvent<HTMLTextAreaElement>);
      },
      onFocus: () => setFocused(true),
      onBlur: ({ event }) => {
        setFocused(false);
        onBlur?.(event as unknown as React.FocusEvent<HTMLTextAreaElement>);
      },
      onSelectionUpdate: () => setSelectionVersion((current) => current + 1),
    });
    editorReference.current = editor;

    const syncEditor = (nextValue: unknown) => {
      const normalized = normalizeRichTextValue(nextValue);
      if (normalized === textReference.current) return;
      textReference.current = normalized;
      setTextValue(normalized);
      if (hiddenTextarea.current) hiddenTextarea.current.value = normalized;
      editor?.commands.setContent(markdownToHtml(normalized), {
        emitUpdate: false,
      });
    };

    // The effects read the latest editor and value without re-subscribing
    // whenever this render's syncEditor closure is replaced.
    const syncEditorFromEffect = useEffectEvent(syncEditor);

    useEffect(() => {
      if (controlled) syncEditorFromEffect(value);
    }, [controlled, value]);

    useEffect(() => {
      editor?.setEditable(!disabled);
    }, [disabled, editor]);

    useEffect(() => {
      if (!editor) return;
      const checkExternalValue = () =>
        syncEditorFromEffect(
          controlled ? value : (hiddenTextarea.current?.value ?? ""),
        );
      const animationFrame = window.requestAnimationFrame(checkExternalValue);
      const interval = window.setInterval(checkExternalValue, 250);
      return () => {
        window.cancelAnimationFrame(animationFrame);
        window.clearInterval(interval);
      };
    }, [controlled, editor, value]);

    const inTaskList = editor?.isActive("taskList") ?? false;
    const inBulletList = editor?.isActive("bulletList") ?? false;
    const showListToolbar = focused && (inTaskList || inBulletList);
    const retainSelection = (event: React.PointerEvent | React.MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();
    };

    return (
      <div
        className={`rich-textarea relative block ${compact ? "min-h-11" : "min-h-[120px]"} w-full max-w-full min-w-0 cursor-text overflow-hidden rounded-lg border border-black/20 bg-white text-sm text-black shadow-sm transition focus-within:border-black/40 focus-within:ring-2 focus-within:ring-black/20 dark:border-white/20 dark:bg-white/10 dark:text-white dark:focus-within:border-white/50 dark:focus-within:ring-white/20 ${disabled ? "cursor-not-allowed opacity-50" : ""} ${className ?? ""}`}
        onClick={() => {
          if (!disabled) editor?.commands.focus();
        }}
      >
        <textarea
          {...textareaProps}
          ref={hiddenTextarea}
          className="sr-only"
          tabIndex={-1}
          disabled={disabled}
          defaultValue={initialValue.current}
          onChange={(event) => {
            syncEditor(event.currentTarget.value);
            onChange?.(event);
          }}
        />
        {!textValue && placeholder && (
          <span className="pointer-events-none absolute top-2.5 right-4 left-4 text-sm leading-[var(--field-control-line-height,1.5rem)] text-black/70 dark:text-white/70">
            {placeholder}
          </span>
        )}
        <EditorContent
          editor={editor}
          className={
            compact ? undefined : showListToolbar ? "pb-0 sm:pb-3" : "pb-3"
          }
        />
        {showListToolbar && (
          <div
            className="relative z-20 mr-2 mb-2 ml-auto flex w-max items-center gap-0.5 rounded-full border border-zinc-700/80 bg-zinc-950/85 p-0.5 text-white shadow-lg backdrop-blur sm:hidden"
            onPointerDown={retainSelection}
            onClick={retainSelection}
          >
            <IconButton
              label="Outdent list item"
              variant="plain"
              className="hover:bg-white/10 disabled:opacity-40"
              onClick={() => editor && outdentListItem(editor)}
            >
              <LuIndentDecrease />
            </IconButton>
            <IconButton
              label="Indent list item"
              variant="plain"
              className="hover:bg-white/10"
              onClick={() => editor && indentListItem(editor)}
            >
              <LuIndentIncrease />
            </IconButton>
            <IconButton
              label="Move to next field"
              variant="plain"
              className="hover:bg-white/10"
              onClick={() => focusNextField(editor, hiddenTextarea.current)}
            >
              <FiCornerDownRight />
            </IconButton>
          </div>
        )}
      </div>
    );
  },
);

RichTextarea.displayName = "RichTextarea";

export { RichTextarea };
