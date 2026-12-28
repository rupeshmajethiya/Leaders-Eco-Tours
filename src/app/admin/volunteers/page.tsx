import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminShell } from "@/components/admin-shell";
import {
  VolunteerInbox,
  type VolunteerInboxRow
} from "@/components/admin/volunteer-inbox";
import "../admin.css";

export const dynamic = "force-dynamic";

export default async function AdminVolunteersPage() {
  const session = await requireAdmin("editor");
  const supabase = await createSupabaseServerClient();

  const { data, error } = supabase
    ? await supabase
        .from("volunteer_applications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(300)
    : { data: [], error: null };

  if (error) {
    console.error("Admin volunteer applications load failed:", {
      code: error.code,
      message: error.message
    });
  }

  const isMissingTable =
    error?.code === "42P01" ||
    error?.code === "PGRST205" ||
    Boolean(error?.message?.includes("volunteer_applications"));

  return (
    <AdminShell session={session} active="volunteers" title="Volunteer Applications">
      {error ? (
        <section className="admin-empty-panel" role="alert">
          <h2>
            {isMissingTable
              ? "Volunteer applications table not yet created"
              : "Could not load volunteer applications"}
          </h2>
          <p className="admin-error">
            {isMissingTable
              ? "Review and apply supabase/migrations/20261229000000_volunteer_applications.sql in Supabase SQL Editor after approval."
              : `The database query failed${error.code ? ` (${error.code})` : ""}. Check server logs for details.`}
          </p>
        </section>
      ) : (
        <VolunteerInbox rows={(data ?? []) as VolunteerInboxRow[]} />
      )}
    </AdminShell>
  );
}
