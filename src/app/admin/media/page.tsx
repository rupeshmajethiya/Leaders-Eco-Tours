import { requireAdmin } from "@/lib/auth/require-admin";
import { getAdminCopy } from "@/lib/content";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { resolveMediaUrl } from "@/lib/content/media-url";
import { AdminShell } from "@/components/admin-shell";
import { MediaManager, type MediaLibraryRow } from "@/components/admin/media-manager";
import "../admin.css";

export const dynamic = "force-dynamic";

export default async function AdminMediaPage() {
  const [session, copy] = await Promise.all([requireAdmin("editor"), getAdminCopy()]);
  const supabase = await createSupabaseServerClient();

  const { data } = supabase
    ? await supabase
        .from("media")
        .select("id, path, alt, credit, author, license, illustrative, consent_confirmed, width, height")
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
    : { data: [] };

  const items: MediaLibraryRow[] = await Promise.all(
    (data ?? []).map(async (row) => ({
      id: row.id as string,
      path: row.path as string,
      previewUrl: await resolveMediaUrl(row.path as string),
      alt: row.alt as string,
      credit: (row.credit as string) ?? "",
      author: (row.author as string) ?? "",
      license: (row.license as string) ?? "",
      illustrative: Boolean(row.illustrative),
      consent_confirmed: Boolean(row.consent_confirmed),
      width: (row.width as number | null) ?? null,
      height: (row.height as number | null) ?? null
    }))
  );

  return (
    <AdminShell session={session} active="media" title="Media library">
      <MediaManager items={items} copy={copy.media} />
    </AdminShell>
  );
}
