import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { resolveMediaUrl } from "@/lib/content/media-url";
import type { PageBlock } from "@/lib/admin/page-blocks";
import { PageBlocksRenderer, type ResolvedMediaMap } from "@/components/page-blocks-renderer";
import "../../../admin.css";

export const dynamic = "force-dynamic";

export default async function PreviewCmsPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireAdmin("editor");
  const supabase = await createSupabaseServerClient();
  if (!supabase) notFound();

  const { data: page } = await supabase
    .from("pages")
    .select("*")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (!page) notFound();

  const blocks = (Array.isArray(page.blocks) ? page.blocks : []) as PageBlock[];
  const mediaIds = new Set<string>();
  for (const b of blocks) {
    if (b.type === "photo" && b.mediaId) mediaIds.add(b.mediaId);
    if (b.type === "gallery") b.mediaIds.forEach((m) => mediaIds.add(m));
  }

  const mediaMap: ResolvedMediaMap = {};
  if (mediaIds.size > 0) {
    const { data: rows } = await supabase
      .from("media")
      .select("id, path, alt")
      .in("id", Array.from(mediaIds));
    await Promise.all(
      (rows ?? []).map(async (r) => {
        const url = await resolveMediaUrl(r.path as string);
        if (url) mediaMap[r.id as string] = { url, alt: r.alt as string };
      })
    );
  }

  return (
    <main id="main" className="cms-page">
      <div className="admin-preview-banner">
        <strong>Preview mode</strong> — Status: {String(page.status)}
        {" · "}
        <Link href={`/admin/pages/${id}`}>Back to editor</Link>
      </div>
      <header className="cms-page-header">
        <div className="container">
          <h1 className="dests-title">{page.title as string}</h1>
        </div>
      </header>
      <PageBlocksRenderer blocks={blocks} mediaMap={mediaMap} />
    </main>
  );
}
