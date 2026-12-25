import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { resolveMediaUrl } from "@/lib/content/media-url";
import { RESERVED_PAGE_SLUGS, type PageBlock } from "@/lib/admin/page-blocks";
import { PageBlocksRenderer, type ResolvedMediaMap } from "@/components/page-blocks-renderer";
import { PageTitleStrip } from "@/components/page-title-strip";

export const revalidate = 3600;

type Props = { params: Promise<{ pageSlug: string }> };

async function getPublishedPage(slug: string) {
  if (RESERVED_PAGE_SLUGS.has(slug)) return null;
  const db = createSupabaseAdminClient();
  if (!db) return null;

  const { data } = await db
    .from("pages")
    .select("id, slug, title, seo_title, seo_description, blocks, status")
    .eq("slug", slug)
    .eq("status", "published")
    .is("deleted_at", null)
    .maybeSingle();

  return data;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { pageSlug } = await params;
  const page = await getPublishedPage(pageSlug);
  if (!page) return {};
  return {
    title: (page.seo_title as string) || (page.title as string),
    description: (page.seo_description as string) || undefined,
    alternates: { canonical: `/${page.slug}` }
  };
}

export default async function CustomCmsPage({ params }: Props) {
  const { pageSlug } = await params;
  const page = await getPublishedPage(pageSlug);
  if (!page) notFound();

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
    <main id="main" className="cms-page">
      <PageTitleStrip
        title={page.title as string}
        description={(page.seo_description as string) || undefined}
      />
      <PageBlocksRenderer blocks={blocks} mediaMap={mediaMap} />
    </main>
  );
}
