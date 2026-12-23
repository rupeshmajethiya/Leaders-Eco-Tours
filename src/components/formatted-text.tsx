import { Fragment, type ReactNode } from "react";

/**
 * Safely renders **bold** segments and line breaks as plain React elements.
 * Emojis are plain Unicode and render natively. Zero dangerouslySetInnerHTML / XSS risk.
 */
function renderInline(line: string, lineKey: string): ReactNode[] {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={`${lineKey}-${idx}`}>{part.slice(2, -2)}</strong>;
    }
    return <Fragment key={`${lineKey}-${idx}`}>{part}</Fragment>;
  });
}

export function FormattedText({ text }: { text: string }) {
  const lines = text.split(/\r?\n/);
  return (
    <>
      {lines.map((line, i) => (
        <Fragment key={i}>
          {renderInline(line, String(i))}
          {i < lines.length - 1 && <br />}
        </Fragment>
      ))}
    </>
  );
}
