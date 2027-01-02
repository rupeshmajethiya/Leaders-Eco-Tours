import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import type { HeadingStyle, PageBlock } from "@/lib/admin/page-blocks";

function headingStyleProps(style?: HeadingStyle): {
  className?: string;
  style?: CSSProperties;
} {
  if (!style || Object.values(style).every((v) => v === undefined)) return {};
  const vars: Record<string, string> = {};
  if (style.fontSizeDesktop !== undefined) vars["--h-fs-desktop"] = `${style.fontSizeDesktop}px`;
  if (style.fontSizeMobile !== undefined) vars["--h-fs-mobile"] = `${style.fontSizeMobile}px`;
  if (style.fontWeight !== undefined) vars["--h-fw"] = style.fontWeight;
  if (style.color !== undefined) vars["--h-color"] = style.color;
  if (style.textAlign !== undefined) vars["--h-align"] = style.textAlign;
  if (style.letterSpacing !== undefined) vars["--h-ls"] = `${style.letterSpacing}em`;
  return { className: "cms-custom-heading", style: vars as CSSProperties };
}

export type ResolvedMediaMap = Record<string, { url: string; alt: string }>;

const ALLOWED_HTML_TAGS = new Set([
  "p",
  "br",
  "h3",
  "strong",
  "b",
  "em",
  "i",
  "ul",
  "ol",
  "li",
  "a"
]);

function isSafeHref(raw: string): boolean {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return false;
  return (
    trimmed.startsWith("/") ||
    trimmed.startsWith("#") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("mailto:") ||
    trimmed.startsWith("tel:")
  );
}

