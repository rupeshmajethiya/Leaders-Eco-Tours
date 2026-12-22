import { NextResponse } from "next/server";
import { checkAdminSession } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function csvCell(value: unknown): string {
  let str = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(str)) str = `'${str}`;
  return `"${str.replace(/"/g, '""')}"`;
}

export async function GET() {
  const session = await checkAdminSession("owner");
  if (!session.allowed) {
    return NextResponse.json({ error: "unauthorized" }, { status: session.reason === "signed_out" ? 401 : 403 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "not_configured" }, { status: 500 });

  const { data, error } = await supabase
    .from("bookings")
    .select("created_at, id, status, payer_name, payer_phone, payer_email, seat_count, amount_paise, parental_consent, razorpay_order_id, notes, participants(name, age)")
    .order("created_at", { ascending: false })
    .limit(5000);
  if (error) return NextResponse.json({ error: "server" }, { status: 500 });

  const headers = [
    "created_at", "booking_id", "status", "payer_name", "payer_phone", "payer_email",
    "seat_count", "amount_inr", "parental_consent", "razorpay_order_id", "participants", "notes"
  ];
  const lines = [
    headers.join(","),
    ...(data ?? []).map((b) => {
      const parts = Array.isArray(b.participants)
        ? b.participants.map((p: { name: string; age: number }) => `${p.name} (${p.age})`).join("; ")
        : "";
      return [
        b.created_at, b.id, b.status, b.payer_name, b.payer_phone, b.payer_email,
        b.seat_count, ((b.amount_paise as number) / 100).toFixed(2), b.parental_consent,
        b.razorpay_order_id ?? "", parts, b.notes
      ].map(csvCell).join(",");
    })
  ];

  return new NextResponse(lines.join("\r\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="bookings-${new Date().toISOString().slice(0, 10)}.csv"`
    }
  });
}
