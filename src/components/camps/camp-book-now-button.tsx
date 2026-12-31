"use client";
import { useState } from "react";

export function CampBookNowButton({ bookingHref }: { bookingHref?: string }) {
  const [open, setOpen] = useState(false);

  if (bookingHref) {
    return (
      <a href={bookingHref} className="button camp-enquire-btn">
        Book Now
      </a>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
      <button
        type="button"
        className="button camp-enquire-btn"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        Book Now
      </button>
      {open && (
        <div
          role="status"
          style={{
            padding: "0.75rem 0.9rem",
            borderRadius: "0.5rem",
            background: "#eef4f0",
            border: "1px solid rgba(27, 69, 53, 0.2)",
            color: "#133327",
            fontSize: "0.9rem",
            lineHeight: 1.45
          }}
        >
          <p style={{ margin: "0 0 0.25rem", fontWeight: 700 }}>
            Online Booking Coming Soon!
          </p>
          <p style={{ margin: "0 0 0.5rem" }}>
            Please use the Enquire about this camp option for booking assistance.
          </p>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close booking message"
            style={{
              background: "transparent",
              border: "none",
              padding: 0,
              color: "#133327",
              fontWeight: 600,
              fontSize: "0.85rem",
              textDecoration: "underline",
              cursor: "pointer"
            }}
          >
            Close
          </button>
        </div>
      )}
    </div>
  );
}
