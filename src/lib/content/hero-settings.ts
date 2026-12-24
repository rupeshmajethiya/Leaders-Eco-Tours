import { z } from "zod";

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "Choose a valid hex colour (e.g. #133327).");

export const heroSettingsSchema = z.object({
  mediaId: z.string().trim().max(120).nullable().default(null),
  imageOpacity: z
    .number()
    .int()
    .min(0, "Image opacity must be between 0% and 100%.")
    .max(100, "Image opacity must be between 0% and 100%.")
    .default(100),
  overlayEnabled: z.boolean().default(false),
  overlayColor: hexColorSchema.default("#133327"),
  overlayOpacity: z
    .number()
    .int()
    .min(0, "Overlay opacity must be between 0% and 100%.")
    .max(100, "Overlay opacity must be between 0% and 100%.")
    .default(40)
});

export type HeroSettings = z.infer<typeof heroSettingsSchema>;

export const DEFAULT_HERO_SETTINGS: HeroSettings = {
  mediaId: null,
  imageOpacity: 100,
  overlayEnabled: false,
  overlayColor: "#133327",
  overlayOpacity: 40
};

export function mergeHeroSettings(raw: unknown): HeroSettings {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_HERO_SETTINGS };
  const r = raw as Partial<HeroSettings>;

  const imageOpacity =
    typeof r.imageOpacity === "number" && Number.isFinite(r.imageOpacity)
      ? Math.max(0, Math.min(100, Math.round(r.imageOpacity)))
      : DEFAULT_HERO_SETTINGS.imageOpacity;

  const overlayOpacity =
    typeof r.overlayOpacity === "number" && Number.isFinite(r.overlayOpacity)
      ? Math.max(0, Math.min(100, Math.round(r.overlayOpacity)))
      : DEFAULT_HERO_SETTINGS.overlayOpacity;

  const overlayColor =
    typeof r.overlayColor === "string" && /^#[0-9a-fA-F]{6}$/.test(r.overlayColor.trim())
      ? r.overlayColor.trim()
      : DEFAULT_HERO_SETTINGS.overlayColor;

  const mediaId =
    typeof r.mediaId === "string" && r.mediaId.trim()
      ? r.mediaId.trim()
      : null;

  return {
    mediaId,
    imageOpacity,
    overlayEnabled: Boolean(r.overlayEnabled),
    overlayColor,
    overlayOpacity
  };
}
