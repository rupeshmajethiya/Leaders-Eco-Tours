import { z } from "zod";
import { contentStatusSchema, slugSchema } from "./schemas";

export const RESERVED_PAGE_SLUGS = new Set([
  "admin",
  "api",
  "auth",
  "book",
  "camps",
  "destinations",
  "privacy",
  "volunteer-with-us",
  "robots.txt",
  "sitemap.xml",
  "opengraph-image",
  "icon",
  "favicon.ico"
]);

export const safeHrefSchema = z
  .string()
  .trim()
  .min(1)
  .max(400)
  .refine(
    (val) =>
      val.startsWith("/") ||
      val.startsWith("#") ||
      val.startsWith("https://") ||
      val.startsWith("http://") ||
      val.startsWith("tel:") ||
      val.startsWith("mailto:"),
    "Use a relative path (/...), anchor (#...), https://, tel:, or mailto: link."
  );

export const headingStyleSchema = z.object({
  fontSizeDesktop: z.number().min(14).max(72).optional(),
  fontSizeMobile: z.number().min(14).max(56).optional(),
  fontWeight: z.enum(["400", "500", "600", "700"]).optional(),
  color: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  textAlign: z.enum(["left", "center", "right"]).optional(),
  letterSpacing: z.number().min(-0.1).max(0.3).optional()
});

export type HeadingStyle = z.output<typeof headingStyleSchema>;

export const pageBlockSchema = z.discriminatedUnion("type", [
  z.object({
    id: z.string().min(1).max(60),
    type: z.literal("heading"),
    text: z.string().trim().min(1).max(200),
    level: z.enum(["h2", "h3"]).default("h2"),
    subtitle: z.string().trim().max(400).default(""),
    headingStyle: headingStyleSchema.optional()
  }),
  z.object({
    id: z.string().min(1).max(60),
    type: z.literal("text"),
    body: z.string().trim().min(1).max(8000)
  }),
  z.object({
    id: z.string().min(1).max(60),
    type: z.literal("photo"),
    mediaId: z.string().trim().max(120).default(""),
    caption: z.string().trim().max(300).default("")
  }),
  z.object({
    id: z.string().min(1).max(60),
    type: z.literal("gallery"),
    mediaIds: z.array(z.string().trim().min(1).max(120)).max(24).default([])
  }),
  z.object({
    id: z.string().min(1).max(60),
    type: z.literal("itinerary"),
    heading: z.string().trim().max(160).default("Itinerary"),
    headingStyle: headingStyleSchema.optional(),
    items: z
      .array(
        z.object({
          day: z.number().int().min(1).max(60),
          title: z.string().trim().min(1).max(160),
          text: z.string().trim().max(1500).default("")
        })
      )
      .max(40)
      .default([])
  }),
  z.object({
    id: z.string().min(1).max(60),
    type: z.literal("faq"),
    heading: z.string().trim().max(160).default("Frequently asked questions"),
    headingStyle: headingStyleSchema.optional(),
    items: z
      .array(
        z.object({
          question: z.string().trim().min(1).max(300),
          answer: z.string().trim().min(1).max(2000)
        })
      )
      .max(40)
      .default([])
  }),
  z.object({
    id: z.string().min(1).max(60),
    type: z.literal("cards"),
    heading: z.string().trim().max(160).default(""),
    headingStyle: headingStyleSchema.optional(),
    subtitle: z.string().trim().max(400).default(""),
    columns: z.enum(["2", "3"]).default("3"),
    items: z
      .array(
        z.object({
          title: z.string().trim().min(1).max(160),
          text: z.string().trim().max(800).default("")
        })
      )
      .max(24)
      .default([])
  }),
  z.object({
    id: z.string().min(1).max(60),
    type: z.literal("cta"),
    heading: z.string().trim().min(1).max(200),
    headingStyle: headingStyleSchema.optional(),
    text: z.string().trim().max(600).default(""),
    buttonLabel: z.string().trim().min(1).max(80),
    buttonHref: safeHrefSchema
  })
]);

export type PageBlock = z.output<typeof pageBlockSchema>;

export const EDITABLE_DEDICATED_PAGE_SLUGS = new Set(["volunteer-with-us"]);

export const pageInputSchema = z.object({
  id: z.string().uuid().optional(),
  slug: slugSchema.refine(
    (s) => !RESERVED_PAGE_SLUGS.has(s) || EDITABLE_DEDICATED_PAGE_SLUGS.has(s),
    "This URL slug is reserved by the site."
  ),
  title: z.string().trim().min(2).max(160),
  seo_title: z.string().trim().max(160).default(""),
  seo_description: z.string().trim().max(320).default(""),
  blocks: z.array(pageBlockSchema).max(60).default([]),
  status: contentStatusSchema.default("draft")
});

export type PageInput = z.output<typeof pageInputSchema>;
