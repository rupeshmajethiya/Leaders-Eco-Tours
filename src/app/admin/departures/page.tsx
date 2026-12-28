import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminShell } from "@/components/admin-shell";
import { DeparturesManager, type DepartureRow } from "@/components/admin/departures-manager";
import "../admin.css";

export const dynamic = "force-dynamic";

export default async function AdminDeparturesPage() {
  const session = await requireAdmin("owner");
  const supabase = await createSupabaseServerClient();

  const [{ data: deps }, { data: campRows }, { data: dests }, { data: progs }] = supabase
    ? await Promise.all([
        supabase.from("departures").select("*").is("deleted_at", null).order("start_date", { ascending: true }),
        supabase.from("camps").select("id, name, slug, status").is("deleted_at", null).neq("status", "archived").order("name", { ascending: true }),
        supabase.from("destinations").select("id, name").is("deleted_at", null).order("sort_order", { ascending: true }),
        supabase.from("programmes").select("id, name").is("deleted_at", null).order("sort_order", { ascending: true })
      ])
    : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }];

  return (
    <AdminShell session={session} active="departures" title="Departures">
      <DeparturesManager
        rows={(deps ?? []) as DepartureRow[]}
        camps={(campRows ?? []) as Array<{ id: string; name: string; slug: string; status: "draft" | "published" | "archived" }>}
        destinations={(dests ?? []) as Array<{ id: string; name: string }>}
        programmes={(progs ?? []) as Array<{ id: string; name: string }>}
      />
    </AdminShell>
  );
}
