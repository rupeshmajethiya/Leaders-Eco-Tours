import { NextResponse } from "next/server";
import { z } from "zod";
import { recordAnalyticsEvent } from "@/lib/analytics/track";

// Client beacon may only emit anonymous UI events (never payment_done/enquiry_sent).
const publicEventSchema = z.object({
  eventType: z.enum(["page_view", "destination_view", "whatsapp_tap", "call_tap"]),
  path: z.string().trim().max(200).default("/"),
  destinationSlug: z.string().trim().max(80).optional()
});

export async function POST(request: Request) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return new NextResponse(null, { status: 204 });
  }

  const parsed = publicEventSchema.safeParse(raw);
  if (!parsed.success) {
    return new NextResponse(null, { status: 204 });
  }

  // Never track admin or API paths
  if (parsed.data.path.startsWith("/admin") || parsed.data.path.startsWith("/api")) {
    return new NextResponse(null, { status: 204 });
  }

  await recordAnalyticsEvent(parsed.data);
  return new NextResponse(null, { status: 204 });
}
