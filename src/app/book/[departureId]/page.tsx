import { notFound } from "next/navigation";
import Link from "next/link";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSiteSettings } from "@/lib/content";
import { formatInrFromPaise } from "@/lib/payments/razorpay";
import { BookingCheckout } from "@/components/booking-checkout";

export const dynamic = "force-dynamic";

export default async function BookDeparturePage({
  params
}: {
  params: Promise<{ departureId: string }>;
}) {
  const { departureId } = await params;
  const [supabase, site] = await Promise.all([
    createSupabaseAdminClient(),
    getSiteSettings()
  ]);
  if (!supabase) notFound();

  const { data: dep } = await supabase
    .from("departures")
    .select("id, destination_id, programme_id, start_date, end_date, price_paise, capacity, seats_held, seats_booked, age_group, booking_open, status, destinations(name, slug, state)")
    .eq("id", departureId)
    .eq("status", "published")
    .is("deleted_at", null)
    .maybeSingle();

  if (!dep) notFound();

  const dest = dep.destinations as unknown as { name: string; slug: string; state: string } | null;
  const available = Math.max(0, (dep.capacity as number) - (dep.seats_held as number) - (dep.seats_booked as number));
  const isTestMode = (process.env.RAZORPAY_KEY_ID ?? "").startsWith("rzp_test_");

  return (
    <main id="main" className="section-space">
      <div className="container">
        <div className="dests-hero" style={{ paddingTop: "3.5rem" }}>
          <Link href={dest ? `/destinations/${dest.slug}` : "/destinations"} className="admin-back-link">
            ← Back to {dest?.name ?? "destinations"}
          </Link>
          <h1 className="dests-title">{dest?.name ?? "Camp booking"}</h1>
          <p className="dests-lead">
            {dep.start_date as string} to {dep.end_date as string}
            {dep.age_group ? ` · ${dep.age_group as string}` : ""}
            {" · "}
            {formatInrFromPaise(dep.price_paise as number)} per seat
          </p>
          {isTestMode && (
            <p className="admin-preview-banner" style={{ position: "static", marginTop: "1rem", borderRadius: "0.35rem" }}>
              Razorpay test mode — no real payment will be charged.
            </p>
          )}
        </div>

        <div style={{ marginTop: "2rem", maxWidth: "760px" }}>
          {!dep.booking_open || available < 1 ? (
            <div className="enquiry-form">
              <h3>{available < 1 ? "Fully booked" : "Booking closed"}</h3>
              <p>
                Contact us on <a href={site.phoneHref}>{site.phone}</a> or{" "}
                <a href={site.whatsapp}>WhatsApp</a> for upcoming dates.
              </p>
            </div>
          ) : (
            <BookingCheckout
              departureId={dep.id as string}
              destinationName={dest?.name ?? "Camp"}
              pricePaise={dep.price_paise as number}
              availableSeats={available}
              phoneDisplay={site.phone}
              phoneHref={site.phoneHref}
            />
          )}
        </div>
      </div>
    </main>
  );
}
