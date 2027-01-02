"use client";
import { useEffect, useRef, type MouseEvent } from "react";

export function RichTextEditor({
  value,
  onChange
}: {
  value: string;
  onChange: (html: string) => void;
}) {
  const editorRef = useRef<HTMLDivElement>(null);
  const savedRangeRef = useRef<Range | null>(null);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (el.innerHTML !== value) {
      el.innerHTML = value || "";
    }
  }, [value]);

  function saveSelection() {
    const el = editorRef.current;
    const sel = window.getSelection();
    if (!el || !sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (el.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange();
    }
  }

  function restoreSelection() {
    const el = editorRef.current;
    const range = savedRangeRef.current;
    if (!el || !range) return;
    el.focus();
    const sel = window.getSelection();
    if (!sel) return;
    sel.removeAllRanges();
    sel.addRange(range);
  }

  function preventFocusLoss(e: MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
  }

  function exec(command: string, arg?: string) {
    const el = editorRef.current;
    if (!el) return;
    restoreSelection();
    el.focus();
    document.execCommand(command, false, arg);
    saveSelection();
    onChange(el.innerHTML);
  }

  function handleLink() {
    saveSelection();
    const url = window.prompt("Enter link URL (https://... or /path):");
    if (!url) return;
    const trimmed = url.trim();
    if (
      !trimmed.startsWith("https://") &&
      !trimmed.startsWith("http://") &&
      !trimmed.startsWith("/") &&
      !trimmed.startsWith("mailto:") &&
      !trimmed.startsWith("tel:")
    ) {
      window.alert("Please enter a valid https://, http://, mailto:, tel:, or / path URL.");
      return;
    }
    exec("createLink", trimmed);
  }

  return (
    <div style={{ border: "1px solid rgba(27, 69, 53, 0.25)", borderRadius: "0.4rem", overflow: "hidden", background: "#fff" }}>
      <div
        role="toolbar"
        aria-label="Rich text formatting"
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.25rem",
          padding: "0.4rem 0.5rem",
          borderBottom: "1px solid rgba(27, 69, 53, 0.14)",
          background: "#f4f8f6"
        }}
      >
        <button type="button" className="admin-mini-btn" onMouseDown={preventFocusLoss} onClick={() => exec("formatBlock", "P")} title="Paragraph">P</button>
        <button type="button" className="admin-mini-btn" onMouseDown={preventFocusLoss} onClick={() => exec("formatBlock", "H3")} title="Subheading">H3</button>
        <button type="button" className="admin-mini-btn" onMouseDown={preventFocusLoss} onClick={() => exec("bold")} title="Bold"><strong>B</strong></button>
        <button type="button" className="admin-mini-btn" onMouseDown={preventFocusLoss} onClick={() => exec("italic")} title="Italic"><em>I</em></button>
        <button type="button" className="admin-mini-btn" onMouseDown={preventFocusLoss} onClick={() => exec("insertUnorderedList")} title="Bullet list">• List</button>
        <button type="button" className="admin-mini-btn" onMouseDown={preventFocusLoss} onClick={() => exec("insertOrderedList")} title="Numbered list">1. List</button>
        <button type="button" className="admin-mini-btn" onMouseDown={preventFocusLoss} onClick={handleLink} title="Insert link">Link</button>
      </div>
      <div
        ref={editorRef}
        className="rich-text-editable"
        contentEditable
        suppressContentEditableWarning
        onMouseUp={saveSelection}
        onKeyUp={saveSelection}
        onBlur={saveSelection}
        onInput={(e) => {
          saveSelection();
          onChange(e.currentTarget.innerHTML);
        }}
        style={{
          minHeight: "180px",
          padding: "0.75rem 0.9rem",
          outline: "none",
          lineHeight: 1.6,
          color: "#14261f"
        }}
      />
      <style>{`
        .rich-text-editable ul { list-style: disc; padding-left: 1.5rem; margin: 0.5rem 0; }
        .rich-text-editable ol { list-style: decimal; padding-left: 1.5rem; margin: 0.5rem 0; }
        .rich-text-editable li { margin: 0.25rem 0; }
        .rich-text-editable p { margin: 0.5rem 0; }
        .rich-text-editable h3 { font-size: 1.15rem; font-weight: 700; margin: 0.75rem 0 0.35rem; }
        .rich-text-editable a { color: #135a60; text-decoration: underline; }
      `}</style>
    </div>
  );
}
