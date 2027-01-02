import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { resolveMediaUrlsBatch } from "@/lib/content/media-url";
import { mergeAboutPageData } from "@/lib/content/about-us";
import { AdminShell } from "@/components/admin-shell";
import { AboutUsEditor, type AboutEditorSection } from "@/components/admin/about-us-editor";
import "../admin.css";

export const dynamic = "force-dynamic";

export default async function AdminAboutUsPage() {
  const session = await requireAdmin("editor");
  const supabase = await createSupabaseServerClient();
  const db = createSupabaseAdminClient() ?? supabase;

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

  const previewMap = new Map<string, string>();
  if (db && mediaIds.length > 0) {
    const { data: rows } = await db
      .from("media")
      .select("id, path")
      .in("id", mediaIds)
      .is("deleted_at", null);
    const { urls } = await resolveMediaUrlsBatch((rows ?? []).map((r) => r.path as string));
    for (const r of rows ?? []) {
      const u = urls.get(r.path as string);
      if (u) previewMap.set(r.id as string, u);
    }
  }

  const initialSections: AboutEditorSection[] = aboutData.draft.map((s) => ({
    ...s,
    previewUrl: s.mediaId ? previewMap.get(s.mediaId) : undefined
  }));

  return (
    <AdminShell session={session} active="pages" title="About Us Page Builder">
      <AboutUsEditor initialSections={initialSections} />
    </AdminShell>
  );
}
