import type { CSSProperties } from "react";
import type { AboutSection } from "@/lib/content/about-us";
import { sanitizeAboutHtml } from "@/lib/content/about-us";

const WIDTH_MAX: Record<AboutSection["imageWidth"], string> = {
  small: "280px",
  medium: "420px",
  large: "580px",
  full: "100%"
};

const RADIUS_VAL: Record<AboutSection["imageRadius"], string> = {
  none: "0",
  sm: "0.35rem",
  md: "0.65rem",
  lg: "1.15rem"
};

function headingVars(section: AboutSection): { className?: string; style?: CSSProperties } {
  const s = section.headingStyle;
  if (!s || Object.values(s).every((v) => v === undefined)) return {};
  const vars: Record<string, string> = {};
  if (s.fontSizeDesktop !== undefined) vars["--h-fs-desktop"] = `${s.fontSizeDesktop}px`;
  if (s.fontSizeMobile !== undefined) vars["--h-fs-mobile"] = `${s.fontSizeMobile}px`;
  if (s.fontWeight !== undefined) vars["--h-fw"] = s.fontWeight;
  if (s.color !== undefined) vars["--h-color"] = s.color;
  if (s.textAlign !== undefined) vars["--h-align"] = s.textAlign;
  if (s.letterSpacing !== undefined) vars["--h-ls"] = `${s.letterSpacing}em`;
  return { className: "cms-custom-heading", style: vars as CSSProperties };
}

export function AboutSectionsView({
  sections,
  mediaUrls
}: {
  sections: AboutSection[];
  mediaUrls: Record<string, { url: string; alt: string }>;
}) {
  return (
    <div className="cms-blocks">
      {sections.map((section) => {
        const media = section.mediaId ? mediaUrls[section.mediaId] : undefined;
        const showImage = Boolean(media?.url) && section.layout !== "text-only";
        const hp = headingVars(section);
        const safeHtml = sanitizeAboutHtml(section.contentHtml);

        const imgEl = showImage && media ? (
          <div
            style={{
              width: "100%",
              maxWidth: WIDTH_MAX[section.imageWidth],
              borderRadius: RADIUS_VAL[section.imageRadius],
              overflow: "hidden",
              flexShrink: 0,
              margin: section.layout === "image-top" ? "0 auto 1.25rem" : undefined
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={media.url}
              alt={media.alt || section.heading}
              style={{ width: "100%", height: "auto", display: "block", objectFit: "cover" }}
            />
          </div>
        ) : null;

        const textEl = (
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2
              className={`display-h2${hp.className ? ` ${hp.className}` : ""}`}
              style={{ marginBottom: "0.9rem", ...(hp.style ?? {}) }}
            >
              {section.heading}
            </h2>
            {safeHtml ? (
              <div
                className="cms-prose"
                style={{ lineHeight: 1.65 }}
                dangerouslySetInnerHTML={{ __html: safeHtml }}
              />
            ) : null}
          </div>
        );

        const isSideBySide =
          showImage && (section.layout === "image-left" || section.layout === "image-right");

        return (
          <section key={section.id} className="cms-block">
            <div className="container">
              {isSideBySide ? (
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "clamp(1.25rem, 3vw, 2.5rem)",
                    alignItems: "center",
                    flexDirection: section.layout === "image-right" ? "row-reverse" : "row"
                  }}
                >
                  {imgEl}
                  {textEl}
                </div>
              ) : (
                <>
                  {section.layout === "image-top" && imgEl}
                  {textEl}
                </>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
