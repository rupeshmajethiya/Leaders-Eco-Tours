import { notFound } from "next/navigation";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSiteSettings } from "@/lib/content";
import { formatInrFromPaise } from "@/lib/payments/razorpay";
import { BookingCheckout } from "@/components/booking-checkout";
import { PageTitleStrip } from "@/components/page-title-strip";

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
  console.log("[BOOKING PAGE] Admin client available:", Boolean(supabase));
if (!supabase) notFound();

  const { data: dep, error: departureError } = await supabase
    .from("departures")
    .select("id, camp_id, destination_id, programme_id, start_date, end_date, price_paise, capacity, seats_held, seats_booked, age_group, booking_open, status, camps(name, slug, status, deleted_at), destinations(name, slug, state)")
    .eq("id", departureId)
    .eq("status", "published")
    .is("deleted_at", null)
    .maybeSingle();

    console.log("[BOOKING PAGE] Departure lookup:", {
  requestedId: departureId,
  found: Boolean(dep),
  error: departureError?.message ?? null
});

if (departureError) {
  console.error("[BOOKING PAGE] Departure query failed:", departureError);
}

  if (!dep) notFound();

  const camp = dep.camps as unknown as { name: string; slug: string; status: string; deleted_at: string | null } | null;
  if (dep.camp_id && (!camp || camp.status !== "published" || camp.deleted_at !== null)) {
    notFound();
  }

  const dest = dep.destinations as unknown as { name: string; slug: string; state: string } | null;
  const displayTitle = camp?.name ?? dest?.name ?? "Camp booking";
  const available = Math.max(0, (dep.capacity as number) - (dep.seats_held as number) - (dep.seats_booked as number));
  const isTestMode = (process.env.RAZORPAY_KEY_ID ?? "").startsWith("rzp_test_");

  const summaryLine = `${dep.start_date as string} to ${dep.end_date as string}${
    dep.age_group ? ` · ${dep.age_group as string}` : ""
  } · ${formatInrFromPaise(dep.price_paise as number)} per seat`;

  return (
    <main id="main">
      <PageTitleStrip
        title={displayTitle}
        description={summaryLine}
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Camps", href: "/camps" }]}
      />
      <div className="container section-space booking-content">
        {isTestMode && (
          <p className="admin-preview-banner" style={{ position: "static", marginBottom: "1rem", borderRadius: "0.35rem" }}>
            Razorpay test mode — no real payment will be charged.
          </p>
        )}

        <div style={{ maxWidth: "760px" }}>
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
              destinationName={displayTitle}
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
