import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const analyticsEventSchema = z.object({
  eventType: z.enum([
    "page_view",
    "destination_view",
    "whatsapp_tap",
    "call_tap",
    "enquiry_sent",
    "checkout_started",
    "payment_done"
  ]),
  path: z.string().trim().max(200).default("/"),
  destinationSlug: z.string().trim().max(80).optional()
});

export type AnalyticsEventInput = z.output<typeof analyticsEventSchema>;

/**
 * Privacy-safe event recorder: stores NO cookies, NO IP addresses, and NO PII.
 * Non-blocking best-effort write so analytics outages never break user flows.
 */
export async function recordAnalyticsEvent(input: AnalyticsEventInput): Promise<void> {
  const parsed = analyticsEventSchema.safeParse(input);
  if (!parsed.success) return;
  const supabase = createSupabaseAdminClient();
  if (!supabase) return;

  try {
    await supabase.from("analytics_events").insert({
      event_type: parsed.data.eventType,
      path: parsed.data.path.slice(0, 200),
      destination_slug: parsed.data.destinationSlug || null
    });
  } catch {
    // Swallow silently
  }
}
