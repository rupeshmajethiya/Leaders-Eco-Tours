"use client";
import { useRef, useState } from "react";
import { FormattedText } from "@/components/formatted-text";

const EMOJI_GROUPS: Array<{ label: string; emojis: string[] }> = [
  {
    label: "Outdoor & camp",
    emojis: ["🏕️", "⛰️", "🏔️", "🌲", "🌿", "🔥", "🧭", "🎒", "🥾", "🗺️", "⛺", "🌄"]
  },
  {
    label: "Nature & wildlife",
    emojis: ["🐾", "🦅", "🦌", "🌳", "🍃", "🌊", "☀️", "🌙", "🌈", "🐦", "🦋", "🌼"]
  },
  {
    label: "Learning & team",
    emojis: ["🎯", "🤝", "⭐", "✨", "🏆", "📚", "🧠", "💪", "🚌", "📸", "🛡️", "🗓️"]
  },
  {
    label: "Highlights",
    emojis: ["✅", "🎉", "📍", "❤️", "💚", "🧡", "🙌", "👏", "😊", "🌟", "➡️", "•"]
  }
];

export function FormattedTextarea({
  name,
  initialValue = "",
  label,
  value: controlledValue,
  onChange,
  maxLength = 1000,
  rows = 4,
  placeholder
}: {
  name?: string;
  initialValue?: string;
  label?: string;
  value?: string;
  onChange?: (value: string) => void;
  maxLength?: number;
  rows?: number;
  placeholder?: string;
}) {
  const [internalValue, setInternalValue] = useState(initialValue);
  const [showEmoji, setShowEmoji] = useState(false);
  const [preview, setPreview] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  const value = controlledValue ?? internalValue;

  const updateValue = (next: string) => {
    setInternalValue(next);
    onChange?.(next);
  };

  const applyWrap = (marker: string, fallbackText: string) => {
    const el = ref.current;
    if (!el) return;
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end);
    const inner = selected || fallbackText;
    const next = `${value.slice(0, start)}${marker}${inner}${marker}${value.slice(end)}`;
    if (next.length > maxLength) return;
    updateValue(next);
    setPreview(false);
    requestAnimationFrame(() => {
      el.focus();
      const innerStart = start + marker.length;
      el.setSelectionRange(innerStart, innerStart + inner.length);
    });
  };

  const insertEmoji = (emoji: string) => {
    const el = ref.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const next = `${value.slice(0, start)}${emoji}${value.slice(end)}`;
    if (next.length > maxLength) return;
    updateValue(next);
    setPreview(false);
    setShowEmoji(false);
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      const pos = start + emoji.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
      e.preventDefault();
      applyWrap("**", "bold text");
    }
  };

  return (
    <div className="admin-fmt-wrap">
      {label && <span className="admin-field-label">{label}</span>}
      <div className="admin-fmt-toolbar" role="toolbar" aria-label="Description formatting">
        <button
          type="button"
          className="admin-fmt-btn admin-fmt-bold"
          title="Bold (Ctrl+B)"
          aria-label="Make selected text bold"
          onClick={() => applyWrap("**", "bold text")}
        >
          <strong>B</strong>
        </button>

        <div className="admin-emoji-anchor">
          <button
            type="button"
            className={showEmoji ? "admin-fmt-btn is-open" : "admin-fmt-btn"}
            aria-expanded={showEmoji}
            aria-label="Insert emoji"
            onClick={() => setShowEmoji((v) => !v)}
          >
            <span aria-hidden="true">😊</span>
            <span>Emoji</span>
          </button>

          {showEmoji && (
            <div className="admin-emoji-popover" role="dialog" aria-label="Emoji picker">
              {EMOJI_GROUPS.map((group) => (
                <div key={group.label} className="admin-emoji-group">
                  <span className="admin-emoji-label">{group.label}</span>
                  <div className="admin-emoji-grid">
                    {group.emojis.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        className="admin-emoji-item"
                        onClick={() => insertEmoji(emoji)}
                        aria-label={`Insert ${emoji}`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          className={preview ? "admin-fmt-btn is-open" : "admin-fmt-btn"}
          aria-pressed={preview}
          onClick={() => {
            setPreview((v) => !v);
            setShowEmoji(false);
          }}
        >
          {preview ? "Edit" : "Preview"}
        </button>

        <span className="admin-fmt-count">
          {value.length}/{maxLength}
        </span>
      </div>

      {/* Hidden input ensures form submission always receives value even when previewing */}
      {name && <input type="hidden" name={name} value={value} />}

      {preview ? (
        <div className="admin-fmt-preview">
          {value.trim() ? (
            <FormattedText text={value} />
          ) : (
            <span className="admin-muted">Nothing written yet.</span>
          )}
        </div>
      ) : (
        <textarea
          ref={ref}
          rows={rows}
          maxLength={maxLength}
          value={value}
          placeholder={placeholder}
          onChange={(e) => updateValue(e.target.value)}
          onKeyDown={onKeyDown}
        />
      )}

      <span className="admin-fmt-hint">
        Select text and press <strong>B</strong> (or Ctrl+B) for <strong>bold</strong>. Use <code>**text**</code> or insert emojis.
      </span>
    </div>
  );
}
