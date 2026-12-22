import { NextResponse } from "next/server";
import { verifyCheckoutSchema } from "@/lib/payments/schemas";
import { verifyCheckoutSignature } from "@/lib/payments/razorpay";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * Verifies Razorpay Checkout return signature on the server.
 * Note: the webhook (/api/webhooks/razorpay) remains the final source of truth
 * for marking bookings paid.
 */
export async function POST(request: Request) {
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keySecret) {
    return NextResponse.json({ error: "payments_not_configured" }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = verifyCheckoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "validation" }, { status: 400 });
  }

  const { bookingId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;
  const valid = verifyCheckoutSignature(
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    keySecret
  );
  if (!valid) {
    return NextResponse.json({ error: "bad_signature" }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }

  const { data: booking } = await supabase
    .from("bookings")
    .select("id, status, razorpay_order_id")
    .eq("id", bookingId)
    .maybeSingle();

  if (!booking || booking.razorpay_order_id !== razorpay_order_id) {
    return NextResponse.json({ error: "booking_mismatch" }, { status: 400 });
  }

  // Only advance held -> pending_payment; webhook marks paid authoritatively
  if (booking.status === "held") {
    await supabase
      .from("bookings")
      .update({ status: "pending_payment", updated_at: new Date().toISOString() })
      .eq("id", bookingId);
  }

  return NextResponse.json({
    ok: true,
    status: booking.status === "paid" ? "paid" : "awaiting_webhook"
  });
}
