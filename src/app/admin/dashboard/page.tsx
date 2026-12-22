import Link from "next/link";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatInrFromPaise } from "@/lib/payments/razorpay";
import { AdminShell } from "@/components/admin-shell";
import {
  DashboardCharts,
  type DailyPoint,
  type RankedItem
} from "@/components/admin/dashboard-charts";
import "../admin.css";

export const dynamic = "force-dynamic";

const RANGES = [7, 30, 90] as const;

export default async function AdminDashboardPage({
  searchParams
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const [{ range: rawRange }, session] = await Promise.all([
    searchParams,
    requireAdmin("editor")
  ]);
  const days = RANGES.includes(Number(rawRange) as (typeof RANGES)[number])
    ? Number(rawRange)
    : 30;
  // Server rendering uses the current time to calculate the dashboard range.
  // eslint-disable-next-line react-hooks/purity
  const sinceIso = new Date(Date.now() - days * 86_400_000).toISOString();
  const sinceDate = sinceIso.slice(0, 10);

  const supabase = await createSupabaseServerClient();

  let pageViews = 0;
  let whatsappTaps = 0;
  let callTaps = 0;
  let enquiriesCount = 0;
  let paidBookings = 0;
  let revenuePaise = 0;

  const dailyMap = new Map<string, DailyPoint>();
  const pageCounts = new Map<string, number>();
  const destCounts = new Map<string, number>();

  const bump = (day: string, key: "visits" | "taps" | "enquiries", amount: number) => {
    const entry = dailyMap.get(day) ?? { day: day.slice(5), visits: 0, taps: 0, enquiries: 0 };
    entry[key] += amount;
    dailyMap.set(day, entry);
  };

  if (supabase) {
    const [eventsRes, dailyRes, enqRes, bookingsRes] = await Promise.all([
      supabase
        .from("analytics_events")
        .select("event_type, path, destination_slug, created_at")
        .gte("created_at", sinceIso)
        .limit(10000),
      supabase
        .from("analytics_daily")
        .select("day, event_type, path, destination_slug, total")
        .gte("day", sinceDate),
      supabase
        .from("enquiries")
        .select("id", { count: "exact", head: true })
        .gte("created_at", sinceIso),
      session.role === "owner"
        ? supabase
            .from("bookings")
            .select("amount_paise")
            .eq("status", "paid")
            .gte("created_at", sinceIso)
        : Promise.resolve({ data: [] as Array<{ amount_paise: number }> })
    ]);

    const applyRow = (
      dayStr: string,
      eventType: string,
      path: string,
      destSlug: string | null,
      count: number
    ) => {
      if (eventType === "page_view") {
        pageViews += count;
        bump(dayStr, "visits", count);
        if (path) pageCounts.set(path, (pageCounts.get(path) ?? 0) + count);
      } else if (eventType === "destination_view" && destSlug) {
        destCounts.set(destSlug, (destCounts.get(destSlug) ?? 0) + count);
      } else if (eventType === "whatsapp_tap") {
        whatsappTaps += count;
        bump(dayStr, "taps", count);
      } else if (eventType === "call_tap") {
        callTaps += count;
        bump(dayStr, "taps", count);
      } else if (eventType === "enquiry_sent") {
        bump(dayStr, "enquiries", count);
      }
    };

    for (const r of eventsRes.data ?? []) {
      applyRow(
        String(r.created_at).slice(0, 10),
        r.event_type as string,
        (r.path as string) ?? "",
        (r.destination_slug as string | null) ?? null,
        1
      );
    }
    for (const r of dailyRes.data ?? []) {
      applyRow(
        String(r.day),
        r.event_type as string,
        (r.path as string) ?? "",
        (r.destination_slug as string) || null,
        Number(r.total ?? 0)
      );
    }

    enquiriesCount = enqRes.count ?? 0;
    const paidRows = (bookingsRes.data ?? []) as Array<{ amount_paise: number }>;
    paidBookings = paidRows.length;
    revenuePaise = paidRows.reduce((sum, r) => sum + Number(r.amount_paise ?? 0), 0);
  }

  const daily: DailyPoint[] = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, val]) => val);

  const topDestinations: RankedItem[] = Array.from(destCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 7)
    .map(([label, count]) => ({ label, count }));

  const topPages: RankedItem[] = Array.from(pageCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([label, count]) => ({ label, count }));

  return (
    <AdminShell session={session} active="dashboard" title="Dashboard">
      <div className="admin-stack">
        <div className="admin-toolbar">
          <span className="admin-muted">
            Privacy-safe counts (no cookies, no IP addresses). Showing last {days} days.
          </span>
          <div className="admin-toolbar-actions">
            {RANGES.map((r) => (
              <Link
                key={r}
                href={`/admin/dashboard?range=${r}`}
                className={days === r ? "admin-mini-btn is-primary" : "admin-mini-btn"}
              >
                {r} days
              </Link>
            ))}
          </div>
        </div>

        <section className="admin-kpi-grid" aria-label="Summary metrics">
          <div className="admin-kpi"><span>Visits</span><strong>{pageViews.toLocaleString("en-IN")}</strong></div>
          <div className="admin-kpi"><span>WhatsApp taps</span><strong>{whatsappTaps.toLocaleString("en-IN")}</strong></div>
          <div className="admin-kpi"><span>Call taps</span><strong>{callTaps.toLocaleString("en-IN")}</strong></div>
          <div className="admin-kpi"><span>Enquiries</span><strong>{enquiriesCount.toLocaleString("en-IN")}</strong></div>
          {session.role === "owner" && (
            <>
              <div className="admin-kpi"><span>Paid bookings</span><strong>{paidBookings.toLocaleString("en-IN")}</strong></div>
              <div className="admin-kpi"><span>Revenue</span><strong>{formatInrFromPaise(revenuePaise)}</strong></div>
            </>
          )}
        </section>

        <DashboardCharts daily={daily} topDestinations={topDestinations} />

        <section className="admin-panel">
          <h2>Top pages</h2>
          {topPages.length === 0 ? (
            <p className="admin-muted">No page views recorded in this date range yet.</p>
          ) : (
            <div className="admin-table-list">
              {topPages.map((p) => (
                <div key={p.label} className="admin-list-row">
                  <strong>{p.label}</strong>
                  <span className="admin-muted">{p.count.toLocaleString("en-IN")} views</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AdminShell>
  );
}
