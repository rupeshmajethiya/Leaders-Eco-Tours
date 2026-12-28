import type { Metadata } from "next";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { resolveMediaUrl } from "@/lib/content/media-url";
import { type PageBlock } from "@/lib/admin/page-blocks";
import { DEFAULT_CMS_PAGES } from "@/lib/content/programmes-pages";
import { PageBlocksRenderer, type ResolvedMediaMap } from "@/components/page-blocks-renderer";
import { PageTitleStrip } from "@/components/page-title-strip";
import { VolunteerApplicationForm } from "@/components/volunteer-application-form";

export const revalidate = 60;

async function getVolunteerPage() {
  const db = createSupabaseAdminClient();
  if (db) {
    const { data } = await db
      .from("pages")
      .select("id, slug, title, seo_title, seo_description, blocks, status")
      .eq("slug", "volunteer-with-us")
      .eq("status", "published")
      .is("deleted_at", null)
      .maybeSingle();
    if (data) return data;
  }

  const fallback = DEFAULT_CMS_PAGES["volunteer-with-us"];
  return {
    id: `default-${fallback.slug}`,
    slug: fallback.slug,
    title: fallback.title,
    seo_title: fallback.seoTitle,
    seo_description: fallback.seoDescription,
    blocks: fallback.blocks,
    status: "published"
  };
}

export async function generateMetadata(): Promise<Metadata> {
  const page = await getVolunteerPage();
  return {
    title: (page.seo_title as string) || (page.title as string),
    description: (page.seo_description as string) || undefined,
    alternates: { canonical: "/volunteer-with-us" }
  };
}

export default async function VolunteerWithUsPage() {
  const page = await getVolunteerPage();
  const blocks = (Array.isArray(page.blocks) ? page.blocks : []) as PageBlock[];

  const mediaIds = new Set<string>();
  for (const b of blocks) {
    if (b.type === "photo" && b.mediaId) mediaIds.add(b.mediaId);
    if (b.type === "gallery") b.mediaIds.forEach((id) => mediaIds.add(id));
  }

  const mediaMap: ResolvedMediaMap = {};
  if (mediaIds.size > 0) {
    const db = createSupabaseAdminClient();
    if (db) {
      const { data: rows } = await db
        .from("media")
        .select("id, path, alt")
        .in("id", Array.from(mediaIds))
        .eq("consent_confirmed", true)
        .is("deleted_at", null);
      await Promise.all(
        (rows ?? []).map(async (r) => {
          const url = await resolveMediaUrl(r.path as string);
          if (url) mediaMap[r.id as string] = { url, alt: r.alt as string };
        })
      );
    }
  }

  return (
    <main id="main" className="cms-page volunteer-page">
      <PageTitleStrip
        title={page.title as string}
        description={(page.seo_description as string) || undefined}
      />
      <PageBlocksRenderer blocks={blocks} mediaMap={mediaMap} />
      <section id="volunteer-application" className="section-space volunteer-form-section">
        <div className="container volunteer-form-wrap">
          <VolunteerApplicationForm />
        </div>
      </section>
    </main>
  );
}
