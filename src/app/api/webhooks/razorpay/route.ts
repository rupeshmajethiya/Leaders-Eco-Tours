import { NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/payments/razorpay";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendAlertEmail } from "@/lib/email/resend";
import { recordAnalyticsEvent } from "@/lib/analytics/track";

type RazorpayWebhookPayload = {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        currency?: string;
        status?: string;
      };
    };
    order?: {
      entity?: {
        id?: string;
        amount?: number;
        amount_paid?: number;
        currency?: string;
        status?: string;
      };
    };
    refund?: {
      entity?: {
        id?: string;
        payment_id?: string;
        status?: string;
      };
    };
  };
};

export async function POST(request: Request) {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!webhookSecret) {
    return NextResponse.json({ error: "webhook_not_configured" }, { status: 503 });
  }

  // Read exact raw body BEFORE parsing JSON (required for signature verification)
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";

  if (!verifyWebhookSignature(rawBody, signature, webhookSecret)) {
    return NextResponse.json({ error: "invalid_signature" }, { status: 400 });
  }

  let event: RazorpayWebhookPayload;
  try {
    event = JSON.parse(rawBody) as RazorpayWebhookPayload;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const eventId =
    request.headers.get("x-razorpay-event-id")?.trim() ||
    `${event.event ?? "unknown"}:${event.payload?.payment?.entity?.id ?? event.payload?.refund?.entity?.id ?? event.payload?.order?.entity?.id ?? ""}`;
  const eventType = event.event ?? "unknown";

  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }

  // Idempotency gate: unique event_id rejects duplicate deliveries safely
  const { error: logErr } = await supabase.from("webhook_events").insert({
    event_id: eventId,
    event_type: eventType,
    payload: event
  });

  if (logErr) {
    if (logErr.code === "23505") {
      return NextResponse.json({ ok: true, duplicate: true }, { status: 200 });
    }
    return NextResponse.json({ error: "server" }, { status: 500 });
  }

  const payment = event.payload?.payment?.entity;
  const refund = event.payload?.refund?.entity;

  if (eventType === "payment.captured" || eventType === "order.paid") {
    const orderId = payment?.order_id ?? event.payload?.order?.entity?.id ?? "";
    const paymentId = payment?.id ?? `order-${orderId}`;
    const amountPaise = Number(payment?.amount ?? event.payload?.order?.entity?.amount_paid ?? 0);
    const currency = payment?.currency ?? event.payload?.order?.entity?.currency ?? "INR";

    const { data: resultRows } = await supabase.rpc("finalize_paid_booking", {
      p_razorpay_order_id: orderId,
      p_razorpay_payment_id: paymentId,
      p_paid_amount_paise: amountPaise,
      p_currency: currency,
      p_raw_status: payment?.status ?? eventType
    });

    const outcome = (resultRows?.[0] as { result_status?: string; booking_id?: string } | undefined);
    if (outcome?.result_status === "paid") {
      await recordAnalyticsEvent({ eventType: "payment_done", path: "/book" });
      await sendAlertEmail({
        subject: `Paid booking confirmed (${paymentId})`,
        text: `Booking ID: ${outcome.booking_id ?? "unknown"}\nOrder: ${orderId}\nPayment: ${paymentId}\nAmount: ₹${(amountPaise / 100).toFixed(2)}`
      });
    } else if (outcome?.result_status?.startsWith("refund_review")) {
      await sendAlertEmail({
        subject: `ACTION NEEDED: Booking flagged for refund review (${outcome.result_status})`,
        text: `Booking ID: ${outcome.booking_id ?? "unknown"}\nOrder: ${orderId}\nPayment: ${paymentId}\nReason: ${outcome.result_status}`
      });
    }
  } else if (eventType === "payment.failed" && payment?.order_id) {
    await supabase.rpc("mark_booking_payment_failed", {
      p_razorpay_order_id: payment.order_id,
      p_razorpay_payment_id: payment.id ?? `fail-${payment.order_id}`,
      p_amount_paise: Number(payment.amount ?? 0),
      p_raw_status: payment.status ?? "failed"
    });
  } else if (eventType === "refund.processed" && refund?.payment_id) {
    await supabase.rpc("mark_booking_refunded", {
      p_razorpay_payment_id: refund.payment_id,
      p_raw_status: refund.status ?? "refunded"
    });
  }

  await supabase
    .from("webhook_events")
    .update({ processed_at: new Date().toISOString() })
    .eq("event_id", eventId);

  return NextResponse.json({ ok: true }, { status: 200 });
}
