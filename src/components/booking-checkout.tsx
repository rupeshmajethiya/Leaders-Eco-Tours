"use client";
import { useState } from "react";
import { formatInrFromPaise } from "@/lib/payments/razorpay";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: () => void) => void;
    };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>('script[data-rzp="1"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(true));
      existing.addEventListener("error", () => resolve(false));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.dataset.rzp = "1";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

export function BookingCheckout({
  departureId,
  destinationName,
  pricePaise,
  availableSeats,
  phoneDisplay,
  phoneHref
}: {
  departureId: string;
  destinationName: string;
  pricePaise: number;
  availableSeats: number;
  phoneDisplay: string;
  phoneHref: string;
}) {
  const [payerName, setPayerName] = useState("");
  const [payerPhone, setPayerPhone] = useState("");
  const [payerEmail, setPayerEmail] = useState("");
  const [seatCount, setSeatCount] = useState(1);
  const [participants, setParticipants] = useState([{ name: "", age: "" }]);
  const [parentalConsent, setParentalConsent] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "awaiting_webhook" | "paid" | "closed" | "failed" | "error">("idle");
  const [message, setMessage] = useState("");

  const hasMinor = participants.some((p) => Number(p.age) > 0 && Number(p.age) < 18);
  const previewTotal = formatInrFromPaise(pricePaise * seatCount);

  const changeSeats = (n: number) => {
    const count = Math.max(1, Math.min(Math.min(20, availableSeats), n));
    setSeatCount(count);
    setParticipants((prev) => {
      const next = [...prev];
      while (next.length < count) next.push({ name: "", age: "" });
      return next.slice(0, count);
    });
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setMessage("");

    try {
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        setStatus("error");
        setMessage("Could not load the payment window. Check your connection and try again.");
        return;
      }

      // Amount is NEVER sent from the browser; server reads DB price_paise.
      const res = await fetch("/api/bookings/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          departureId,
          payerName,
          payerPhone,
          payerEmail,
          seatCount,
          participants: participants.map((p) => ({ name: p.name, age: Number(p.age) })),
          parentalConsent
        })
      });

      const body = (await res.json().catch(() => ({}))) as {
        bookingId?: string;
        orderId?: string;
        amountPaise?: number;
        currency?: string;
        keyId?: string;
        error?: string;
        message?: string;
      };

      if (!res.ok || !body.orderId || !body.bookingId || !body.keyId) {
        setStatus("error");
        setMessage(
          body.error === "insufficient_seats"
            ? "Sorry, those seats are no longer available."
            : body.message || "Could not start booking. Please check your details or call us."
        );
        return;
      }

      const rzp = new window.Razorpay({
        key: body.keyId,
        amount: body.amountPaise,
        currency: body.currency ?? "INR",
        name: "Leaders Eco Tours",
        description: `${destinationName} (${seatCount} ${seatCount === 1 ? "seat" : "seats"})`,
        order_id: body.orderId,
        prefill: { name: payerName, contact: payerPhone, email: payerEmail || undefined },
        theme: { color: "#1B4535" },
        modal: {
          ondismiss: () => {
            setStatus("closed");
            setMessage("Payment window closed before completion. Your seat hold will expire automatically after 15 minutes.");
          }
        },
        handler: async (resp: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch("/api/bookings/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              bookingId: body.bookingId,
              razorpay_order_id: resp.razorpay_order_id,
              razorpay_payment_id: resp.razorpay_payment_id,
              razorpay_signature: resp.razorpay_signature
            })
          });
          if (!verifyRes.ok) {
            setStatus("error");
            setMessage("Payment verification failed. Contact us with your payment reference before retrying.");
            return;
          }
          const vBody = (await verifyRes.json()) as { status?: string };
          setStatus(vBody.status === "paid" ? "paid" : "awaiting_webhook");
          setMessage(
            vBody.status === "paid"
              ? "Booking confirmed! We will contact you on the phone number provided."
              : "Payment received — confirming with Razorpay webhook. Your booking reference is " + body.bookingId
          );
        }
      });

      rzp.on("payment.failed", () => {
        setStatus("failed");
        setMessage("Payment failed or was declined. No seats were charged; you can retry or call us.");
      });

      rzp.open();
      setStatus("idle");
    } catch {
      setStatus("error");
      setMessage("Something went wrong. Please try again or call us.");
    }
  }

  if (status === "paid" || status === "awaiting_webhook") {
    return (
      <div className="enquiry-form">
        <h3>{status === "paid" ? "Booking confirmed" : "Confirming your booking"}</h3>
        <p className="status-success">{message}</p>
        <p className="form-note">
          Questions? Call <a href={phoneHref}>{phoneDisplay}</a>.
        </p>
      </div>
    );
  }

  return (
    <form className="enquiry-form" onSubmit={handleSubmit}>
      <h3>Book seats</h3>
      <p className="form-note">
        Seats are held for 15 minutes while you complete checkout. Card and UPI details go directly to Razorpay.
      </p>

      <div className="form-grid">
        <label>
          Adult payer name
          <input value={payerName} onChange={(e) => setPayerName(e.target.value)} required maxLength={80} />
        </label>
        <label>
          Mobile number
          <input value={payerPhone} onChange={(e) => setPayerPhone(e.target.value)} required type="tel" />
        </label>
        <label>
          Email <span className="opt-label">(Optional)</span>
          <input value={payerEmail} onChange={(e) => setPayerEmail(e.target.value)} type="email" />
        </label>
        <label>
          Seats ({availableSeats} available)
          <input
            type="number"
            min={1}
            max={Math.min(20, availableSeats)}
            value={seatCount}
            onChange={(e) => changeSeats(Number(e.target.value))}
          />
        </label>
      </div>

      <div className="admin-days-list">
        {participants.map((p, idx) => (
          <div key={idx} className="admin-day-card">
            <strong>Participant {idx + 1}</strong>
            <div className="form-grid">
              <label>
                Full name
                <input
                  value={p.name}
                  required
                  maxLength={80}
                  onChange={(e) =>
                    setParticipants((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x))
                    )
                  }
                />
              </label>
              <label>
                Age
                <input
                  type="number"
                  min={1}
                  max={120}
                  required
                  value={p.age}
                  onChange={(e) =>
                    setParticipants((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, age: e.target.value } : x))
                    )
                  }
                />
              </label>
            </div>
          </div>
        ))}
      </div>

      {hasMinor && (
        <div className="consent-field">
          <label>
            <input
              type="checkbox"
              checked={parentalConsent}
              onChange={(e) => setParentalConsent(e.target.checked)}
              required
            />
            <span>I am the parent/legal guardian (or authorised school representative) and consent to participation for under-18 participant(s).</span>
          </label>
        </div>
      )}

      <p className="booking-total">
        Total payable (computed on server at checkout): <strong>{previewTotal}</strong>
      </p>

      {message && (
        <p className={status === "closed" ? "form-note" : "status-error"} role="alert">
          {message}
        </p>
      )}

      <button type="submit" className="button form-submit" disabled={status === "loading" || availableSeats < 1}>
        {status === "loading" ? "Holding seats & opening Razorpay…" : `Proceed to pay ${previewTotal}`}
      </button>
    </form>
  );
}
