"use client";
import { useState } from "react";
import Link from "next/link";
import { formatInrFromPaise } from "@/lib/payments/razorpay";

export type AdminBookingPayment = {
  status: string;
  razorpay_payment_id: string | null;
  created_at: string;
};

export type AdminBookingRow = {
  id: string;
  created_at: string;
  status: string;
  payer_name: string;
  payer_phone: string;
  payer_email: string;
  seat_count: number;
  amount_paise: number;
  parental_consent: boolean;
  razorpay_order_id: string | null;
  notes: string;
  participants: Array<{ name: string; age: number }>;
  payments: AdminBookingPayment[];
};

const STATUS_OPTIONS = [
  { value: "all", label: "All" },
  { value: "held", label: "Held" },
  { value: "pending_payment", label: "Pending Payment" },
  { value: "paid", label: "Paid" },
  { value: "expired", label: "Expired" },
  { value: "failed", label: "Failed" },
  { value: "refund_review", label: "Refund Review" },
  { value: "refunded", label: "Refunded" },
  { value: "cancelled", label: "Cancelled" }
];

const BOOKING_STATUS_META: Record<
  string,
  { label: string; style: { backgroundColor: string; color: string; borderColor: string } }
> = {
  held: {
    label: "Held",
    style: { backgroundColor: "#e8f1f8", color: "#1d4f7a", borderColor: "#bdd4ea" }
  },
  pending_payment: {
    label: "Pending Payment",
    style: { backgroundColor: "#fff4e5", color: "#9a4d00", borderColor: "#f3cf9b" }
  },
  paid: {
    label: "Paid",
    style: { backgroundColor: "#e6f4ea", color: "#1a4d2e", borderColor: "#b7dfc2" }
  },
  expired: {
    label: "Expired",
    style: { backgroundColor: "#f1f2f3", color: "#525860", borderColor: "#d5d9de" }
  },
  failed: {
    label: "Failed",
    style: { backgroundColor: "#fdecec", color: "#991b1b", borderColor: "#f5c2c2" }
  },
  refund_review: {
    label: "Refund Review",
    style: { backgroundColor: "#f5effb", color: "#5b21b6", borderColor: "#d8c4f2" }
  },
  refunded: {
    label: "Refunded",
    style: { backgroundColor: "#e6f6f4", color: "#115e59", borderColor: "#b3dfd9" }
  },
  cancelled: {
    label: "Cancelled",
    style: { backgroundColor: "#f5f5f4", color: "#44403c", borderColor: "#d6d3d1" }
  }
};

function getBookingStatusMeta(status: string) {
  return (
    BOOKING_STATUS_META[status] ?? {
      label: status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      style: { backgroundColor: "#f1f2f3", color: "#4b5563", borderColor: "#d1d5db" }
    }
  );
}

function getLatestPayment(payments: AdminBookingPayment[]): AdminBookingPayment | null {
  if (!payments || payments.length === 0) return null;
  return [...payments].sort((a, b) => b.created_at.localeCompare(a.created_at))[0] ?? null;
}

export function BookingsManager({ bookings }: { bookings: AdminBookingRow[] }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const trimmed = query.trim().toLowerCase();
  const filtered = bookings.filter((b) => {
    if (statusFilter !== "all" && b.status !== statusFilter) return false;
    if (!trimmed) return true;
    return (
      b.payer_name.toLowerCase().includes(trimmed) ||
      b.payer_phone.toLowerCase().includes(trimmed) ||
      b.payer_email.toLowerCase().includes(trimmed) ||
      b.id.toLowerCase().includes(trimmed)
    );
  });

  return (
    <div className="admin-stack">
      <div className="admin-toolbar">
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", flexWrap: "wrap" }}>
          <span className="admin-muted">{filtered.length} bookings (owner only)</span>
          <input
            type="search"
            aria-label="Search bookings"
            placeholder="Search name, mobile, email, or booking ID"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ minWidth: "240px" }}
          />
          <select
            aria-label="Filter bookings by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <Link href="/api/admin/bookings/export" className="admin-link-btn">Export CSV</Link>
      </div>

      {filtered.length === 0 ? (
        <section className="admin-empty-panel">
          <h2>{bookings.length === 0 ? "No bookings yet" : "No matching bookings"}</h2>
          <p>
            {bookings.length === 0
              ? "Paid, held, failed, and refund-review bookings will appear here."
              : "Try clearing the search query or changing the status filter."}
          </p>
        </section>
      ) : (
        <div className="admin-days-list">
          {filtered.map((b) => {
            const latestPayment = getLatestPayment(b.payments);
            const statusMeta = getBookingStatusMeta(b.status);
            return (
              <article key={b.id} className="admin-panel">
                <div className="admin-panel-head">
                  <div>
                    <strong>{b.payer_name}</strong> ·{" "}
                    <a href={`tel:${b.payer_phone}`}>{b.payer_phone}</a>
                    {b.payer_email && (
                      <>
                        {" "}· <a href={`mailto:${b.payer_email}`}>{b.payer_email}</a>
                      </>
                    )}
                    <p className="admin-muted">
                      {formatInrFromPaise(b.amount_paise)} · {b.seat_count} seat(s) · Order{" "}
                      {b.razorpay_order_id || "pending"}
                      {latestPayment
                        ? ` · Payment: ${latestPayment.status}${
                            latestPayment.razorpay_payment_id
                              ? ` (${latestPayment.razorpay_payment_id})`
                              : ""
                          }`
                        : " · Payment: none"}
                    </p>
                  </div>
                  <span
                    className="admin-status-pill"
                    style={{
                      ...statusMeta.style,
                      border: `1px solid ${statusMeta.style.borderColor}`
                    }}
                  >
                    {statusMeta.label}
                  </span>
                </div>
                {b.participants.length > 0 && (
                  <p className="admin-muted">
                    Participants: {b.participants.map((p) => `${p.name} (${p.age})`).join(", ")}
                    {b.parental_consent ? " · Parental consent confirmed" : ""}
                  </p>
                )}
                {b.notes && <p className="admin-error">{b.notes}</p>}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
