import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminShell } from "@/components/admin-shell";
import { CampSettingsEditor } from "@/components/admin/camp-settings-editor";
import { mergeCampSettings } from "@/lib/camps/defaults";
import "../../admin.css";

export const dynamic = "force-dynamic";

export default async function AdminCampSettingsPage() {
  const session = await requireAdmin("editor");
  const supabase = await createSupabaseServerClient();

  const { data } = supabase
    ? await supabase
        .from("site_settings")
        .select("camp_settings")
        .eq("id", 1)
        .maybeSingle()
    : { data: null };

  return (
    <AdminShell session={session} active="camp-settings" title="Camp labels & headings">
      <CampSettingsEditor initial={mergeCampSettings(data?.camp_settings)} />
    </AdminShell>
  );
}
