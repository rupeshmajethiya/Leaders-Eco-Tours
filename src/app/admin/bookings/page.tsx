import Link from "next/link";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminShell } from "@/components/admin-shell";
import { formatInrFromPaise } from "@/lib/payments/razorpay";
import "../admin.css";

export const dynamic = "force-dynamic";

export default async function AdminBookingsPage() {
  const session = await requireAdmin("owner");
  const supabase = await createSupabaseServerClient();

  const { data } = supabase
    ? await supabase
        .from("bookings")
        .select("id, created_at, status, payer_name, payer_phone, payer_email, seat_count, amount_paise, parental_consent, razorpay_order_id, notes, participants(name, age)")
        .order("created_at", { ascending: false })
        .limit(300)
    : { data: [] };

  const bookings = data ?? [];

  return (
    <AdminShell session={session} active="bookings" title="Bookings">
      <div className="admin-stack">
        <div className="admin-toolbar">
          <span className="admin-muted">{bookings.length} bookings (owner only)</span>
          <Link href="/api/admin/bookings/export" className="admin-link-btn">Export CSV</Link>
        </div>

        {bookings.length === 0 ? (
          <section className="admin-empty-panel">
            <h2>No bookings yet</h2>
            <p>Paid, held, failed, and refund-review bookings will appear here.</p>
          </section>
        ) : (
          <div className="admin-days-list">
            {bookings.map((b) => {
              const parts = Array.isArray(b.participants) ? (b.participants as Array<{ name: string; age: number }>) : [];
              return (
                <article key={b.id as string} className="admin-panel">
                  <div className="admin-panel-head">
                    <div>
                      <strong>{b.payer_name as string}</strong> · <a href={`tel:${b.payer_phone as string}`}>{b.payer_phone as string}</a>
                      <p className="admin-muted">
                        {formatInrFromPaise(b.amount_paise as number)} · {b.seat_count as number} seat(s) · Order {(b.razorpay_order_id as string) || "pending"}
                      </p>
                    </div>
                    <span className={`admin-status-pill is-${b.status === "paid" ? "published" : b.status === "refund_review" || b.status === "failed" ? "draft" : "archived"}`}>
                      {b.status as string}
                    </span>
                  </div>
                  {parts.length > 0 && (
                    <p className="admin-muted">
                      Participants: {parts.map((p) => `${p.name} (${p.age})`).join(", ")}
                      {b.parental_consent ? " · Parental consent confirmed" : ""}
                    </p>
                  )}
                  {b.notes && <p className="admin-error">{b.notes as string}</p>}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
