import { createHmac, timingSafeEqual } from "node:crypto";

/** Constant-time HMAC-SHA256 verification helper. */
function safeHmacEquals(payload: string, expectedHex: string, secret: string): boolean {
  if (!payload || !expectedHex || !secret) return false;
  const computed = createHmac("sha256", secret).update(payload).digest("hex");
  const a = Buffer.from(computed, "utf8");
  const b = Buffer.from(expectedHex.trim(), "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/** Verifies Razorpay Checkout callback signature: HMAC(order_id|payment_id, key_secret). */
export function verifyCheckoutSignature(
  orderId: string,
  paymentId: string,
  signature: string,
  keySecret: string
): boolean {
  return safeHmacEquals(`${orderId}|${paymentId}`, signature, keySecret);
}

/** Verifies Razorpay webhook signature against the EXACT raw request body. */
export function verifyWebhookSignature(
  rawBody: string,
  signature: string,
  webhookSecret: string
): boolean {
  return safeHmacEquals(rawBody, signature, webhookSecret);
}

/** Formats integer paise into Indian Rupee display (e.g. 1250000 -> "₹12,500"). */
export function formatInrFromPaise(paise: number): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: paise % 100 === 0 ? 0 : 2
  }).format(rupees);
}

/** Creates a Razorpay Order over HTTPS (server-only, zero extra dependency). */
export async function createRazorpayOrder(params: {
  amountPaise: number;
  currency?: string;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<{ id: string; amount: number; currency: string }> {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) {
    throw new Error("Razorpay keys are not configured.");
  }

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      amount: params.amountPaise,
      currency: params.currency ?? "INR",
      receipt: params.receipt,
      notes: params.notes ?? {}
    })
  });

  if (!res.ok) {
    throw new Error(`Razorpay order creation failed (${res.status}).`);
  }
  return (await res.json()) as { id: string; amount: number; currency: string };
}
