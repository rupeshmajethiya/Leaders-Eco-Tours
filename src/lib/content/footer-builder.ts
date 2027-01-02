import { z } from "zod";

export const footerItemSchema = z.object({
  id: z.string().trim().min(1).max(80),
  type: z.enum(["heading", "text", "link", "contact", "social"]),
  label: z.string().trim().min(1, "Item text is required.").max(400),
  href: z.string().trim().max(600).optional(),
  newTab: z.boolean().optional()
});

export type FooterItem = z.infer<typeof footerItemSchema>;

export const footerColumnSchema = z.object({
  id: z.string().trim().min(1).max(80),
  width: z.enum(["auto", "narrow", "normal", "wide"]).default("auto"),
  align: z.enum(["left", "center", "right"]).default("left"),
  gap: z.enum(["tight", "normal", "relaxed"]).default("normal"),
  items: z.array(footerItemSchema)
});

export type FooterColumn = z.infer<typeof footerColumnSchema>;

export const footerContactSchema = z
  .object({
    id: z.string().trim().min(1).max(80),
    type: z.enum(["phone", "whatsapp", "email", "address"]),
    label: z.string().trim().max(120).optional(),
    value: z.string().trim().min(1, "Contact value is required.").max(2000)
  })
  .superRefine((val, ctx) => {
    if (val.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["value"],
        message: "Enter a valid email address."
      });
    }
    if (val.type === "phone" || val.type === "whatsapp") {
      const digits = val.value.replace(/\D/g, "");
      if (!/^[+\d\s\-().]+$/.test(val.value) || digits.length < 7 || digits.length > 15) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["value"],
          message: "Enter a valid phone or WhatsApp number (7–15 digits)."
        });
      }
    }
  });

export type FooterContact = z.infer<typeof footerContactSchema>;

export const footerSocialSchema = z.object({
  id: z.string().trim().min(1).max(80),
  platform: z.enum(["instagram", "facebook", "youtube", "linkedin", "custom"]),
  icon: z.enum(["globe", "instagram", "facebook", "youtube", "linkedin"]).optional(),
  label: z.string().trim().max(80).optional(),
  url: z
    .string()
    .trim()
    .min(1, "Social URL is required.")
    .max(500)
    .refine(
      (v) => v.startsWith("https://") || v.startsWith("http://"),
      "Enter a valid https:// or http:// URL."
    )
});

export type FooterSocial = z.infer<typeof footerSocialSchema>;

export const footerBackgroundSchema = z.object({
  color: z.string().trim().max(40).optional(),
  imageUrl: z.string().trim().max(800).optional(),
  mediaId: z.string().trim().max(120).nullable().optional(),
  overlay: z.number().min(0).max(100).optional(),
  position: z.string().trim().max(60).optional(),
  size: z.enum(["cover", "contain", "auto"]).optional(),
  repeat: z.enum(["no-repeat", "repeat"]).optional()
});

export type FooterBackground = z.infer<typeof footerBackgroundSchema>;

export const footerLandscapeBandSchema = z.object({
  mediaId: z.string().trim().max(120).nullable().optional(),
  imageUrl: z.string().trim().max(800).optional(),
  height: z.enum(["compact", "standard", "tall"]).default("standard"),
  overlay: z.number().min(0).max(80).default(45),
  position: z.enum(["center", "top", "bottom"]).default("center")
});

export type FooterLandscapeBand = z.infer<typeof footerLandscapeBandSchema>;

export const footerConfigSchema = z.object({
  logoUrl: z.string().trim().max(800).optional(),
  logoMediaId: z.string().trim().max(120).nullable().optional(),
  logoWidth: z.number().min(40).max(400).optional(),
  logoHeight: z.number().min(20).max(240).optional(),
  logoMobileWidth: z.number().min(40).max(300).optional(),
  background: footerBackgroundSchema.optional(),
  landscapeBand: footerLandscapeBandSchema.optional(),
  columns: z.array(footerColumnSchema),
  contacts: z.array(footerContactSchema).optional(),
  socials: z.array(footerSocialSchema).optional()
});

export type FooterConfig = z.infer<typeof footerConfigSchema>;

export const footerBuilderStateSchema = z.object({
  draft: footerConfigSchema,
  published: footerConfigSchema.nullable().default(null)
});

export type FooterBuilderState = z.infer<typeof footerBuilderStateSchema>;

// Backwards-compatible alias
export type FooterBuilder = FooterConfig;

export function mergeFooterBuilderState(raw: unknown): FooterBuilderState {
  const empty: FooterBuilderState = { draft: { columns: [] }, published: null };
  if (!raw || typeof raw !== "object") return empty;
  const container = raw as { builderState?: unknown; builder?: unknown };

  if (container.builderState) {
    const parsed = footerBuilderStateSchema.safeParse(container.builderState);
    if (parsed.success) return parsed.data;
  }

  // Backward compatibility with previous single `builder` shape
  if (container.builder) {
    const legacy = footerConfigSchema.safeParse(container.builder);
    if (legacy.success) {
      return { draft: legacy.data, published: null };
    }
  }

  return empty;
}

export function mergeFooterBuilder(raw: unknown): FooterConfig | null {
  const state = mergeFooterBuilderState(raw);
  return state.published && state.published.columns.length > 0 ? state.published : null;
}
