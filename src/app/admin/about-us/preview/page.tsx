import Link from "next/link";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { resolveMediaUrlsBatch } from "@/lib/content/media-url";
import { mergeAboutPageData } from "@/lib/content/about-us";
import { PageTitleStrip } from "@/components/page-title-strip";
import { AboutSectionsView } from "@/components/about/about-sections-view";

export const dynamic = "force-dynamic";

export default async function AdminAboutUsPreviewPage() {
  await requireAdmin("editor");
  const db = createSupabaseAdminClient();

  const { data } = db
    ? await db
        .from("site_settings")
        .select("homepage_content_settings")
        .eq("id", 1)
        .maybeSingle()
    : { data: null };

  const aboutData = mergeAboutPageData(data?.homepage_content_settings);
  const mediaIds = Array.from(
    new Set(aboutData.draft.map((s) => s.mediaId).filter((id): id is string => Boolean(id)))
  );

  const mediaUrls: Record<string, { url: string; alt: string }> = {};
  if (db && mediaIds.length > 0) {
    const { data: rows } = await db
      .from("media")
      .select("id, path, alt")
      .in("id", mediaIds)
      .is("deleted_at", null);
    const { urls } = await resolveMediaUrlsBatch((rows ?? []).map((r) => r.path as string));
    for (const r of rows ?? []) {
      const u = urls.get(r.path as string);
      if (u) mediaUrls[r.id as string] = { url: u, alt: (r.alt as string) ?? "" };
    }
  }

  return (
    <main id="main" className="cms-page">
      <div className="admin-preview-banner">
        <strong>About Us Draft Preview</strong> — not visible on the live site until published.
        {" · "}
        <Link href="/admin/about-us">Back to editor</Link>
      </div>
      <PageTitleStrip title="About Us" />
      <AboutSectionsView sections={aboutData.draft} mediaUrls={mediaUrls} />
    </main>
  );
}
