"use client";

import { useState, type KeyboardEvent } from "react";
import { useHydrated } from "@ryanmeetup/hooks";
import { Button, Kbd, RichTextarea } from "@ryanmeetup/ui";

/** Writes a new comment, a reply, or an edit to an existing one. */
export function CommentComposer({
  id,
  label,
  placeholder,
  submitLabel,
  initialBody = "",
  draft = "",
  onDraftChange,
  maxLength,
  autoFocus = false,
  onSubmit,
  onCancel,
}: {
  id: string;
  label: string;
  placeholder?: string;
  submitLabel: string;
  /** The comment being edited. */
  initialBody?: string;
  /** Unposted text to start from, for a composer that comes and goes. */
  draft?: string;
  onDraftChange?: (body: string) => void;
  maxLength?: number;
  autoFocus?: boolean;
  /** Resolves to whether it saved; text that did not save is kept. */
  onSubmit: (body: string) => Promise<boolean>;
  onCancel?: () => void;
}) {
  const [body, setBody] = useState(initialBody || draft);
  const [saving, setSaving] = useState(false);
  // The server can't know the keyboard, so the first render assumes Ctrl.
  const hydrated = useHydrated();
  const appleKeyboard =
    hydrated && /Mac|iPhone|iPad/.test(window.navigator.userAgent);

  async function submit() {
    const text = body.trim();
    if (!text || saving) return;
    setSaving(true);
    if (!initialBody) {
      setBody("");
      onDraftChange?.("");
    }
    const saved = await onSubmit(text);
    if (!saved) {
      setBody((current) => current || text);
      onDraftChange?.(text);
    }
    setSaving(false);
  }

  // Captured so the editor doesn't turn the shortcut into a line break.
  function submitOnShortcut(event: KeyboardEvent) {
    if (event.key !== "Enter" || !(event.metaKey || event.ctrlKey)) return;
    event.preventDefault();
    event.stopPropagation();
    void submit();
  }

  function cancelOnEscape(event: KeyboardEvent) {
    if (event.key !== "Escape" || event.defaultPrevented || !onCancel) return;
    // Claimed even with text to keep, so it can't close a dialog around this.
    event.preventDefault();
    event.stopPropagation();
    if (body === initialBody) onCancel();
  }

  return (
    <div
      className="space-y-2"
      onKeyDownCapture={submitOnShortcut}
      onKeyDown={cancelOnEscape}
    >
      <RichTextarea
        id={id}
        name={id}
        aria-label={label}
        placeholder={placeholder}
        value={body}
        maxLength={maxLength}
        compact
        autoFocus={autoFocus}
        onChange={(event) => {
          setBody(event.target.value);
          onDraftChange?.(event.target.value);
        }}
      />
      <div className="flex items-center justify-end gap-2">
        <p className="mr-auto hidden items-center gap-1.5 text-xs text-black/70 sm:flex dark:text-white/70">
          {appleKeyboard ? (
            <Kbd>
              <span aria-hidden>⌘</span>
              <span className="sr-only">Command</span>
            </Kbd>
          ) : (
            <Kbd>Ctrl</Kbd>
          )}
          <Kbd>Enter</Kbd>
          to {initialBody ? "save" : "post"}
        </p>
        {onCancel && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={saving}
            onClick={onCancel}
          >
            Cancel
          </Button>
        )}
        <Button
          type="button"
          size="sm"
          className={onCancel ? undefined : "w-full sm:w-auto"}
          loading={saving}
          disabled={!body.trim()}
          onClick={() => void submit()}
        >
          {submitLabel}
        </Button>
      </div>
    </div>
  );
}
