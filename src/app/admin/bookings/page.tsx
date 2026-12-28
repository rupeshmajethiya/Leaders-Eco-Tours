import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminShell } from "@/components/admin-shell";
import {
  BookingsManager,
  type AdminBookingPayment,
  type AdminBookingRow
} from "@/components/admin/bookings-manager";
import "../admin.css";

export const dynamic = "force-dynamic";

export default async function AdminBookingsPage() {
  const session = await requireAdmin("owner");
  const supabase = await createSupabaseServerClient();

  const { data } = supabase
    ? await supabase
        .from("bookings")
        .select(
          "id, created_at, status, payer_name, payer_phone, payer_email, seat_count, amount_paise, parental_consent, razorpay_order_id, notes, participants(name, age), payments(status, razorpay_payment_id, created_at)"
        )
        .order("created_at", { ascending: false })
        .limit(300)
    : { data: [] };

  const bookings: AdminBookingRow[] = (data ?? []).map((b) => ({
    id: b.id as string,
    created_at: b.created_at as string,
    status: b.status as string,
    payer_name: b.payer_name as string,
    payer_phone: b.payer_phone as string,
    payer_email: (b.payer_email as string) ?? "",
    seat_count: b.seat_count as number,
    amount_paise: b.amount_paise as number,
    parental_consent: Boolean(b.parental_consent),
    razorpay_order_id: (b.razorpay_order_id as string | null) ?? null,
    notes: (b.notes as string) ?? "",
    participants: Array.isArray(b.participants)
      ? (b.participants as Array<{ name: string; age: number }>)
      : [],
    payments: Array.isArray(b.payments)
      ? (b.payments as AdminBookingPayment[])
      : []
  }));

  return (
    <AdminShell session={session} active="bookings" title="Bookings">
      <BookingsManager bookings={bookings} />
    </AdminShell>
  );
}
