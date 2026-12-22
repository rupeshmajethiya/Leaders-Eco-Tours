import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

function validBearer(header: string | null, secret: string): boolean {
  if (!header || !secret) return false;
  const expected = `Bearer ${secret}`;
  const a = Buffer.from(header, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/**
 * Daily maintenance endpoint (portable across Vercel Pro, Netlify, Cloudflare, or GitHub Actions).
 * Protected by CRON_SECRET. Keeps Supabase free tier awake, expires seat holds, and rolls up analytics.
 */
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET?.trim() ?? "";
  if (!secret || !validBearer(request.headers.get("authorization"), secret)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ error: "not_configured" }, { status: 500 });
  }

  // Real query to keep the Supabase free-tier database active
  const { count: destinationsCount, error: pingErr } = await supabase
    .from("destinations")
    .select("id", { count: "exact", head: true });
  if (pingErr) {
    return NextResponse.json({ error: "db_ping_failed" }, { status: 500 });
  }

  const [{ data: releasedHolds }, { data: rolledEvents }] = await Promise.all([
    supabase.rpc("release_expired_holds"),
    supabase.rpc("rollup_analytics_events", { p_keep_days: 30 })
  ]);

  return NextResponse.json({
    ok: true,
    destinationsCount: destinationsCount ?? 0,
    releasedHolds: releasedHolds ?? 0,
    rolledEvents: rolledEvents ?? 0,
    ranAt: new Date().toISOString()
  });
}

export async function GET(request: Request) {
  // Support hosts whose built-in cron sends GET with Authorization: Bearer CRON_SECRET
  return POST(request);
}
