export type FooterBackgroundPosition = "center" | "top" | "bottom";
export type FooterBackgroundHeight = "compact" | "standard" | "tall";

export type FooterBackgroundSettings = {
  mediaId: string | null;
  position: FooterBackgroundPosition;
  overlay: number;
  height: FooterBackgroundHeight;
};

export const DEFAULT_FOOTER_BACKGROUND_SETTINGS: FooterBackgroundSettings = {
  mediaId: null,
  position: "center",
  overlay: 45,
  height: "standard"
};

export function mergeFooterBackgroundSettings(raw: unknown): FooterBackgroundSettings {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_FOOTER_BACKGROUND_SETTINGS };
  }
  const r = raw as Partial<FooterBackgroundSettings>;

  const mediaId =
    typeof r.mediaId === "string" && r.mediaId.trim() ? r.mediaId.trim() : null;

  const position: FooterBackgroundPosition =
    r.position === "top" || r.position === "bottom" || r.position === "center"
      ? r.position
      : DEFAULT_FOOTER_BACKGROUND_SETTINGS.position;

  const overlay =
    typeof r.overlay === "number" && Number.isFinite(r.overlay)
      ? Math.max(0, Math.min(80, Math.round(r.overlay)))
      : DEFAULT_FOOTER_BACKGROUND_SETTINGS.overlay;

  const height: FooterBackgroundHeight =
    r.height === "compact" || r.height === "tall" || r.height === "standard"
      ? r.height
      : DEFAULT_FOOTER_BACKGROUND_SETTINGS.height;

  return { mediaId, position, overlay, height };
}
