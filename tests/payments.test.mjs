import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createHmac } from "node:crypto";
import {
  verifyCheckoutSignature,
  verifyWebhookSignature
} from "../src/lib/payments/razorpay.ts";
import {
  attemptSeatHold,
  computeServerAmountPaise,
  evaluateWebhookCapture
} from "../src/lib/payments/booking-logic.ts";
import { createBookingOrderSchema } from "../src/lib/payments/schemas.ts";

test("tampered client amounts are ignored and server always computes DB price * seats", () => {
  const parsed = createBookingOrderSchema.safeParse({
    departureId: "11111111-1111-4111-8111-111111111111",
    payerName: "Parent Test",
    payerPhone: "9049804479",
    payerEmail: "",
    seatCount: 2,
    participants: [
      { name: "Child A", age: 12 },
      { name: "Child B", age: 14 }
    ],
    parentalConsent: true,
    // Attacker tries to inject price=1
    amountPaise: 100,
    price_paise: 100
  });
  assert.equal(parsed.success, true);
  assert.equal("amountPaise" in parsed.data, false);
  assert.equal("price_paise" in parsed.data, false);
  assert.equal(computeServerAmountPaise(500000, 2), 1000000);
});

test("under-18 participant requires parental consent", () => {
  const res = createBookingOrderSchema.safeParse({
    departureId: "11111111-1111-4111-8111-111111111111",
    payerName: "Parent Test",
    payerPhone: "9049804479",
    seatCount: 1,
    participants: [{ name: "Minor", age: 15 }],
    parentalConsent: false
  });
  assert.equal(res.success, false);
});

test("rejects bad checkout and webhook signatures", () => {
  const secret = "test_secret_123";
  const goodCheckout = createHmac("sha256", secret).update("order_1|pay_1").digest("hex");
  assert.equal(verifyCheckoutSignature("order_1", "pay_1", goodCheckout, secret), true);
  assert.equal(verifyCheckoutSignature("order_1", "pay_1", "bad_sig", secret), false);
  assert.equal(verifyCheckoutSignature("order_1", "pay_2", goodCheckout, secret), false);

  const rawBody = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { amount: 500000 } } } });
  const goodWh = createHmac("sha256", secret).update(rawBody).digest("hex");
  assert.equal(verifyWebhookSignature(rawBody, goodWh, secret), true);
  // Tamper one byte in body
  assert.equal(verifyWebhookSignature(rawBody.replace("500000", "100"), goodWh, secret), false);
  assert.equal(verifyWebhookSignature(rawBody, "0".repeat(64), secret), false);
});

test("repeated webhook event IDs are ignored idempotently", () => {
  const seen = new Set();
  const booking = {
    id: "b1", departureId: "d1", seatCount: 1, amountPaise: 500000,
    status: "held", holdExpiresAtMs: Date.now() + 60000
  };
  const first = evaluateWebhookCapture({ seenEventIds: seen, eventId: "evt_1", booking, paidAmountPaise: 500000, currency: "INR", nowMs: Date.now() });
  const second = evaluateWebhookCapture({ seenEventIds: seen, eventId: "evt_1", booking, paidAmountPaise: 500000, currency: "INR", nowMs: Date.now() });
  assert.equal(first.outcome, "paid");
  assert.equal(second.outcome, "duplicate");
});

test("two people racing for the last seat: only one succeeds", () => {
  const now = Date.now();
  const dep = { id: "d1", pricePaise: 500000, capacity: 10, seatsHeld: 0, seatsBooked: 9, bookingOpen: true };
  const buyer1 = attemptSeatHold(dep, 1, now, "b1");
  assert.equal(buyer1.ok, true);
  const buyer2 = attemptSeatHold(buyer1.ok ? buyer1.updatedDeparture : dep, 1, now, "b2");
  assert.equal(buyer2.ok, false);
  if (!buyer2.ok) assert.equal(buyer2.error, "insufficient_seats");
});

test("late payment after hold expired and amount mismatch both flag refund_review", () => {
  const now = Date.now();
  const expiredBooking = {
    id: "b2", departureId: "d1", seatCount: 1, amountPaise: 500000,
    status: "expired", holdExpiresAtMs: now - 5000
  };
  const late = evaluateWebhookCapture({
    seenEventIds: new Set(), eventId: "evt_late", booking: expiredBooking,
    paidAmountPaise: 500000, currency: "INR", nowMs: now
  });
  assert.equal(late.outcome, "refund_review_late_payment");

  const heldBooking = {
    id: "b3", departureId: "d1", seatCount: 1, amountPaise: 500000,
    status: "held", holdExpiresAtMs: now + 60000
  };
  const mismatch = evaluateWebhookCapture({
    seenEventIds: new Set(), eventId: "evt_bad_amt", booking: heldBooking,
    paidAmountPaise: 100, currency: "INR", nowMs: now
  });
  assert.equal(mismatch.outcome, "refund_review_amount_mismatch");
});

test("booking SQL migration locks rows with FOR UPDATE and restricts RPCs to service_role", () => {
  const sql = fs.readFileSync(
    new URL("../supabase/migrations/20261222010000_booking_functions.sql", import.meta.url),
    "utf8"
  );
  assert.ok(/for update/i.test(sql));
  assert.ok(/revoke all on function public\.hold_departure_seats/i.test(sql));
  assert.ok(/grant execute on function public\.finalize_paid_booking.*to service_role/i.test(sql));
});
test("booking API rejects Draft or deleted linked camps before holding seats or creating a Razorpay order", () => {
  const route = fs.readFileSync(
    new URL("../src/app/api/bookings/create-order/route.ts", import.meta.url),
    "utf8"
  );

  assert.match(route, /camps\(status, deleted_at\)/);
  assert.match(route, /if\s*\(depCheck\.camp_id\)/);
  assert.match(route, /camp\.status !== "published"/);
  assert.match(route, /camp\.deleted_at !== null/);
  assert.match(route, /error: "departure_unavailable"/);

  const campGuardIndex = route.indexOf("if (depCheck.camp_id)");
  const holdIndex = route.indexOf('supabase.rpc("hold_departure_seats"');
  const razorpayIndex = route.indexOf("createRazorpayOrder(");

  assert.ok(campGuardIndex !== -1, "Camp validation must exist");
  assert.ok(holdIndex !== -1, "Seat-hold RPC must exist");
  assert.ok(razorpayIndex !== -1, "Razorpay order creation must exist");

  assert.ok(campGuardIndex < holdIndex, "Camp validation must happen before seat holding");
  assert.ok(campGuardIndex < razorpayIndex, "Camp validation must happen before Razorpay order creation");
});