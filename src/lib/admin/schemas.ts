import { z } from "zod";
import {
  navigationItemsSchema,
  navigationLabelsSchema
} from "../content/navigation.ts";
import { whyChooseSchema } from "../content/why-choose.ts";

export { navigationItemsSchema, navigationLabelsSchema, whyChooseSchema };

export const contentStatusSchema = z.enum(["draft", "published", "archived"]);

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and hyphens only.");

export const linesToArray = (raw: string): string[] =>
  raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

export const destinationInputSchema = z.object({
  id: z.string().trim().min(1).max(80).optional(),
  name: z.string().trim().min(2).max(120),
  slug: slugSchema,
  state: z.string().trim().min(2).max(80),
  region: z.string().trim().min(2).max(80),
  summary: z.string().trim().max(4000).default(""),
  duration: z.string().trim().max(120).default(""),
  best_season: z.string().trim().max(120).default(""),
  highlights: z.array(z.string().trim().min(1).max(300)).max(30).default([]),
  inclusions: z.array(z.string().trim().min(1).max(300)).max(30).default([]),
  exclusions: z.array(z.string().trim().min(1).max(300)).max(30).default([]),
  seo_title: z.string().trim().max(160).default(""),
  seo_description: z.string().trim().max(320).default(""),
  cover_media_id: z.string().trim().nullable().optional(),
  sort_order: z.number().int().min(0).max(9999).default(0),
  status: contentStatusSchema.default("draft")
});

export const itineraryDayInputSchema = z.object({
  day_number: z.number().int().min(1).max(60),
  title: z.string().trim().min(1).max(160),
  summary: z.string().trim().max(2000).default(""),
  activities: z.array(z.string().trim().min(1).max(300)).max(30).default([]),
  photo_media_id: z.string().trim().nullable().optional()
});

export const itinerarySaveSchema = z.object({
  destination_id: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1).max(160),
  status: contentStatusSchema.default("draft"),
  days: z.array(itineraryDayInputSchema).max(60).default([])
});

export const programmeInputSchema = z.object({
  id: z.string().trim().min(1).max(80).optional(),
  name: z.string().trim().min(2).max(120),
  slug: slugSchema,
  description: z.string().trim().max(1000).default(""),
  cover_media_id: z.string().trim().nullable().optional(),
  sort_order: z.number().int().min(0).max(9999).default(0),
  status: contentStatusSchema.default("draft")
});

export const mediaMetaSchema = z.object({
  id: z.string().trim().min(1).max(120),
  alt: z.string().trim().min(2).max(300),
  credit: z.string().trim().max(300).default(""),
  author: z.string().trim().max(200).default(""),
  license: z.string().trim().max(120).default(""),
  illustrative: z.boolean().default(false),
  consent_confirmed: z.boolean().default(false)
});

export const signedUploadSchema = z.object({
  filename: z.string().trim().min(1).max(160),
  contentType: z.enum(["image/webp", "image/jpeg", "image/png"]),
  sizeBytes: z.number().int().min(1).max(1_500_000)
});

const optionalUrlSchema = z
  .string()
  .trim()
  .max(300)
  .refine(
    (val) => val === "" || val.startsWith("https://") || val.startsWith("http://"),
    "Enter a full URL starting with https:// (or leave blank)."
  )
  .default("");

export const safetyPointSchema = z.object({
  id: z.string().trim().min(1).max(80),
  text: z.string().trim().min(2, "Each safety statement must have at least 2 characters.").max(300),
  placement: z.enum(["safety", "parent"])
});

export const settingsBrandSchema = z.object({
  name: z.string().trim().min(2, "Business name is required.").max(120),
  tagline: z.string().trim().min(2, "Tagline is required.").max(200),
  hero_line: z.string().trim().max(400).default(""),
  phone: z.string().trim().min(6, "Phone display is required.").max(40),
  phone_href: z.string().trim().min(6, "Call link (tel:...) is required.").max(60),
  whatsapp: z.string().trim().url("Enter a valid WhatsApp link starting with https://").max(200),
  email: z.string().trim().max(160).default(""),
  address: z.string().trim().max(400).default("")
});

export const settingsSocialsSchema = z.object({
  social_instagram: optionalUrlSchema,
  social_facebook: optionalUrlSchema,
  social_youtube: optionalUrlSchema
});

export const settingsSafetySchema = z.object({
  safety_points: z.array(safetyPointSchema).max(20).default([])
});

export const heroBackgroundImageSchema = z.object({
  mediaId: z.string().trim().max(120).nullable().default(null)
});

export const footerBackgroundSettingsSchema = z.object({
  mediaId: z.string().trim().max(120).nullable().default(null),
  position: z.enum(["center", "top", "bottom"]).default("center"),
  overlay: z.number().int().min(0).max(80).default(45),
  height: z.enum(["compact", "standard", "tall"]).default("standard")
});

export const settingsNavigationSchema = z.object({
  navigation_items: navigationItemsSchema.optional(),
  navigation_labels: navigationLabelsSchema.optional()
}).refine(
  (data) => Boolean(data.navigation_items || data.navigation_labels),
  "Navigation items are required."
);

export const siteSettingsSchema = settingsBrandSchema
  .merge(settingsSocialsSchema)
  .merge(settingsSafetySchema)
  .merge(
    z.object({
      navigation_items: navigationItemsSchema.optional(),
      navigation_labels: navigationLabelsSchema.optional()
    })
  );
