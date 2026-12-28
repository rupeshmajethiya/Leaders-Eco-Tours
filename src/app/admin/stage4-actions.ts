"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { logAudit } from "@/lib/admin/audit";
import { departureAdminSchema } from "@/lib/payments/schemas";
import type { ActionState } from "./actions";

/** Owner-only departure creation/editing (prices & seats strictly owner-controlled). */
export async function saveDepartureAction(payload: unknown): Promise<ActionState> {
  const session = await requireAdmin("owner");
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, message: "Supabase not configured." };

  const parsed = departureAdminSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Check departure fields." };
  }

  const d = parsed.data;
  const price_paise = Math.round(d.price_rupees * 100);
  const row = {
    camp_id: d.camp_id || null,
    destination_id: d.destination_id || null,
    programme_id: d.programme_id || null,
    start_date: d.start_date,
    end_date: d.end_date,
    price_paise,
    capacity: d.capacity,
    age_group: d.age_group,
    booking_open: d.booking_open,
    status: d.status,
    deleted_at: null,
    updated_at: new Date().toISOString()
  };

  let savedId = d.id;
  if (d.id) {
    const { error } = await supabase.from("departures").update(row).eq("id", d.id);
    if (error) return { ok: false, message: error.message };
  } else {
    const { data: created, error } = await supabase
      .from("departures")
      .insert(row)
      .select("id")
      .single();
    if (error || !created) return { ok: false, message: error?.message ?? "Failed to create departure." };
    savedId = created.id as string;
  }

  await logAudit({
    actorEmail: session.email,
    action: d.id ? "departure.update" : "departure.create",
    entityType: "departure",
    entityId: savedId,
    metadata: {
      camp_id: d.camp_id || null,
      destination_id: d.destination_id || null,
      price_paise,
      booking_open: d.booking_open
    }
  });
  revalidatePath("/camps");
  if (d.destination_id) {
    revalidatePath(`/destinations/${d.destination_id}`);
  }
  revalidatePath("/admin/departures");
  if (savedId) revalidatePath(`/book/${savedId}`);
  return { ok: true, message: "Departure saved." };
}

export async function archiveDepartureAction(id: string): Promise<ActionState> {
  const session = await requireAdmin("owner");
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, message: "Supabase not configured." };

  const { error } = await supabase
    .from("departures")
    .update({ deleted_at: new Date().toISOString(), booking_open: false, status: "archived", updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { ok: false, message: error.message };

  await logAudit({ actorEmail: session.email, action: "departure.archive", entityType: "departure", entityId: id });
  revalidatePath("/admin/departures");
  revalidatePath(`/book/${id}`);
  return { ok: true, message: "Departure archived." };
}
