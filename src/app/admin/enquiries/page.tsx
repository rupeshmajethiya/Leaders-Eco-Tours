import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminShell } from "@/components/admin-shell";
import { EnquiryInbox, type EnquiryInboxRow } from "@/components/admin/enquiry-inbox";
import "../admin.css";

export const dynamic = "force-dynamic";

export default async function AdminEnquiriesPage() {
  const session = await requireAdmin("editor");
  const supabase = await createSupabaseServerClient();

  const { data, error } = supabase
    ? await supabase
        .from("enquiries")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(300)
    : { data: [], error: null };

  if (error) {
    console.error("Admin enquiries load failed:", {
      code: error.code,
      message: error.message
    });
  }

  return (
    <AdminShell session={session} active="enquiries" title="Enquiries">
      {error ? (
        <section className="admin-empty-panel" role="alert">
          <h2>Could not load enquiries</h2>
          <p className="admin-error">
            The database query failed{error.code ? ` (${error.code})` : ""}. Check Cloudflare Worker logs for details.
          </p>
        </section>
      ) : (
        <EnquiryInbox rows={(data ?? []) as EnquiryInboxRow[]} />
      )}
    </AdminShell>
  );
}
