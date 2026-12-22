import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminShell } from "@/components/admin-shell";
import { ProgrammesManager, type ProgRow } from "@/components/admin/programmes-manager";
import type { MediaOption } from "@/components/admin/destination-editor";
import "../admin.css";

export const dynamic = "force-dynamic";

export default async function AdminProgrammesPage() {
  const session = await requireAdmin("editor");
  const supabase = await createSupabaseServerClient();

  const [{ data: progRows }, { data: mediaRows }] = supabase
    ? await Promise.all([
        supabase
          .from("programmes")
          .select("id, slug, name, description, cover_media_id, sort_order, status")
          .is("deleted_at", null)
          .order("sort_order", { ascending: true }),
        supabase
          .from("media")
          .select("id, alt, path, consent_confirmed")
          .is("deleted_at", null)
          .order("created_at", { ascending: false })
      ])
    : [{ data: [] }, { data: [] }];

  return (
    <AdminShell session={session} active="programmes" title="Programmes">
      <ProgrammesManager
        programmes={(progRows ?? []) as ProgRow[]}
        media={(mediaRows ?? []) as MediaOption[]}
      />
    </AdminShell>
  );
}