function escapeAttr(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function sanitizeRichHtml(input: string): string {
  // Remove dangerous container elements including their contents
  const stripped = input
    .replace(/<(script|style|iframe|object|embed|svg|math)[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "");

  return stripped.replace(/<\/?([a-z0-9]+)([^>]*)>/gi, (_match, rawTag: string, rawAttrs: string) => {
    const tag = rawTag.toLowerCase();
    if (!ALLOWED_HTML_TAGS.has(tag)) return "";
    const isClosing = _match.startsWith("</");
    if (isClosing) {
      return tag === "br" ? "" : `</${tag}>`;
    }
    if (tag === "br") return "<br />";
    if (tag === "a") {
      const hrefMatch = rawAttrs.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i);
      const href = hrefMatch ? (hrefMatch[1] ?? hrefMatch[2] ?? hrefMatch[3] ?? "") : "";
      if (isSafeHref(href)) {
        return `<a href="${escapeAttr(href.trim())}">`;
      }
      return "<a>";
    }
    return `<${tag}>`;
  });
}

function looksLikeHtml(value: string): boolean {
  return /<\/?(p|br|h3|strong|b|em|i|ul|ol|li|a|div|span)\b/i.test(value);
}

/**
 * Renders structured page blocks safely (plain React elements for plain text,
 * strict allowlist sanitisation for RichTextEditor HTML).
 */
export function PageBlocksRenderer({
  blocks,
  mediaMap
}: {
  blocks: PageBlock[];
  mediaMap: ResolvedMediaMap;
}) {
  return (
    <div className="cms-blocks">
      {blocks.map((block) => {
        switch (block.type) {
          case "heading": {
            const hp = headingStyleProps(block.headingStyle);
            return (
              <section key={block.id} className="cms-block cms-block-heading">
                <div className="container">
                  {block.level === "h3" ? (
                    <h3 className={hp.className} style={hp.style}>{block.text}</h3>
                  ) : (
                    <h2
                      className={`display-h2${hp.className ? ` ${hp.className}` : ""}`}
                      style={hp.style}
                    >
                      {block.text}
                    </h2>
                  )}
                  {block.subtitle && <p className="cms-subtitle">{block.subtitle}</p>}
                </div>
              </section>
            );
          }

          case "text":
            if (looksLikeHtml(block.body)) {
              return (
                <section key={block.id} className="cms-block cms-block-text">
                  <div
                    className="container cms-prose"
                    dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(block.body) }}
                  />
                </section>
              );
            }
            return (
              <section key={block.id} className="cms-block cms-block-text">
                <div className="container cms-prose">
                  {block.body
                    .split(/\n{2,}/)
                    .map((p) => p.trim())
                    .filter(Boolean)
                    .map((paragraph, i) => (
                      <p key={i}>{paragraph}</p>
                    ))}
                </div>
              </section>
            );

          case "photo": {
            const media = block.mediaId ? mediaMap[block.mediaId] : undefined;
            if (!media?.url) return null;
            return (
              <section key={block.id} className="cms-block">
                <div className="container">
                  <figure className="cms-figure">
                    <div className="cms-figure-frame">
                      <Image src={media.url} alt={media.alt} fill sizes="(max-width: 850px) 92vw, 1100px" />
                    </div>
                    {block.caption && <figcaption>{block.caption}</figcaption>}
                  </figure>
                </div>
              </section>
            );
          }

          case "gallery": {
            const items = block.mediaIds
              .map((id) => ({ id, media: mediaMap[id] }))
              .filter((x) => x.media?.url);
            if (items.length === 0) return null;
            return (
              <section key={block.id} className="cms-block">
                <div className="container cms-gallery">
                  {items.map(({ id, media }) => (
                    <div key={id} className="cms-gallery-item">
                      <Image src={media.url} alt={media.alt} fill sizes="(max-width: 680px) 92vw, 31vw" />
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          case "itinerary": {
            const hp = headingStyleProps(block.headingStyle);
            return (
              <section key={block.id} className="cms-block cms-block-mist">
                <div className="container">
                  {block.heading && (
                    <h2
                      className={`display-h2${hp.className ? ` ${hp.className}` : ""}`}
                      style={hp.style}
                    >
                      {block.heading}
                    </h2>
                  )}
                  <ol className="itinerary-timeline">
                    {block.items.map((item, i) => (
                      <li key={i} className="itinerary-day">
                        <div className="itinerary-marker" aria-hidden="true">
                          <span>Day {item.day}</span>
                        </div>
                        <div className="itinerary-card">
                          <h3>{item.title}</h3>
                          {item.text && <p>{item.text}</p>}
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              </section>
            );
          }

          case "faq": {
            const hp = headingStyleProps(block.headingStyle);
            return (
              <section key={block.id} className="cms-block">
                <div className="container cms-faq-list">
                  {block.heading && (
                    <h2
                      className={`display-h2${hp.className ? ` ${hp.className}` : ""}`}
                      style={hp.style}
                    >
                      {block.heading}
                    </h2>
                  )}
                  {block.items.map((item, i) => (
                    <details key={i} className="cms-faq-item">
                      <summary>{item.question}</summary>
                      <p>{item.answer}</p>
                    </details>
                  ))}
                </div>
              </section>
            );
          }

          case "cards": {
            const validItems = block.items.filter((item) => item.title.trim().length > 0);
            if (validItems.length === 0) return null;
            const hp = headingStyleProps(block.headingStyle);
            const gridClass =
              block.columns === "2" ? "cms-cards-grid is-two" : "cms-cards-grid is-three";
            return (
              <section key={block.id} className="cms-block cms-block-cards">
                <div className="container">
                  {block.heading && (
                    <h2
                      className={`display-h2${hp.className ? ` ${hp.className}` : ""}`}
                      style={hp.style}
                    >
                      {block.heading}
                    </h2>
                  )}
                  {block.subtitle && <p className="cms-subtitle">{block.subtitle}</p>}
                  <div className={gridClass}>
                    {validItems.map((item, i) => (
                      <article key={i} className="cms-card-item">
                        <h3>{item.title}</h3>
                        {item.text && <p>{item.text}</p>}
                      </article>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          case "cta": {
            const hp = headingStyleProps(block.headingStyle);
            return (
              <section key={block.id} className="cms-block cms-block-forest">
                <div className="container cms-cta-inner">
                  <div>
                    <h2 className={hp.className} style={hp.style}>{block.heading}</h2>
                    {block.text && <p>{block.text}</p>}
                  </div>
                  <Link href={block.buttonHref} className="button">
                    {block.buttonLabel}
                  </Link>
                </div>
              </section>
            );
          }

          default:
            return null;
        }
      })}
    </div>
  );
}
