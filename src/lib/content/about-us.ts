import { z } from "zod";
import { headingStyleSchema } from "@/lib/admin/page-blocks";

export const aboutSectionSchema = z.object({
  id: z.string().trim().min(1).max(80),
  heading: z.string().trim().min(1, "Section heading is required.").max(200),
  headingStyle: headingStyleSchema.optional(),
  contentHtml: z.string().max(30000).default(""),
  mediaId: z.string().trim().max(120).nullable().optional(),
  layout: z.enum(["text-only", "image-left", "image-right", "image-top"]).default("text-only"),
  imageWidth: z.enum(["small", "medium", "large", "full"]).default("medium"),
  imageRadius: z.enum(["none", "sm", "md", "lg"]).default("md")
});

export type AboutSection = z.infer<typeof aboutSectionSchema>;

export const aboutPageDataSchema = z.object({
  draft: z.array(aboutSectionSchema).max(50).default([]),
  published: z.array(aboutSectionSchema).max(50).default([])
});

export type AboutPageData = z.infer<typeof aboutPageDataSchema>;

export function mergeAboutPageData(raw: unknown): AboutPageData {
  if (!raw || typeof raw !== "object") {
    return { draft: [], published: [] };
  }
  const container = raw as { aboutPage?: unknown };
  const candidate = container.aboutPage ?? raw;
  const parsed = aboutPageDataSchema.safeParse(candidate);
  return parsed.success ? parsed.data : { draft: [], published: [] };
}

/**
 * Strips potentially unsafe tags, attributes, and javascript:/data: URLs
 * before rendering rich-text HTML on the public About Us page.
 */
export function sanitizeAboutHtml(html: string): string {
  if (!html) return "";
  return html
    .replace(/<(script|style|iframe|object|embed)[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<(script|style|iframe|object|embed)[^>]*\/?>/gi, "")
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/href\s*=\s*(["'])\s*(?:javascript|data|vbscript):[^"']*\1/gi, 'href="#"');
}
