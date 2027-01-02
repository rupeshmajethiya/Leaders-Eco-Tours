import { z } from "zod";

export const heroSlideSchema = z.object({
  id: z.string().trim().min(1).max(120),
  mediaId: z.string().trim().min(1, "Slide image is required.").max(120),
  alt: z.string().trim().max(300).default(""),
  enabled: z.boolean().default(true),
  sortOrder: z.number().int().min(0).default(0)
});

export type HeroSlide = z.infer<typeof heroSlideSchema>;

export const heroCarouselSettingsSchema = z.object({
  slides: z.array(heroSlideSchema).max(20, "Maximum 20 carousel slides allowed.")
});

export function mergeHeroCarouselSlides(raw: unknown): HeroSlide[] {
  if (!raw || typeof raw !== "object") return [];
  const r = raw as { slides?: unknown };
  if (!Array.isArray(r.slides)) return [];

  return r.slides
    .map((item, idx) => {
      const parsed = heroSlideSchema.safeParse({
        ...(typeof item === "object" && item ? item : {}),
        sortOrder:
          typeof item === "object" &&
          item &&
          typeof (item as { sortOrder?: unknown }).sortOrder === "number"
            ? (item as { sortOrder: number }).sortOrder
            : idx
      });
      return parsed.success ? parsed.data : null;
    })
    .filter((s): s is HeroSlide => s !== null)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}
