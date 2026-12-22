import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminShell } from "@/components/admin-shell";
import { DestinationsList } from "@/components/admin/destinations-list";
import "../admin.css";

export const dynamic = "force-dynamic";

export default async function AdminDestinationsPage() {
  const session = await requireAdmin("editor");
  const supabase = await createSupabaseServerClient();

  const { data } = supabase
    ? await supabase
        .from("destinations")
        .select("id, slug, name, state, region, sort_order, status")
        .is("deleted_at", null)
        .order("sort_order", { ascending: true })
    : { data: [] };

  return (
    <AdminShell session={session} active="destinations" title="Destinations & itineraries">
      <DestinationsList rows={(data ?? []) as Parameters<typeof DestinationsList>[0]["rows"]} />
    </AdminShell>
  );
}
