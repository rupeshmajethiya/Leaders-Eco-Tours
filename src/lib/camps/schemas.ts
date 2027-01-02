import { z } from "zod";

export const campSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, "Slug must be at least 2 characters.")
  .max(90)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and hyphens only.");

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

/** Converts optional rupee string from admin input to integer paise (or null when empty). */
export function rupeesToPaise(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined) return null;
  const str = String(raw).replace(/,/g, "").trim();
  if (str === "") return null;
  const num = Number(str);
  if (!Number.isFinite(num) || num < 0) {
    throw new Error("Enter a valid non-negative price in rupees.");
  }
  return Math.round(num * 100);
}

export function paiseToRupeesInput(paise: number | null | undefined): string {
  if (paise === null || paise === undefined) return "";
  return paise % 100 === 0 ? String(paise / 100) : (paise / 100).toFixed(2);
}

export function formatRupees(paise: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: paise % 100 === 0 ? 0 : 2
  }).format(paise / 100);
}

export const categoryInputSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2, "Category name is required.").max(100),
  slug: campSlugSchema,
  intro: z.string().trim().max(1000).default(""),
  card_media_id: z.string().trim().nullable().optional(),
  banner_media_id: z.string().trim().nullable().optional(),
  sort_order: z.number().int().min(0).max(9999).default(0),
  visible: z.boolean().default(true),
  seo_title: z.string().trim().max(160).default(""),
  seo_description: z.string().trim().max(320).default("")
});

const GOOGLE_DRIVE_HOSTS = new Set(["drive.google.com", "docs.google.com"]);

export function isValidGoogleDriveUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" && GOOGLE_DRIVE_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export const googleDriveUrlSchema = z
  .string()
  .trim()
  .max(500, "Google Drive link must be 500 characters or fewer.")
  .refine(
    (val) => val === "" || isValidGoogleDriveUrl(val),
    "Enter a valid Google Drive sharing URL starting with https://drive.google.com/ or https://docs.google.com/ (or leave empty)."
  )
  .default("");

export const campFaqItemSchema = z.object({
  question: z.string().trim().min(1, "FAQ question is required.").max(300),
  answer: z.string().trim().min(1, "FAQ answer is required.").max(3000)
});

export type CampFaqItem = z.infer<typeof campFaqItemSchema>;

export const campInputSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2, "Camp name is required.").max(140),
  slug: campSlugSchema,
  location: z.string().trim().max(140).default(""),
  short_summary: z.string().trim().max(400).default(""),
  overview: z.string().trim().max(6000).default(""),
  duration: z.string().trim().max(120).default(""),
  dates: z.string().trim().max(1000).default(""),
  age_group: z.string().trim().max(120).default(""),
  highlights: z.array(z.string().trim().min(1).max(1000)).max(120).default([]),
  inclusions: z.array(z.string().trim().min(1).max(300)).max(40).default([]),
  exclusions: z.array(z.string().trim().min(1).max(300)).max(40).default([]),
  things_to_carry: z.array(z.string().trim().min(1).max(300)).max(50).default([]),
  faqs: z.array(campFaqItemSchema).max(50).default([]),
  price_rupees: z.string().max(30).default(""),
  price_note: z.string().trim().max(1000).default(""),
  hero_media_id: z.string().trim().nullable().optional(),
  gallery_media_ids: z.array(z.string().trim().min(1).max(120)).max(60).default([]),
  gallery_captions: z.record(z.string(), z.string().trim().max(300)).default({}),
  gallery_cover_media_id: z.string().trim().nullable().optional(),
  itinerary_pdf_path: z.string().trim().max(300).default(""),
  itinerary_pdf_name: z.string().trim().max(200).default(""),
  brochure_drive_url: googleDriveUrlSchema,
  category_ids: z.array(z.string().uuid()).default([]),
  category_sort_orders: z.record(z.string().uuid(), z.coerce.number().int().min(1)).default({}),
  canonical_category_id: z.string().uuid().nullable().optional(),
  is_placeholder: z.boolean().default(false),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  seo_title: z.string().trim().max(160).default(""),
  seo_description: z.string().trim().max(320).default("")
});

export const pdfUploadSchema = z.object({
  filename: z.string().trim().min(1).max(180),
  contentType: z.literal("application/pdf"),
  sizeBytes: z.number().int().min(1).max(10 * 1024 * 1024, "PDF must be 10 MB or smaller.")
});

export const faqDocumentUrlSchema = z
  .string()
  .trim()
  .max(1000, "FAQ Document URL must be 1,000 characters or fewer.")
  .refine((val) => {
    if (val === "") return true;
    if (val.startsWith("/") && !val.startsWith("//")) return true;
    try {
      const parsed = new URL(val);
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch {
      return false;
    }
  }, "Enter a valid path starting with / or a URL starting with https:// or http:// (or leave blank).")
  .default("");

export const campSettingsSchema = z.object({
  navLabel: z.string().trim().min(1).max(40),
  sectionHeading: z.string().trim().min(1).max(120),
  sectionIntro: z.string().trim().max(500).default(""),
  categoryTitleSuffix: z.string().trim().max(80).default("Leaders Eco Tours"),
  categoryEmptyHeading: z.string().trim().min(1).max(140),
  categoryEmptyText: z.string().trim().max(400).default(""),
  faqDocumentUrl: faqDocumentUrlSchema,
  detailLabels: z.object({
    overview: z.string().trim().min(1).max(60),
    gallery: z.string().trim().min(1).max(60),
    location: z.string().trim().min(1).max(60),
    duration: z.string().trim().min(1).max(60),
    dates: z.string().trim().min(1).max(60),
    ageGroup: z.string().trim().min(1).max(60),
    highlights: z.string().trim().min(1).max(60),
    inclusions: z.string().trim().min(1).max(60),
    exclusions: z.string().trim().min(1).max(60),
    thingsToCarry: z.string().trim().min(1).max(60),
    price: z.string().trim().min(1).max(60),
    downloadPdf: z.string().trim().min(1).max(60),
    enquireCta: z.string().trim().min(1).max(60),
    alsoIn: z.string().trim().min(1).max(60)
  })
});
