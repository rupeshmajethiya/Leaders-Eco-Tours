/**
 * Pure booking/payment state & concurrency rules (mirrored by SQL RPCs and unit tests).
 */
export type SimDeparture = {
  id: string;
  pricePaise: number;
  capacity: number;
  seatsHeld: number;
  seatsBooked: number;
  bookingOpen: boolean;
};

export type SimBooking = {
  id: string;
  departureId: string;
  seatCount: number;
  amountPaise: number;
  status: "held" | "paid" | "expired" | "failed" | "refund_review" | "refunded";
  holdExpiresAtMs: number;
};

export function computeServerAmountPaise(pricePaise: number, seatCount: number): number {
  if (!Number.isInteger(pricePaise) || pricePaise < 0) throw new Error("Invalid price");
  if (!Number.isInteger(seatCount) || seatCount < 1 || seatCount > 20) throw new Error("Invalid seat count");
  return pricePaise * seatCount;
}

export function attemptSeatHold(
  dep: SimDeparture,
  seatCount: number,
  nowMs: number,
  bookingId: string
): { ok: true; booking: SimBooking; updatedDeparture: SimDeparture } | { ok: false; error: string } {
  if (!dep.bookingOpen) return { ok: false, error: "departure_unavailable" };
  if (dep.seatsHeld + dep.seatsBooked + seatCount > dep.capacity) {
    return { ok: false, error: "insufficient_seats" };
  }
  const amountPaise = computeServerAmountPaise(dep.pricePaise, seatCount);
  const booking: SimBooking = {
    id: bookingId,
    departureId: dep.id,
    seatCount,
    amountPaise,
    status: "held",
    holdExpiresAtMs: nowMs + 15 * 60 * 1000
  };
  return {
    ok: true,
    booking,
    updatedDeparture: { ...dep, seatsHeld: dep.seatsHeld + seatCount }
  };
}

export function evaluateWebhookCapture(params: {
  seenEventIds: Set<string>;
  eventId: string;
  booking: SimBooking;
  paidAmountPaise: number;
  currency: string;
  nowMs: number;
}): { outcome: "duplicate" | "already_paid" | "paid" | "refund_review_amount_mismatch" | "refund_review_late_payment" } {
  if (params.seenEventIds.has(params.eventId)) return { outcome: "duplicate" };
  params.seenEventIds.add(params.eventId);

  if (params.booking.status === "paid" || params.booking.status === "refunded") {
    return { outcome: "already_paid" };
  }
  if (params.paidAmountPaise !== params.booking.amountPaise || params.currency !== "INR") {
    return { outcome: "refund_review_amount_mismatch" };
  }
  if (params.booking.status === "expired" || params.booking.holdExpiresAtMs < params.nowMs) {
    return { outcome: "refund_review_late_payment" };
  }
  return { outcome: "paid" };
}
