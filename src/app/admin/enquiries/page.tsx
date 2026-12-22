import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminShell } from "@/components/admin-shell";
import { EnquiryInbox, type EnquiryInboxRow } from "@/components/admin/enquiry-inbox";
import "../admin.css";

export const dynamic = "force-dynamic";

export default async function AdminEnquiriesPage() {
  const session = await requireAdmin("editor");
  const supabase = await createSupabaseServerClient();

  const { data } = supabase
    ? await supabase
        .from("enquiries")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(300)
    : { data: [] };

  return (
    <AdminShell session={session} active="enquiries" title="Enquiries">
      <EnquiryInbox rows={(data ?? []) as EnquiryInboxRow[]} />
    </AdminShell>
  );
}
