import Link from "next/link";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminShell } from "@/components/admin-shell";
import "../admin.css";

export const dynamic = "force-dynamic";

export default async function AdminPagesList() {
  const session = await requireAdmin("editor");
  const supabase = await createSupabaseServerClient();

  const { data } = supabase
    ? await supabase
        .from("pages")
        .select("id, slug, title, status, updated_at")
        .is("deleted_at", null)
        .order("updated_at", { ascending: false })
    : { data: [] };

  const rows = data ?? [];

  return (
    <AdminShell session={session} active="pages" title="Pages">
      <div className="admin-stack">
        <div className="admin-toolbar">
          <span className="admin-muted">{rows.length} custom pages</span>
          <Link href="/admin/pages/new" className="button">+ New page</Link>
        </div>
        {rows.length === 0 ? (
          <section className="admin-empty-panel">
            <h2>No custom pages yet</h2>
            <p>Create terms, refunds, FAQs, or custom campaign pages from blocks.</p>
          </section>
        ) : (
          <div className="admin-table-list">
            {rows.map((p) => (
              <div key={p.id as string} className="admin-list-row">
                <div className="admin-list-main">
                  <strong>{p.title as string}</strong>
                  <span className="admin-muted">/{p.slug as string}</span>
                </div>
                <div className="admin-list-actions">
                  <span className={`admin-status-pill is-${p.status as string}`}>{p.status as string}</span>
                  <Link href={`/admin/preview/pages/${p.id as string}`} className="admin-mini-btn" target="_blank">Preview</Link>
                  <Link href={`/admin/pages/${p.id as string}`} className="admin-mini-btn is-primary">Edit</Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
