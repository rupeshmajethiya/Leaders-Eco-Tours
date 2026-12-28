import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { createBookingOrderSchema } from "@/lib/payments/schemas";
import { createRazorpayOrder } from "@/lib/payments/razorpay";
import { recordAnalyticsEvent } from "@/lib/analytics/track";

export async function POST(request: Request) {
  const fwd = request.headers.get("x-forwarded-for") ?? "";
  const ip = fwd.split(",")[0]?.trim() || "unknown";
  const rateKey = "book:" + createHash("sha256").update(ip).digest("hex").slice(0, 16);
  const rate = checkRateLimit(rateKey, 10, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) {
    return NextResponse.json({ error: "payments_not_configured" }, { status: 503 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  // Strictly validates & strips any client-supplied amount/price fields
  const parsed = createBookingOrderSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation", message: parsed.error.issues[0]?.message ?? "Check booking fields." },
      { status: 400 }
    );
  }

  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }

  const d = parsed.data;

  // Verify departure & linked camp status server-side before holding seats
  const { data: depCheck } = await supabase
    .from("departures")
    .select("id, camp_id, status, booking_open, deleted_at, camps(status, deleted_at)")
    .eq("id", d.departureId)
    .maybeSingle();

  if (!depCheck || depCheck.deleted_at !== null || depCheck.status !== "published" || !depCheck.booking_open) {
    return NextResponse.json({ error: "departure_unavailable" }, { status: 404 });
  }

  if (depCheck.camp_id) {
    const camp = depCheck.camps as unknown as { status: string; deleted_at: string | null } | null;
    if (!camp || camp.status !== "published" || camp.deleted_at !== null) {
      return NextResponse.json({ error: "departure_unavailable" }, { status: 404 });
    }
  }

  // Opportunistically release expired holds before attempting to lock seats
  await supabase.rpc("release_expired_holds");

  const { data: holdRows, error: holdErr } = await supabase.rpc("hold_departure_seats", {
    p_departure_id: d.departureId,
    p_payer_name: d.payerName,
    p_payer_phone: d.payerPhone,
    p_payer_email: d.payerEmail,
    p_seat_count: d.seatCount,
    p_parental_consent: d.parentalConsent,
    p_participants: d.participants
  });

  if (holdErr || !holdRows || holdRows.length === 0) {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }

  const hold = holdRows[0] as {
    ok: boolean;
    error_code: string | null;
    booking_id: string | null;
    amount_paise: number | null;
    hold_expires_at: string | null;
  };

  if (!hold.ok || !hold.booking_id || hold.amount_paise === null) {
    return NextResponse.json(
      { error: hold.error_code ?? "departure_unavailable" },
      { status: hold.error_code === "insufficient_seats" ? 409 : 400 }
    );
  }

  if (hold.amount_paise <= 0) {
    await supabase
      .from("bookings")
      .update({ hold_expires_at: new Date(0).toISOString(), notes: "Departure price is 0" })
      .eq("id", hold.booking_id);
    await supabase.rpc("release_expired_holds");
    return NextResponse.json({ error: "price_not_set" }, { status: 400 });
  }

  try {
    const order = await createRazorpayOrder({
      amountPaise: hold.amount_paise,
      currency: "INR",
      receipt: hold.booking_id.slice(0, 40),
      notes: {
        booking_id: hold.booking_id,
        departure_id: d.departureId
      }
    });

    await supabase
      .from("bookings")
      .update({ razorpay_order_id: order.id, updated_at: new Date().toISOString() })
      .eq("id", hold.booking_id);

    await supabase.from("payments").insert({
      booking_id: hold.booking_id,
      razorpay_order_id: order.id,
      amount_paise: hold.amount_paise,
      currency: "INR",
      status: "created",
      raw_status: "order_created"
    });

    await recordAnalyticsEvent({
      eventType: "checkout_started",
      path: `/book/${d.departureId}`
    });

    return NextResponse.json(
      {
        bookingId: hold.booking_id,
        orderId: order.id,
        amountPaise: hold.amount_paise,
        currency: order.currency,
        holdExpiresAt: hold.hold_expires_at,
        keyId
      },
      { status: 201 }
    );
  } catch {
    await supabase
      .from("bookings")
      .update({ hold_expires_at: new Date(0).toISOString(), notes: "Razorpay order creation failed" })
      .eq("id", hold.booking_id);
    await supabase.rpc("release_expired_holds");
    return NextResponse.json({ error: "gateway_error" }, { status: 502 });
  }
}
