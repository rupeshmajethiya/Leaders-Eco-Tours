import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { resolveMediaUrlsBatch } from "@/lib/content/media-url";
import { mergeAboutPageData } from "@/lib/content/about-us";
import type { PageBlock } from "@/lib/admin/page-blocks";
import { PageBlocksRenderer, type ResolvedMediaMap } from "@/components/page-blocks-renderer";
import { PageTitleStrip } from "@/components/page-title-strip";
import { AboutSectionsView } from "@/components/about/about-sections-view";
import { DEFAULT_CMS_PAGES } from "@/lib/content/programmes-pages";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "About Us — Leaders Eco Tours",
  alternates: { canonical: "/about-us" }
};

export default async function AboutUsPage() {
  const db = createSupabaseAdminClient();

  if (db) {
    const { data: settings } = await db
      .from("site_settings")
      .select("homepage_content_settings")
      .eq("id", 1)
      .maybeSingle();

    const aboutData = mergeAboutPageData(settings?.homepage_content_settings);
    if (aboutData.published.length > 0) {
      const mediaIds = Array.from(
        new Set(
          aboutData.published.map((s) => s.mediaId).filter((id): id is string => Boolean(id))
        )
      );
      const mediaUrls: Record<string, { url: string; alt: string }> = {};
      if (mediaIds.length > 0) {
        const { data: rows } = await db
          .from("media")
          .select("id, path, alt")
          .in("id", mediaIds)
          .eq("consent_confirmed", true)
          .is("deleted_at", null);
        const { urls } = await resolveMediaUrlsBatch((rows ?? []).map((r) => r.path as string));
        for (const r of rows ?? []) {
          const u = urls.get(r.path as string);
          if (u) mediaUrls[r.id as string] = { url: u, alt: (r.alt as string) ?? "" };
        }
      }

      return (
        <main id="main" className="cms-page">
          <PageTitleStrip title="About Us" />
          <AboutSectionsView sections={aboutData.published} mediaUrls={mediaUrls} />
        </main>
      );
    }
  }

  // Fallback: render the existing published about-us page from public.pages unchanged
  const page = db
    ? (
        await db
          .from("pages")
          .select("title, seo_description, blocks")
          .eq("slug", "about-us")
          .eq("status", "published")
          .is("deleted_at", null)
          .maybeSingle()
      ).data
    : null;

  const fallback = page ?? DEFAULT_CMS_PAGES["about-us"];
  if (!fallback) notFound();

  const blocks = (Array.isArray(fallback.blocks) ? fallback.blocks : []) as PageBlock[];
  const mediaIds = new Set<string>();
  for (const b of blocks) {
    if (b.type === "photo" && b.mediaId) mediaIds.add(b.mediaId);
    if (b.type === "gallery") b.mediaIds.forEach((id) => mediaIds.add(id));
  }

  const mediaMap: ResolvedMediaMap = {};
  if (db && mediaIds.size > 0) {
    const { data: rows } = await db
      .from("media")
      .select("id, path, alt")
      .in("id", Array.from(mediaIds))
      .eq("consent_confirmed", true)
      .is("deleted_at", null);
    const { urls } = await resolveMediaUrlsBatch((rows ?? []).map((r) => r.path as string));
    for (const r of rows ?? []) {
      const u = urls.get(r.path as string);
      if (u) mediaMap[r.id as string] = { url: u, alt: (r.alt as string) ?? "" };
    }
  }

  return (
    <main id="main" className="cms-page">
      <PageTitleStrip
        title={(fallback.title as string) || "About Us"}
        description={("seo_description" in fallback ? (fallback.seo_description as string) : undefined) || undefined}
      />
      <PageBlocksRenderer blocks={blocks} mediaMap={mediaMap} />
    </main>
  );
}
